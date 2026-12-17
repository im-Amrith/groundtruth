"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { AgentMeta, Project, RunLogEntry } from "./types";

// ---------- local persistence (data never leaves the browser except for model calls) ----------

const KEY = "groundtruth.projects.v1";
const SETTINGS = "groundtruth.settings.v1";

export interface Settings {
  groqKey: string;
  founderName: string;
  emailLanguage: string;
  /** Default phone country code for WhatsApp links, e.g. "91" for India. */
  countryCode: string;
}

export const uid = () => Math.random().toString(36).slice(2, 10);
export const now = () => new Date().toISOString();

const listeners = new Set<() => void>();
let cache: Project[] | null = null;
let rawCache: string | null = null;

function read(): Project[] {
  if (typeof window === "undefined") return [];
  const raw = localStorage.getItem(KEY);
  if (raw === rawCache && cache) return cache;
  rawCache = raw;
  try {
    cache = raw ? (JSON.parse(raw) as Project[]) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(projects: Project[]) {
  const raw = JSON.stringify(projects);
  try {
    localStorage.setItem(KEY, raw);
  } catch {
    alert("Browser storage is full. Delete an old project or remove audio-heavy interviews.");
    return;
  }
  rawCache = raw;
  cache = projects;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => e.key === KEY && l();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
};
const EMPTY: Project[] = [];

export function useProjects() {
  const projects = useSyncExternalStore(subscribe, read, () => EMPTY);
  const save = useCallback((p: Project) => {
    const all = read();
    const i = all.findIndex((x) => x.id === p.id);
    write(i >= 0 ? all.map((x) => (x.id === p.id ? p : x)) : [p, ...all]);
  }, []);
  const remove = useCallback((id: string) => write(read().filter((p) => p.id !== id)), []);
  return { projects, save, remove };
}

/** Apply an update to the latest stored version of a project (safe across awaits). */
export function updateProject(id: string, fn: (p: Project) => Project) {
  const all = read();
  write(all.map((p) => (p.id === id ? fn(p) : p)));
}

export function getProject(id: string): Project | undefined {
  return read().find((p) => p.id === id);
}

export function useSettings(): [Settings, (s: Settings) => void] {
  const [s, setS] = useState<Settings>({ groqKey: "", founderName: "", emailLanguage: "", countryCode: "" });
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SETTINGS);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from localStorage after mount
      if (raw) setS({ groqKey: "", founderName: "", emailLanguage: "", countryCode: "", ...JSON.parse(raw) });
    } catch {}
  }, []);
  const save = (n: Settings) => {
    localStorage.setItem(SETTINGS, JSON.stringify(n));
    setS(n);
  };
  return [s, save];
}

function settings(): Settings {
  try {
    return { groqKey: "", founderName: "", emailLanguage: "", countryCode: "", ...JSON.parse(localStorage.getItem(SETTINGS) || "{}") };
  } catch {
    return { groqKey: "", founderName: "", emailLanguage: "", countryCode: "" };
  }
}

// ---------- API calls + run log ----------

export class ApiError extends Error {
  constructor(message: string, public raw?: string) {
    super(message);
  }
}

function log(projectId: string | undefined, e: RunLogEntry) {
  if (!projectId) return;
  updateProject(projectId, (p) => ({ ...p, runLog: [...p.runLog, e].slice(-500) }));
}

export async function api<T>(
  path: string,
  payload: unknown,
  projectId?: string,
): Promise<T> {
  const key = settings().groqKey;
  const isForm = payload instanceof FormData;
  const started = Date.now();
  const res = await fetch(path, {
    method: "POST",
    headers: { ...(isForm ? {} : { "Content-Type": "application/json" }), ...(key ? { "x-groq-key": key } : {}) },
    body: isForm ? payload : JSON.stringify(payload),
  });
  let json: (T & { error?: string; raw?: string; meta?: AgentMeta }) | null = null;
  try {
    json = await res.json();
  } catch {}
  if (!res.ok || !json || json.error) {
    const msg = json?.error || `Request failed (HTTP ${res.status})`;
    log(projectId, { at: now(), agent: path, model: "-", promptTokens: 0, completionTokens: 0, ms: Date.now() - started, attempts: 1, ok: false, note: msg.slice(0, 200) });
    throw new ApiError(msg, json?.raw);
  }
  if (json.meta) log(projectId, { at: now(), ok: true, ...json.meta });
  return json;
}

export function useBusy() {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<{ message: string; raw?: string } | null>(null);
  const run = useCallback(async (label: string, fn: () => Promise<void>) => {
    setBusy(label);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError({ message: (e as Error).message, raw: (e as ApiError).raw });
    } finally {
      setBusy(null);
    }
  }, []);
  return { busy, error, setError, run };
}

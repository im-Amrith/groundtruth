"use client";

import { ArrowLeft, Check, KeyRound, Settings as Cog, Trash2 } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { now, uid, useProjects, useSettings } from "@/lib/client";
import { demoProject, demoProjectIndia } from "@/lib/sample";
import type { Project } from "@/lib/types";
import { RunLog } from "./RunLog";
import { Decide } from "./steps/Decide";
import { Hypotheses } from "./steps/Hypotheses";
import { Interviews } from "./steps/Interviews";
import { Prepare } from "./steps/Prepare";
import { Reach } from "./steps/Reach";
import { Button, Card, cx, Field, inputCls } from "./ui";

const STEPS = [
  { id: "hypotheses", n: 1, label: "Hypotheses" },
  { id: "reach", n: 2, label: "Find people" },
  { id: "prepare", n: 3, label: "Prepare" },
  { id: "interviews", n: 4, label: "Interviews" },
  { id: "decide", n: 5, label: "Decide" },
  { id: "log", n: 0, label: "Run log" },
] as const;
type Step = (typeof STEPS)[number]["id"];

const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

/** What each step holds right now, shown under its name in the sidebar. */
function stepMeta(p: Project, id: Step): string {
  switch (id) {
    case "hypotheses":
      return p.hypotheses.length ? plural(p.hypotheses.length, "hypothesis", "hypotheses") : "Not started";
    case "reach": {
      const ok = p.prospects.filter((x) => x.status === "approved" || x.status === "sent").length;
      return p.prospects.length ? `${ok} approved of ${p.prospects.length}` : "No one yet";
    }
    case "prepare":
      return p.script ? plural(p.script.questions.length, "question") : "No script yet";
    case "interviews": {
      const done = p.interviews.filter((i) => i.analysis).length;
      return p.interviews.length ? `${done} of ${p.interviews.length} analysed` : "None yet";
    }
    case "decide":
      if (p.decision) return "Decision written";
      return p.hypotheses.length ? `${p.hypotheses.filter((h) => h.verdict).length} of ${p.hypotheses.length} verdicts` : "Nothing to decide yet";
    case "log":
      return plural(p.runLog.length, "model call");
  }
}

// Tiny hash router: #/p/<projectId>/<step>
function subscribeHash(cb: () => void) {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
}
const go = (h: string) => (window.location.hash = h);

export default function App() {
  const hash = useSyncExternalStore(subscribeHash, () => window.location.hash, () => "");
  const { projects, save, remove } = useProjects();
  const [showSettings, setShowSettings] = useState(false);
  const [mounted, setMounted] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- avoid hydration mismatch with localStorage data
  useEffect(() => setMounted(true), []);

  const m = hash.match(/^#\/p\/([^/]+)(?:\/(\w+))?/);
  const project = m ? projects.find((p) => p.id === m[1]) : undefined;
  const step = (m?.[2] as Step) || "hypotheses";

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 h-14 border-b border-line bg-ground">
        <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 px-6">
          <button onClick={() => go("")} className="flex items-baseline gap-3 rounded-md">
            <span className="font-display text-xl font-semibold">Groundtruth</span>
            <span className="hidden text-sm text-muted sm:inline">customer discovery that argues back</span>
          </button>
          <Button variant="ghost" onClick={() => setShowSettings(!showSettings)} aria-expanded={showSettings}>
            <Cog className="size-4" /> Settings
          </Button>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col md:flex-row">
        {mounted && project && <Sidebar p={project} step={step} onRename={(name) => save({ ...project, name })} />}
        <main className={cx("min-w-0 flex-1 px-6 py-8", project && "md:px-10")}>
          {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}
          {!mounted ? null : project ? (
            <>
              {step === "hypotheses" && <Hypotheses p={project} />}
              {step === "reach" && <Reach p={project} />}
              {step === "prepare" && <Prepare p={project} />}
              {step === "interviews" && <Interviews p={project} />}
              {step === "decide" && <Decide p={project} />}
              {step === "log" && <RunLog p={project} />}
            </>
          ) : (
            <Home projects={projects} save={save} remove={remove} />
          )}
        </main>
      </div>
    </div>
  );
}

function Sidebar({ p, step, onRename }: { p: Project; step: Step; onRename: (name: string) => void }) {
  const activeRef = useRef<HTMLButtonElement>(null);
  // On phones the steps are a horizontal strip: keep the current one in view.
  useEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [step]);
  return (
    <aside className="border-b border-line md:sticky md:top-14 md:h-[calc(100vh-56px)] md:w-62 md:shrink-0 md:border-r md:border-b-0">
      <div className="px-6 pt-6 md:px-4">
        <button onClick={() => go("")} className="inline-flex items-center gap-2 rounded-md text-sm text-secondary hover:text-ink">
          <ArrowLeft className="size-4" /> Projects
        </button>
        <label className="mt-3 block">
          <span className="sr-only">Project name</span>
          <textarea
            rows={1}
            className="-mx-2 field-sizing-content w-[calc(100%+16px)] resize-none rounded-md border border-transparent bg-transparent px-2 py-1 font-display text-lg leading-6 font-semibold text-ink outline-none hover:border-line focus:border-accent"
            value={p.name}
            onChange={(e) => onRename(e.target.value.replace(/\n/g, " "))}
          />
        </label>
      </div>
      <nav aria-label="Steps" className="flex gap-1 overflow-x-auto px-4 pt-3 pb-4 md:flex-col md:gap-1 md:overflow-visible md:px-2">
        {STEPS.map((s) => {
          const active = step === s.id;
          return (
            <button
              key={s.id}
              ref={active ? activeRef : undefined}
              onClick={() => go(`#/p/${p.id}/${s.id}`)}
              aria-current={active ? "page" : undefined}
              className={cx(
                "flex shrink-0 items-start gap-3 rounded-md border px-2 py-2 text-left transition-colors",
                active ? "border-line bg-sunken" : "border-transparent hover:bg-sunken",
                s.id === "log" && "md:mt-4",
              )}
            >
              <span className={cx("w-4 text-sm tabular-nums", active ? "text-accent" : "text-muted")}>{s.n || ""}</span>
              <span>
                <span className={cx("block text-sm font-medium", active ? "text-ink" : "text-secondary")}>{s.label}</span>
                <span className="hidden text-xs text-muted md:block">{stepMeta(p, s.id)}</span>
              </span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
}

function Home({ projects, save, remove }: { projects: Project[]; save: (p: Project) => void; remove: (id: string) => void }) {
  const [name, setName] = useState("");
  const [idea, setIdea] = useState("");

  const create = () => {
    const p: Project = { id: uid(), name: name.trim() || "Untitled idea", idea, hypotheses: [], prospects: [], interviews: [], runLog: [], createdAt: now() };
    save(p);
    go(`#/p/${p.id}/hypotheses`);
  };
  const openDemo = (make: () => Project) => {
    const p = make();
    save(p);
    go(`#/p/${p.id}/interviews`);
  };

  return (
    <div className="mx-auto max-w-6xl pb-16">
      <section className="pt-8 md:pt-12">
        <h1 className="max-w-[16ch] text-hero-sm md:text-hero">Talk to customers. Hear what they actually&nbsp;said.</h1>
      </section>

      <div className="mt-10 grid gap-12 border-t border-line pt-10 md:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] md:gap-16">
        <section>
          <p className="max-w-[60ch] text-lg text-secondary">
            Groundtruth does the slow parts of customer discovery: finding people to interview, drafting honest requests, preparing questions that
            don&apos;t lead, transcribing and pulling evidence from interviews. Then it argues with your conclusions. You approve every message and
            make every decision. It runs on free, open-weight models.
          </p>

          <div className="mt-8 space-y-4">
            <Field label="Project name">
              <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Kirana credit reminders" />
            </Field>
            <Field label="Your idea" hint="2 or 3 sentences is enough">
              <textarea
                className={inputCls + " min-h-28 text-base"}
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="Who has what problem, and what you think you'd build"
              />
            </Field>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
              <Button variant="primary" onClick={create} disabled={!idea.trim()}>
                Start project
              </Button>
              <span className="text-sm text-secondary">
                Or open a demo with four ready-made interviews:{" "}
                <Button variant="link" onClick={() => openDemo(demoProjectIndia)}>
                  Bengaluru kirana credit
                </Button>
                {", "}
                <Button variant="link" onClick={() => openDemo(demoProject)}>
                  Lyon restaurant scheduling
                </Button>
              </span>
            </div>
          </div>
        </section>

        <EvidenceExcerpt />
      </div>

      {projects.length > 0 && (
        <section className="mt-16">
          <h2 className="text-2xl">Your projects</h2>
          <ul className="mt-4 divide-y divide-line border-y border-line">
            {projects.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-4 py-3">
                <button className="flex-1 rounded-md text-left" onClick={() => go(`#/p/${p.id}/hypotheses`)}>
                  <div className="font-medium text-ink">{p.name}</div>
                  <div className="text-sm text-muted">
                    {plural(p.hypotheses.length, "hypothesis", "hypotheses")}, {plural(p.prospects.length, "person", "people")},{" "}
                    {plural(p.interviews.length, "interview")}
                  </div>
                </button>
                <Button
                  variant="ghost"
                  aria-label={`Delete ${p.name}`}
                  onClick={() => confirm(`Delete "${p.name}" and all its interviews from this browser? This cannot be undone.`) && remove(p.id)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

/** A real excerpt from the Bengaluru demo; the highlighted words are what the agent verified in line 4. */
function EvidenceExcerpt() {
  return (
    <figure className="self-start">
      <div className="rounded-xl border border-line bg-ground p-6">
        <div className="text-sm text-muted">Demo interview: Ramesh, kirana owner, Jayanagar</div>
        <div className="mt-4 space-y-3 text-base">
          <p className="flex gap-4">
            <span className="w-8 shrink-0 pt-1 text-sm text-muted tabular-nums">L3</span>
            <span className="text-secondary">
              <b className="text-ink">Founder:</b> What happened the last time someone didn&apos;t pay?
            </span>
          </p>
          <p className="flex gap-4">
            <span className="w-8 shrink-0 pt-1 text-sm text-muted tabular-nums">L4</span>
            <span className="text-ink">
              <b>Ramesh:</b> Last Diwali one customer said he paid 2,300 rupees already. My notebook said no. We argued, I lost the customer.{" "}
              <span className="hl">In total last year I think 6,000 rupees I never collected</span>, I simply forgot who owed.
            </span>
          </p>
        </div>
      </div>
      <figcaption className="mt-3 flex gap-2 text-sm text-secondary">
        <Check className="mt-1 size-4 shrink-0 text-good" />
        <span>The agent quoted the highlighted words as evidence, and they were found word-for-word in line 4. Quotes it can&apos;t find are flagged.</span>
      </figcaption>
    </figure>
  );
}

function SettingsPanel({ onClose }: { onClose: () => void }) {
  const [s, save] = useSettings();
  const [d, setD] = useState(s);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- sync once settings load from storage
  useEffect(() => setD(s), [s]);
  return (
    <Card className="mb-8 space-y-4">
      <h2 className="text-2xl">Settings</h2>
      <div className="grid gap-3 md:grid-cols-4">
        <Field label="Your name" hint="signs outreach messages">
          <input className={inputCls} value={d.founderName} onChange={(e) => setD({ ...d, founderName: e.target.value })} />
        </Field>
        <Field label="Message language" hint="optional">
          <input className={inputCls} value={d.emailLanguage} onChange={(e) => setD({ ...d, emailLanguage: e.target.value })} placeholder="English, Hindi, French…" />
        </Field>
        <Field label="Phone country code" hint="for WhatsApp links">
          <input className={inputCls + " tabular-nums"} value={d.countryCode} onChange={(e) => setD({ ...d, countryCode: e.target.value.replace(/[^\d]/g, "") })} placeholder="91" />
        </Field>
        <Field label="Own Groq API key" hint="optional, free">
          <input
            type="password"
            className={inputCls}
            value={d.groqKey}
            onChange={(e) => setD({ ...d, groqKey: e.target.value })}
            placeholder="gsk_…"
          />
        </Field>
      </div>
      <p className="flex max-w-[75ch] items-start gap-2 text-sm text-secondary">
        <KeyRound className="mt-1 size-4 shrink-0" />
        The hosted demo uses a shared free key with a per-minute limit. A free key from console.groq.com/keys gives you your own quota. It is stored
        only in this browser and sent with each request to Groq via this app&apos;s server; it is never saved on the server.
      </p>
      <div className="flex gap-2">
        <Button
          variant="primary"
          onClick={() => {
            save(d);
            onClose();
          }}
        >
          Save
        </Button>
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </Card>
  );
}

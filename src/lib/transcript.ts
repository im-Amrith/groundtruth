import type { Analysis, HypothesisEvidence, Line, Pain, Quote, Stance } from "./types";

/** Parse pasted text: "Speaker: text" lines, optional "[mm:ss]" prefix. */
export function parseTranscript(raw: string): Line[] {
  const lines: Line[] = [];
  for (const rawLine of raw.split(/\r?\n/)) {
    let s = rawLine.trim();
    if (!s) continue;
    let t: number | undefined;
    const ts = s.match(/^\[?(\d{1,2}):(\d{2})(?::(\d{2}))?\]?\s*/);
    if (ts) {
      t = ts[3] !== undefined ? +ts[1] * 3600 + +ts[2] * 60 + +ts[3] : +ts[1] * 60 + +ts[2];
      s = s.slice(ts[0].length);
    }
    const sp = s.match(/^(\p{L}[\p{L}\p{M}\p{N} .'-]{0,30}):\s+(.*)$/u);
    if (sp) lines.push({ id: lines.length + 1, t, speaker: sp[1].trim(), text: sp[2].trim() });
    else if (lines.length && !ts && lines[lines.length - 1].speaker) {
      // continuation of previous speaker's turn
      lines[lines.length - 1].text += " " + s;
    } else lines.push({ id: lines.length + 1, t, text: s });
  }
  return lines;
}

export function fmtTime(t?: number): string {
  if (t === undefined || Number.isNaN(t)) return "";
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function formatLines(lines: Line[]): string {
  return lines
    .map((l) => `L${l.id}${l.t !== undefined ? ` [${fmtTime(l.t)}]` : ""} ${l.speaker ? l.speaker + ": " : ""}${l.text}`)
    .join("\n");
}

/**
 * Split into chunks under `maxChars` (~4 chars/token). Groq's free tier can be
 * as low as 8K tokens/minute per model, so each request must stay small.
 */
export function chunkLines(lines: Line[], maxChars = 9000): Line[][] {
  const chunks: Line[][] = [];
  let cur: Line[] = [];
  let size = 0;
  for (const l of lines) {
    const len = l.text.length + 30;
    if (size + len > maxChars && cur.length) {
      chunks.push(cur);
      cur = [];
      size = 0;
    }
    cur.push(l);
    size += len;
  }
  if (cur.length) chunks.push(cur);
  return chunks;
}

// Unicode-aware so quotes in Hindi, Kannada, Tamil… (letters + combining vowel signs) can be checked too.
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{M}\p{N} ]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();


/** True if `quote` appears in `source` (normalised; tolerates "…" ellipses). */
export function quoteAppearsIn(quote: string, source: string): boolean {
  const src = norm(source);
  const parts = quote.split(/\.\.\.|…/).map(norm).filter((p) => p.length > 0);
  if (!parts.length) return false;
  return parts.every((p) => src.includes(p));
}

/** Mark each quote verified/unverified against the actual transcript line. */
export function verifyQuotes(quotes: Quote[], lines: Line[]): Quote[] {
  const byId = new Map(lines.map((l) => [l.id, l.text]));
  return quotes.map((q) => {
    const line = byId.get(q.lineId);
    const verified = !!line && quoteAppearsIn(q.text, line);
    if (!verified) {
      // model may have cited the wrong line id: search neighbours
      const hit = lines.find((l) => Math.abs(l.id - q.lineId) <= 2 && quoteAppearsIn(q.text, l.text));
      if (hit) return { ...q, lineId: hit.id, verified: true };
      // audio transcripts split sentences across segments: try windows of up to 3 consecutive lines
      const i = lines.findIndex((l) => l.id === q.lineId);
      if (i >= 0) {
        for (let start = Math.max(0, i - 2); start <= i; start++) {
          const window = lines.slice(start, start + 3).map((l) => l.text).join(" ");
          if (quoteAppearsIn(q.text, window)) return { ...q, verified: true };
        }
      }
    }
    return { ...q, verified };
  });
}

/** Founder talk share, if lines carry speaker labels. Founder = most questions asked. */
export function founderTalkShare(lines: Line[]): number | undefined {
  const words = new Map<string, number>();
  const qs = new Map<string, number>();
  for (const l of lines) {
    if (!l.speaker) continue;
    words.set(l.speaker, (words.get(l.speaker) ?? 0) + l.text.split(/\s+/).length);
    if (l.text.includes("?")) qs.set(l.speaker, (qs.get(l.speaker) ?? 0) + 1);
  }
  if (words.size < 2) return undefined;
  const founder = [...qs.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  if (!founder) return undefined;
  const total = [...words.values()].reduce((a, b) => a + b, 0);
  return Math.round(((words.get(founder) ?? 0) / total) * 100);
}

function mergeStance(a: Stance, b: Stance): Stance {
  if (a === b) return a;
  if (a === "no_evidence") return b;
  if (b === "no_evidence") return a;
  return "mixed";
}

type ChunkAnalysis = Omit<Analysis, "chunks" | "analyzedAt" | "founderTalkShare">;

/** Deterministic merge of per-chunk analyses (no extra model call). */
export function mergeAnalyses(parts: ChunkAnalysis[]): ChunkAnalysis {
  if (parts.length === 1) return parts[0];
  const pains = new Map<string, Pain>();
  for (const p of parts.flatMap((x) => x.pains)) {
    const k = norm(p.title);
    const ex = pains.get(k);
    if (ex) {
      ex.severity = Math.max(ex.severity, p.severity);
      ex.quotes.push(...p.quotes);
    } else pains.set(k, { ...p, quotes: [...p.quotes] });
  }
  const ev = new Map<string, HypothesisEvidence>();
  for (const e of parts.flatMap((x) => x.hypothesisEvidence)) {
    const ex = ev.get(e.hypothesisId);
    if (ex) {
      ex.stance = mergeStance(ex.stance, e.stance);
      if (e.stance !== "no_evidence") ex.reasoning = [ex.reasoning, e.reasoning].filter(Boolean).join(" ");
      ex.quotes.push(...e.quotes);
    } else ev.set(e.hypothesisId, { ...e, quotes: [...e.quotes] });
  }
  return {
    summary: parts.map((p) => p.summary).join(" "),
    pains: [...pains.values()].sort((a, b) => b.severity - a.severity),
    hypothesisEvidence: [...ev.values()],
    leadingQuestions: parts.flatMap((p) => p.leadingQuestions),
    weakSignals: parts.flatMap((p) => p.weakSignals),
    followUps: [...new Set(parts.flatMap((p) => p.followUps))],
  };
}

"use client";

import { Check, FileAudio, Mic, Pencil, Plus, Sparkles, Square, Trash2, Upload } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { audioToChunks } from "@/lib/audio";
import { api, getProject, now, uid, updateProject, useBusy } from "@/lib/client";
import type { AnalysisOutT } from "@/lib/schemas";
import { chunkLines, fmtTime, formatLines, founderTalkShare, mergeAnalyses, parseTranscript, verifyQuotes } from "@/lib/transcript";
import type { Analysis, Interview, Line, Project, Quote } from "@/lib/types";
import { Badge, Button, Card, Checkpoint, cx, Empty, ErrorBox, Field, inputCls, QuoteText, SectionTitle, STANCE } from "../ui";

export async function analyzeInterview(projectId: string, interviewId: string, onProgress?: (s: string) => void) {
  const p = getProject(projectId)!;
  const iv = p.interviews.find((i) => i.id === interviewId)!;
  const chunks = chunkLines(iv.lines);
  const parts: AnalysisOutT[] = [];
  for (let i = 0; i < chunks.length; i++) {
    onProgress?.(`Analysing part ${i + 1} of ${chunks.length}…`);
    const r = await api<{ data: AnalysisOutT }>(
      "/api/analyze",
      { hypotheses: p.hypotheses, interviewee: `${iv.name}, ${iv.role}`, lines: chunks[i], part: i + 1, parts: chunks.length },
      projectId,
    );
    parts.push(r.data);
  }
  const merged = mergeAnalyses(parts);
  const v = (qs: Quote[]) => verifyQuotes(qs, iv.lines);
  const analysis: Analysis = {
    ...merged,
    pains: merged.pains.map((x) => ({ ...x, quotes: v(x.quotes) })),
    hypothesisEvidence: merged.hypothesisEvidence.map((x) => ({ ...x, quotes: v(x.quotes) })),
    founderTalkShare: founderTalkShare(iv.lines),
    chunks: chunks.length,
    analyzedAt: now(),
  };
  updateProject(projectId, (x) => ({ ...x, interviews: x.interviews.map((y) => (y.id === interviewId ? { ...y, analysis } : y)) }));
}

export function Interviews({ p }: { p: Project }) {
  const [openId, setOpenId] = useState<string | null>(p.interviews[0]?.id ?? null);
  const [adding, setAdding] = useState(p.interviews.length === 0);
  const [autoId, setAutoId] = useState<string | null>(null);
  const open = p.interviews.find((i) => i.id === openId);

  if (!p.hypotheses.length) return <Empty>Write your hypotheses first (step 1). Interviews are analysed against them.</Empty>;

  return (
    <div className="space-y-5">
      <SectionTitle
        step="Step 4"
        title="Interviews"
        sub="Record, upload or paste an interview. The agent transcribes it, pulls out pains with word-for-word quotes, checks each hypothesis, and audits your own questions."
        right={
          <Button variant="primary" onClick={() => setAdding(!adding)}>
            {adding ? "Close" : <><Plus className="size-4" /> Add interview</>}
          </Button>
        }
      />

      {adding && (
        <AddInterview
          p={p}
          onDone={(id, analyse) => {
            setAdding(false);
            setOpenId(id);
            setAutoId(analyse ? id : null);
          }}
        />
      )}

      {p.interviews.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {p.interviews.map((iv) => (
            <button
              key={iv.id}
              onClick={() => setOpenId(iv.id)}
              className={cx(
                "rounded-md border px-3 py-2 text-left text-sm",
                iv.id === openId ? "border-line-strong bg-sunken text-ink" : "border-line bg-ground text-secondary hover:bg-sunken",
              )}
            >
              <div className="font-medium text-ink">{iv.name}</div>
              <div className="text-xs text-muted">{iv.role}</div>
              <div className={cx("text-xs", iv.analysis ? "text-good" : "text-muted")}>{iv.analysis ? "Analysed" : "Not analysed"}</div>
            </button>
          ))}
        </div>
      )}

      {open && <InterviewView key={open.id} p={p} iv={open} autoAnalyse={autoId === open.id} onDeleted={() => setOpenId(null)} />}
    </div>
  );
}

const LANGUAGES: [string, string][] = [
  ["", "Auto-detect"],
  ["en", "English"],
  ["hi", "Hindi"],
  ["kn", "Kannada"],
  ["ta", "Tamil"],
  ["te", "Telugu"],
  ["mr", "Marathi"],
  ["bn", "Bengali"],
  ["ml", "Malayalam"],
  ["gu", "Gujarati"],
  ["pa", "Punjabi"],
  ["ur", "Urdu"],
  ["fr", "French"],
];

function AddInterview({ p, onDone }: { p: Project; onDone: (id: string, analyse: boolean) => void }) {
  const { busy, error, run } = useBusy();
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [consent, setConsent] = useState(false);
  const [mode, setMode] = useState<"paste" | "upload" | "record">("paste");
  const [language, setLanguage] = useState("");
  const [translate, setTranslate] = useState(false);
  const [text, setText] = useState("");
  const [progress, setProgress] = useState("");
  const [recording, setRecording] = useState<MediaRecorder | null>(null);
  const [seconds, setSeconds] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  const ready = name.trim() && consent;

  const save = (lines: Line[], source: Interview["source"]) => {
    const id = uid();
    updateProject(p.id, (x) => ({
      ...x,
      interviews: [
        ...x.interviews,
        { id, name: name.trim(), role: role.trim() || "interviewee", consent, source, translated: source === "audio" && translate ? true : undefined, lines, createdAt: now() },
      ],
    }));
    return id;
  };

  const transcribe = (blob: Blob) =>
    run("transcribe", async () => {
      try {
        await transcribeInner(blob);
      } finally {
        setProgress("");
      }
    });

  const transcribeInner = async (blob: Blob) => {
      setProgress("Preparing audio in your browser…");
      const chunks = await audioToChunks(blob);
      const lines: Line[] = [];
      for (let i = 0; i < chunks.length; i++) {
        setProgress(`${translate ? "Transcribing + translating" : "Transcribing"} part ${i + 1} of ${chunks.length} (free Whisper on Groq)…`);
        const form = new FormData();
        form.append("file", chunks[i].blob, "chunk.wav");
        form.append("offset", String(chunks[i].offset));
        if (language) form.append("language", language);
        if (translate) form.append("translate", "1");
        form.append("prompt", p.idea.slice(0, 400)); // vocabulary hint for Whisper
        const r = await api<{ segments: { start: number; text: string }[] }>("/api/transcribe", form, p.id);
        for (const s of r.segments) if (s.text) lines.push({ id: lines.length + 1, t: s.start, text: s.text });
      }
      if (!lines.length) throw new Error("No speech was found in that audio.");
      // Not analysed automatically: the founder checks the transcript first.
      onDone(save(lines, "audio"), false);
  };

  const startRec = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const rec = new MediaRecorder(stream);
    const parts: Blob[] = [];
    rec.ondataavailable = (e) => parts.push(e.data);
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      if (timer.current) clearInterval(timer.current);
      transcribe(new Blob(parts, { type: rec.mimeType }));
    };
    rec.start();
    setSeconds(0);
    timer.current = setInterval(() => setSeconds((s) => s + 1), 1000);
    setRecording(rec);
  };

  return (
    <Card className="space-y-3">
      <div className="grid gap-3 md:grid-cols-2">
        <Field label="Who did you talk to?">
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Marie D." />
        </Field>
        <Field label="Role / business">
          <input className={inputCls} value={role} onChange={(e) => setRole(e.target.value)} placeholder="Owner, bistro in Lyon" />
        </Field>
      </div>
      <label className="flex items-start gap-2 rounded-md border border-warn/25 bg-warn-soft p-2 text-sm">
        <input type="checkbox" className="mt-1" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>
          This person agreed to be recorded/transcribed and to have their words analysed by an AI model. Audio is processed once by Groq and
          never stored; the transcript stays in this browser.
        </span>
      </label>

      <div className="flex gap-1">
        {(
          [
            ["paste", "Paste transcript", Pencil],
            ["upload", "Upload audio", Upload],
            ["record", "Record now", Mic],
          ] as const
        ).map(([m, label, Icon]) => (
          <Button key={m} variant={mode === m ? "primary" : "ghost"} onClick={() => setMode(m)}>
            <Icon className="size-4" /> {label}
          </Button>
        ))}
      </div>

      {mode === "paste" && (
        <>
          <textarea
            className={inputCls + " min-h-48"}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={"Founder: Tell me about the last time you did the staff rota.\nMarie: Sunday night, it took me two hours…"}
          />
          <p className="text-xs text-muted">Tip: label speakers as &quot;Name: text&quot; to get a talk-time ratio. Timestamps like [03:12] are kept.</p>
          <Button
            variant="primary"
            disabled={!ready || !text.trim()}
            busy={busy === "paste"}
            onClick={() => onDone(save(parseTranscript(text), "text"), true)}
          >
            <Sparkles className="size-4" /> Save & analyse
          </Button>
        </>
      )}

      {mode !== "paste" && (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <label className="flex items-center gap-2">
            Spoken language
            <select className="rounded-md border border-line bg-ground px-2 py-1" value={language} onChange={(e) => setLanguage(e.target.value)}>
              {LANGUAGES.map(([code, label]) => (
                <option key={code} value={code}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={translate} onChange={(e) => setTranslate(e.target.checked)} />
            Translate to English
          </label>
          <span className="text-xs text-muted">
            {translate
              ? "Quotes will be English translations, not the speaker's exact words."
              : "Quotes stay in the original language; the analysis is written in English."}{" "}
            A wrong language gives nonsense: use Auto-detect if unsure.
          </span>
        </div>
      )}

      {mode === "upload" && (
        <label className={cx("flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-line p-6 text-sm", !ready && "pointer-events-none opacity-50")}>
          <FileAudio className="size-4" /> Choose an audio file (mp3, m4a, wav, webm…). Long files are split automatically.
          <input type="file" accept="audio/*,video/webm,video/mp4" className="hidden" onChange={(e) => e.target.files?.[0] && transcribe(e.target.files[0])} />
        </label>
      )}

      {mode === "record" &&
        (recording ? (
          <Button
            variant="danger"
            onClick={() => {
              recording.stop();
              setRecording(null);
            }}
          >
            <Square className="size-4" /> Stop ({fmtTime(seconds)})
          </Button>
        ) : (
          <Button variant="primary" disabled={!ready || !!busy} onClick={() => run("mic", startRec)}>
            <Mic className="size-4" /> Start recording
          </Button>
        ))}

      {!ready && <p className="text-xs text-muted">Add a name and confirm consent to continue.</p>}
      {progress && <p className="text-sm text-accent">{progress}</p>}
      <ErrorBox error={error} />
    </Card>
  );
}

function InterviewView({ p, iv, autoAnalyse, onDeleted }: { p: Project; iv: Interview; autoAnalyse: boolean; onDeleted: () => void }) {
  const { busy, error, run } = useBusy();
  const [progress, setProgress] = useState("");
  const [focus, setFocus] = useState<number | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const a = iv.analysis;

  const analyse = () =>
    run("analyse", async () => {
      try {
        await analyzeInterview(p.id, iv.id, setProgress);
      } finally {
        setProgress("");
      }
    });

  const started = useRef(false);
  useEffect(() => {
    if (autoAnalyse && !iv.analysis && !started.current) {
      started.current = true;
      analyse();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once when opened for auto-analysis
  }, [autoAnalyse]);

  const jump = (lineId: number) => {
    setFocus(lineId);
    document.getElementById(`line-${iv.id}-${lineId}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const Q = ({ q }: { q: Quote }) => (
    <button
      onClick={() => jump(q.lineId)}
      title={q.verified ? "Found word-for-word in the transcript. Click to see it in context" : "Not found in the cited line: check it"}
      className="mt-2 flex gap-3 rounded-md text-left text-sm text-ink"
    >
      <span className={cx("inline-flex w-12 shrink-0 items-center gap-1 tabular-nums", q.verified ? "text-good" : "text-warn")}>
        {q.verified && <Check className="size-4" />}L{q.lineId}
      </span>
      <span>
        <QuoteText text={q.text} verified={q.verified} />
      </span>
    </button>
  );

  // Verified quotes per line, so the transcript itself carries the highlighter.
  const marks = new Map<number, string[]>();
  if (a)
    for (const q of [...a.pains.flatMap((x) => x.quotes), ...a.hypothesisEvidence.flatMap((x) => x.quotes)])
      if (q.verified) marks.set(q.lineId, [...(marks.get(q.lineId) ?? []), q.text]);

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      <Card className="max-h-[75vh] overflow-auto !p-0">
        <div className="sticky top-0 flex items-center justify-between border-b border-line bg-ground p-3">
          <div className="text-sm font-semibold">
            Transcript <span className="font-normal text-muted">({iv.lines.length} lines, {iv.source})</span>
            {iv.translated && (
              <span className="ml-2">
                <Badge tone="amber" title="Machine-translated: quotes are translations, not the exact words spoken">translated to English</Badge>
              </span>
            )}
          </div>
          <div className="flex gap-1">
            <Button
              variant="ghost"
              onClick={() => {
                setDraft(formatLines(iv.lines).replace(/^L\d+ /gm, ""));
                setEditing(!editing);
              }}
            >
              <Pencil className="size-4" /> Fix
            </Button>
            <Button
              variant="ghost"
              aria-label="Delete interview"
              onClick={() => {
                if (!confirm(`Delete the interview with ${iv.name}? This cannot be undone.`)) return;
                updateProject(p.id, (x) => ({ ...x, interviews: x.interviews.filter((y) => y.id !== iv.id) }));
                onDeleted();
              }}
            >
              <Trash2 className="size-4" />
            </Button>
          </div>
        </div>
        {editing ? (
          <div className="space-y-2 p-3">
            <p className="text-xs text-muted">Correct transcription errors or add speaker labels (&quot;Name: text&quot;). Re-analyse afterwards.</p>
            <textarea className={inputCls + " min-h-96"} value={draft} onChange={(e) => setDraft(e.target.value)} />
            <Button
              variant="primary"
              onClick={() => {
                updateProject(p.id, (x) => ({
                  ...x,
                  interviews: x.interviews.map((y) => (y.id === iv.id ? { ...y, lines: parseTranscript(draft), analysis: undefined } : y)),
                }));
                setEditing(false);
              }}
            >
              Save transcript
            </Button>
          </div>
        ) : (
          <div className="space-y-1 p-3 text-sm">
            {iv.lines.map((l) => (
              <div
                key={l.id}
                id={`line-${iv.id}-${l.id}`}
                className={cx("flex gap-3 rounded-md px-2 py-1 transition-colors", focus === l.id && "bg-accent-soft")}
              >
                <span className="w-8 shrink-0 text-xs leading-6 text-muted tabular-nums">L{l.id}</span>
                {l.t !== undefined && <span className="w-10 shrink-0 text-xs leading-6 text-muted tabular-nums">{fmtTime(l.t)}</span>}
                <span className="leading-6">
                  {l.speaker && <b className="mr-1">{l.speaker}:</b>}
                  <Marked text={l.text} quotes={marks.get(l.id)} />
                </span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <Button variant={a ? "secondary" : "primary"} onClick={analyse} busy={busy === "analyse"}>
            <Sparkles className="size-4" /> {a ? "Re-analyse" : "Analyse interview"}
          </Button>
          {progress && <span className="text-sm text-accent">{progress}</span>}
          {a && <span className="text-xs text-muted">{a.chunks > 1 ? `Merged from ${a.chunks} parts, ` : "Analysed "}{new Date(a.analyzedAt).toLocaleString()}</span>}
        </div>
        <ErrorBox error={error} onRetry={analyse} />

        {a && (
          <>
            <Card>
              <p className="max-w-[75ch] text-base">{a.summary}</p>
              {a.founderTalkShare !== undefined && (
                <div className="mt-3">
                  <div className="flex justify-between text-xs">
                    <span>You talked {a.founderTalkShare}% of the time</span>
                    <span className={a.founderTalkShare > 40 ? "text-bad" : "text-good"}>
                      {a.founderTalkShare > 40 ? "Too much: aim for under 30%" : "Good listening"}
                    </span>
                  </div>
                  <div className="mt-1 h-2 rounded bg-sunken">
                    <div className={cx("h-2 rounded", a.founderTalkShare > 40 ? "bg-bad" : "bg-good")} style={{ width: `${a.founderTalkShare}%` }} />
                  </div>
                </div>
              )}
            </Card>

            <Card>
              <h3 className="mb-3 text-lg">Hypotheses in this interview</h3>
              <div className="space-y-3">
                {p.hypotheses.map((h) => {
                  const e = a.hypothesisEvidence.find((x) => x.hypothesisId === h.id);
                  const s = STANCE[e?.stance ?? "no_evidence"];
                  return (
                    <div key={h.id} className="border-t border-line pt-2 first:border-0 first:pt-0">
                      <div className="flex items-start gap-2 text-sm">
                        <span className="font-semibold text-accent tabular-nums">{h.id}</span>
                        <span className="flex-1">{h.text}</span>
                        <Badge tone={s.tone}>{s.label}</Badge>
                      </div>
                      {e?.reasoning && <p className="mt-1 text-sm text-secondary">{e.reasoning}</p>}
                      {e?.quotes.map((q, i) => <Q key={i} q={q} />)}
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card>
              <h3 className="mb-3 text-lg">Pains mentioned</h3>
              {a.pains.length === 0 && <p className="text-sm text-muted">No clear pains. That is a finding too.</p>}
              {a.pains.map((pn, i) => (
                <div key={i} className="mb-3">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    {pn.title} <Badge tone={pn.severity >= 4 ? "red" : pn.severity >= 3 ? "amber" : "gray"}>severity {pn.severity}/5</Badge>
                  </div>
                  {pn.quotes.map((q, k) => <Q key={k} q={q} />)}
                </div>
              ))}
            </Card>

            <Card className="border-line">
              <h3 className="mb-1 text-lg">How you interviewed</h3>
              <p className="mb-2 text-xs text-muted">Leading questions and polite compliments create false confidence. These don&apos;t count as evidence.</p>
              {a.leadingQuestions.length === 0 ? (
                <Badge tone="green">No leading questions found</Badge>
              ) : (
                a.leadingQuestions.map((l, i) => (
                  <div key={i} className="mb-2 rounded-md bg-sunken p-3 text-sm">
                    <button onClick={() => jump(l.lineId)} className="text-left">
                      <span className="mr-2 text-muted tabular-nums">L{l.lineId}</span>
                      <span className="line-through decoration-muted">{l.question}</span>
                    </button>
                    <div className="text-secondary">{l.issue}</div>
                    <div>
                      <span className="text-secondary">Better: </span>
                      <b>{l.betterQuestion}</b>
                    </div>
                  </div>
                ))
              )}
              {a.weakSignals.length > 0 && (
                <>
                  <div className="mt-3 text-sm font-medium">Weak signals (not evidence)</div>
                  {a.weakSignals.map((w, i) => (
                    <button key={i} onClick={() => jump(w.lineId)} className="mt-1 block text-left text-sm">
                      <span className="mr-2 text-muted tabular-nums">L{w.lineId}</span>“{w.text}” <span className="text-muted">({w.why})</span>
                    </button>
                  ))}
                </>
              )}
            </Card>

            {a.followUps.length > 0 && (
              <Card>
                <h3 className="mb-1 text-lg">Ask next time</h3>
                <ul className="list-disc pl-5 text-sm">
                  {a.followUps.map((f, i) => (
                    <li key={i}>{f}</li>
                  ))}
                </ul>
              </Card>
            )}
          </>
        )}
        {!a && !busy && (
          <Checkpoint title="check the transcript first">
            Automatic transcripts mishear names, numbers and accents. Skim it, use <b>Fix</b> to correct errors or add speaker labels, then analyse.
          </Checkpoint>
        )}
      </div>
    </div>
  );
}

/** Puts the highlighter on the parts of a transcript line that verified quotes cite. */
function Marked({ text, quotes }: { text: string; quotes?: string[] }) {
  if (!quotes?.length) return <>{text}</>;
  const lower = text.toLowerCase();
  const ranges: [number, number][] = [];
  for (const q of quotes) {
    const i = lower.indexOf(q.trim().toLowerCase().replace(/[.,;!?]+$/, ""));
    if (i >= 0) ranges.push([i, i + q.trim().replace(/[.,;!?]+$/, "").length]);
  }
  if (!ranges.length) return <>{text}</>;
  ranges.sort((x, y) => x[0] - y[0]);
  const merged: [number, number][] = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([...r]);
  }
  const out: React.ReactNode[] = [];
  let at = 0;
  merged.forEach(([from, to], k) => {
    if (from > at) out.push(text.slice(at, from));
    out.push(
      <span key={k} className="hl" title="Quoted as evidence and verified">
        {text.slice(from, to)}
      </span>,
    );
    at = to;
  });
  if (at < text.length) out.push(text.slice(at));
  return <>{out}</>;
}

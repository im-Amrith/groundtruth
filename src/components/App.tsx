"use client";

import { ArrowLeft, FlaskConical, KeyRound, Settings as Cog, Trash2 } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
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
  { id: "hypotheses", label: "1 · Hypotheses" },
  { id: "reach", label: "2 · Find people" },
  { id: "prepare", label: "3 · Prepare" },
  { id: "interviews", label: "4 · Interviews" },
  { id: "decide", label: "5 · Decide" },
  { id: "log", label: "Run log" },
] as const;
type Step = (typeof STEPS)[number]["id"];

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
    <div className="min-h-screen">
      <header className="border-b border-line bg-paper/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <button onClick={() => go("")} className="flex items-baseline gap-2">
            <span className="text-lg font-semibold tracking-tight">Groundtruth</span>
            <span className="hidden text-xs text-ink/55 sm:inline">customer discovery that argues back</span>
          </button>
          <Button variant="ghost" onClick={() => setShowSettings(!showSettings)}>
            <Cog className="size-4" /> Settings
          </Button>
        </div>
        {project && (
          <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2">
            {STEPS.map((s) => (
              <button
                key={s.id}
                onClick={() => go(`#/p/${project.id}/${s.id}`)}
                className={cx(
                  "whitespace-nowrap rounded-md px-3 py-1.5 text-sm",
                  step === s.id ? "bg-ink text-paper" : "text-ink/70 hover:bg-ink/5",
                  s.id === "log" && "ml-auto",
                )}
              >
                {s.label}
              </button>
            ))}
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}
        {!mounted ? null : project ? (
          <>
            <div className="mb-4 flex items-center gap-2 text-sm text-ink/60">
              <button onClick={() => go("")} className="inline-flex items-center gap-1 hover:text-ink">
                <ArrowLeft className="size-4" /> Projects
              </button>
              <span>/</span>
              <input
                className="min-w-0 flex-1 bg-transparent font-medium text-ink outline-none"
                value={project.name}
                onChange={(e) => save({ ...project, name: e.target.value })}
              />
            </div>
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

  return (
    <div className="space-y-8">
      <section className="max-w-3xl pt-4">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Talk to customers. Hear what they actually said.</h1>
        <p className="mt-3 text-ink/70">
          Groundtruth runs the busywork of customer discovery: finding people to interview, drafting honest outreach, preparing unbiased questions,
          transcribing and synthesising interviews. Then it <b>argues with your conclusions</b>. You approve every email and make every call. It
          runs on free, open-weight models.
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs text-ink/60">
          <span className="rounded border border-line bg-white px-2 py-1">3 human checkpoints</span>
          <span className="rounded border border-line bg-white px-2 py-1">every quote checked against the transcript</span>
          <span className="rounded border border-line bg-white px-2 py-1">never sends email on its own</span>
          <span className="rounded border border-line bg-white px-2 py-1">data stays in your browser</span>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h2 className="font-semibold">Start a project</h2>
          <div className="mt-3 space-y-3">
            <Field label="Name">
              <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Restaurant scheduling" />
            </Field>
            <Field label="Your idea" hint="2-3 sentences is enough">
              <textarea
                className={inputCls + " min-h-24"}
                value={idea}
                onChange={(e) => setIdea(e.target.value)}
                placeholder="Who has what problem, and what you think you'd build."
              />
            </Field>
            <Button variant="primary" onClick={create} disabled={!idea.trim()}>
              Create
            </Button>
          </div>
        </Card>
        <Card className="flex flex-col">
          <h2 className="font-semibold">Just looking? Try a demo</h2>
          <p className="mt-2 flex-1 text-sm text-ink/70">
            Fictional studies with 4 ready-made interviews each. One interview is full of leading questions, another contradicts the idea. See
            whether the agent catches it, and whether it lets you call a hypothesis &quot;validated&quot; on thin evidence. The Bengaluru demo
            includes an interview in Hindi.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(
              [
                ["Bengaluru: kirana credit", demoProjectIndia],
                ["Lyon: restaurant scheduling", demoProject],
              ] as const
            ).map(([label, make]) => (
              <Button
                key={label}
                onClick={() => {
                  const p = make();
                  save(p);
                  go(`#/p/${p.id}/interviews`);
                }}
              >
                <FlaskConical className="size-4" /> {label}
              </Button>
            ))}
          </div>
        </Card>
      </div>

      {projects.length > 0 && (
        <section>
          <h2 className="mb-2 font-semibold">Your projects</h2>
          <div className="space-y-2">
            {projects.map((p) => (
              <Card key={p.id} className="flex items-center justify-between !p-3">
                <button className="flex-1 text-left" onClick={() => go(`#/p/${p.id}/hypotheses`)}>
                  <div className="font-medium">{p.name}</div>
                  <div className="text-xs text-ink/55">
                    {p.hypotheses.length} hypotheses · {p.prospects.length} people · {p.interviews.length} interviews
                  </div>
                </button>
                <Button
                  variant="ghost"
                  aria-label="Delete project"
                  onClick={() => confirm(`Delete "${p.name}" and all its interviews from this browser? This cannot be undone.`) && remove(p.id)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function SettingsPanel({ onClose }: { onClose: () => void }) {
  const [s, save] = useSettings();
  const [d, setD] = useState(s);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- sync once settings load from storage
  useEffect(() => setD(s), [s]);
  return (
    <Card className="mb-6 space-y-3">
      <h2 className="font-semibold">Settings</h2>
      <div className="grid gap-3 md:grid-cols-4">
        <Field label="Your name" hint="signs outreach messages">
          <input className={inputCls} value={d.founderName} onChange={(e) => setD({ ...d, founderName: e.target.value })} />
        </Field>
        <Field label="Message language" hint="optional">
          <input className={inputCls} value={d.emailLanguage} onChange={(e) => setD({ ...d, emailLanguage: e.target.value })} placeholder="English, Hindi, French…" />
        </Field>
        <Field label="Phone country code" hint="for WhatsApp links">
          <input className={inputCls + " font-mono"} value={d.countryCode} onChange={(e) => setD({ ...d, countryCode: e.target.value.replace(/[^\d]/g, "") })} placeholder="91" />
        </Field>
        <Field label="Own Groq API key" hint="optional, free">
          <input
            type="password"
            className={inputCls + " font-mono"}
            value={d.groqKey}
            onChange={(e) => setD({ ...d, groqKey: e.target.value })}
            placeholder="gsk_…"
          />
        </Field>
      </div>
      <p className="flex items-start gap-1 text-xs text-ink/60">
        <KeyRound className="mt-0.5 size-3 shrink-0" />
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

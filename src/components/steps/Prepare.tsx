"use client";

import { ClipboardCopy, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import { api, updateProject, useBusy } from "@/lib/client";
import type { Project, Script } from "@/lib/types";
import { Badge, Button, Card, Checkpoint, Empty, ErrorBox, Field, inputCls, SectionTitle } from "../ui";

export function Prepare({ p }: { p: Project }) {
  const { busy, error, run } = useBusy();
  const [drafts, setDrafts] = useState("");
  const set = (fn: (p: Project) => Project) => updateProject(p.id, fn);
  const script = p.script;

  const draftList = () => drafts.split("\n").map((s) => s.replace(/^\s*[-\d.)]+\s*/, "").trim()).filter(Boolean);

  const generate = () =>
    run("gen", async () => {
      const r = await api<{ data: Script }>("/api/coach", { idea: p.idea, hypotheses: p.hypotheses, drafts: draftList() }, p.id);
      set((x) => ({ ...x, script: r.data }));
    });

  const auditScript = () =>
    run("audit", async () => {
      const qs = (p.script?.questions ?? []).map((q) => q.question);
      const r = await api<{ data: Script }>("/api/coach", { idea: p.idea, hypotheses: p.hypotheses, drafts: qs, auditOnly: true }, p.id);
      set((x) => ({ ...x, script: { questions: x.script?.questions ?? [], audit: r.data.audit } }));
    });

  const editQ = (i: number, question: string) =>
    set((x) => ({ ...x, script: x.script && { ...x.script, questions: x.script.questions.map((q, k) => (k === i ? { ...q, question } : q)) } }));

  if (!p.hypotheses.length) return <Empty>Write your hypotheses first (step 1). Questions are built to test them.</Empty>;

  const sections = [...new Set(script?.questions.map((q) => q.section))];
  const copy = () =>
    navigator.clipboard.writeText(
      sections
        .map((s) => `${s}\n${script!.questions.filter((q) => q.section === s).map((q) => `- ${q.question}`).join("\n")}`)
        .join("\n\n"),
    );

  return (
    <div className="space-y-5">
      <SectionTitle
        step="Step 3"
        title="Prepare questions that can prove you wrong"
        sub="Ask about what people actually did, not what they would do. Paste your own questions and the coach flags the leading or hypothetical ones."
      />

      <Card>
        <Field label="Your own draft questions (optional)" hint="one per line">
          <textarea
            className={inputCls + " min-h-24"}
            value={drafts}
            onChange={(e) => setDrafts(e.target.value)}
            placeholder={"Would you use an app that schedules staff automatically?\nDon't you hate doing the rota every week?"}
          />
        </Field>
        <Button variant="primary" className="mt-3" onClick={generate} busy={busy === "gen"}>
          <Sparkles className="size-4" /> {script ? "Rebuild script" : "Build interview script"}
        </Button>
        <div className="mt-3">
          <ErrorBox error={error} />
        </div>
      </Card>

      {script && script.audit.length > 0 && (
        <Card>
          <h3 className="mb-2 font-semibold">Question audit</h3>
          <div className="space-y-2">
            {script.audit.map((a, i) => (
              <div key={i} className="rounded-md bg-sunken p-3 text-sm">
                <div className="flex items-start gap-2">
                  <Badge tone={a.ok ? "green" : "red"}>{a.ok ? "Good" : "Fix"}</Badge>
                  <span className={a.ok ? "" : "line-through decoration-bad"}>{a.original}</span>
                </div>
                {!a.ok && (
                  <>
                    <div className="mt-1 text-secondary">{a.problem}</div>
                    <div className="mt-1">
                      <span className="text-secondary">Better: </span>
                      <b>{a.rewrite}</b>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {script && script.questions.length > 0 && (
        <>
          <Checkpoint title="edit the script">
            It&apos;s your conversation. Reword, delete or add questions, then run the audit again on your edited version.
          </Checkpoint>
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold">Interview script</h3>
              <div className="flex gap-2">
                <Button onClick={auditScript} busy={busy === "audit"}>
                  Audit my edits
                </Button>
                <Button variant="ghost" onClick={copy}>
                  <ClipboardCopy className="size-4" /> Copy
                </Button>
              </div>
            </div>
            {sections.map((s) => (
              <div key={s} className="mb-4">
                <h3 className="mb-2 text-lg">{s}</h3>
                {script.questions.map((q, i) =>
                  q.section !== s ? null : (
                    <div key={i} className="mb-2 flex items-start gap-2">
                      <div className="flex-1">
                        <input className={inputCls} value={q.question} onChange={(e) => editQ(i, e.target.value)} />
                        <div className="mt-1 text-xs text-muted">
                          <Badge>{q.tests}</Badge> {q.why}
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        aria-label="Delete question"
                        onClick={() =>
                          set((x) => ({ ...x, script: x.script && { ...x.script, questions: x.script.questions.filter((_, k) => k !== i) } }))
                        }
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  ),
                )}
              </div>
            ))}
          </Card>
        </>
      )}
    </div>
  );
}

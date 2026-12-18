"use client";

import { Plus, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import { api, updateProject, useBusy } from "@/lib/client";
import type { HypothesesOutT } from "@/lib/schemas";
import type { Hypothesis, HypothesisType, Project } from "@/lib/types";
import { Badge, Button, Card, Checkpoint, ErrorBox, Field, inputCls, SectionTitle, VERDICT } from "../ui";
import { IcpNotice } from "../IcpNotice";

const TYPES: { v: HypothesisType; label: string }[] = [
  { v: "customer", label: "Customer" },
  { v: "problem", label: "Problem" },
  { v: "solution", label: "Current solution" },
  { v: "willingness_to_pay", label: "Willingness to pay" },
];

export function nextHid(hs: Hypothesis[]) {
  const n = hs.reduce((m, h) => Math.max(m, Number(h.id.replace(/\D/g, "")) || 0), 0);
  return `H${n + 1}`;
}

export function Hypotheses({ p }: { p: Project }) {
  const { busy, error, run } = useBusy();
  const [riskiest, setRiskiest] = useState<string | null>(null);
  const set = (fn: (p: Project) => Project) => updateProject(p.id, fn);

  const generate = () =>
    run("gen", async () => {
      const r = await api<{ data: HypothesesOutT }>("/api/hypotheses", { idea: p.idea }, p.id);
      setRiskiest(r.data.riskiest);
      set((x) => ({
        ...x,
        hypotheses: r.data.hypotheses.map((h, i) => ({ id: `H${i + 1}`, text: h.text, type: h.type })),
        icp: r.data.icp,
      }));
    });

  const editH = (id: string, patch: Partial<Hypothesis>) =>
    set((x) => ({ ...x, hypotheses: x.hypotheses.map((h) => (h.id === id ? { ...h, ...patch } : h)) }));

  return (
    <div className="space-y-5">
      <SectionTitle
        step="Step 1"
        title="Turn your idea into testable hypotheses"
        sub="Interviews only help if you know what could prove you wrong. The agent drafts falsifiable hypotheses; you own the final list."
      />

      <Card>
        <Field label="Your idea" hint="Who has what problem, and what you think you'd build">
          <textarea
            className={inputCls + " min-h-28"}
            value={p.idea}
            onChange={(e) => set((x) => ({ ...x, idea: e.target.value }))}
          />
        </Field>
        <div className="mt-3 flex items-center gap-2">
          <Button variant="primary" onClick={generate} busy={busy === "gen"} disabled={!p.idea.trim()}>
            <Sparkles className="size-4" /> {p.hypotheses.length ? "Regenerate hypotheses" : "Draft hypotheses"}
          </Button>
          {p.hypotheses.length > 0 && <span className="text-xs text-ink/55">Regenerating replaces your current list.</span>}
        </div>
        <div className="mt-3">
          <ErrorBox error={error} onRetry={generate} />
        </div>
      </Card>

      {p.hypotheses.length > 0 && (
        <>
          <Checkpoint title="edit the hypotheses">
            Rewrite anything vague, delete what you don&apos;t believe, add what&apos;s missing. Every later step (questions, analysis,
            challenges) tests exactly this list.
          </Checkpoint>
          {riskiest && (
            <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
              <b>Riskiest assumption (agent&apos;s view):</b> {riskiest}
            </div>
          )}
          <div className="space-y-2">
            {p.hypotheses.map((h) => (
              <Card key={h.id} className="flex items-start gap-3 !p-3">
                <span className="mt-2 w-8 shrink-0 font-mono text-sm font-semibold text-accent">{h.id}</span>
                <div className="flex-1 space-y-2">
                  <textarea
                    className={inputCls + " min-h-14"}
                    value={h.text}
                    onChange={(e) => editH(h.id, { text: e.target.value })}
                  />
                  <div className="flex items-center gap-2">
                    <select
                      className="rounded-md border border-line bg-white px-2 py-1 text-xs"
                      value={h.type}
                      onChange={(e) => editH(h.id, { type: e.target.value as HypothesisType })}
                    >
                      {TYPES.map((t) => (
                        <option key={t.v} value={t.v}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                    {h.verdict && <Badge tone={VERDICT[h.verdict].tone}>Your verdict: {VERDICT[h.verdict].label}</Badge>}
                  </div>
                </div>
                <Button
                  variant="ghost"
                  aria-label="Delete hypothesis"
                  onClick={() => set((x) => ({ ...x, hypotheses: x.hypotheses.filter((y) => y.id !== h.id) }))}
                >
                  <Trash2 className="size-4" />
                </Button>
              </Card>
            ))}
            <Button
              onClick={() =>
                set((x) => ({ ...x, hypotheses: [...x.hypotheses, { id: nextHid(x.hypotheses), text: "", type: "problem" }] }))
              }
            >
              <Plus className="size-4" /> Add hypothesis
            </Button>
          </div>

          <Card>
            <h3 className="mb-3 font-semibold">Who to interview (ideal customer profile)</h3>
            <div className="grid gap-3 md:grid-cols-2">
              <Field label="Description">
                <textarea
                  className={inputCls + " min-h-20"}
                  value={p.icp?.description ?? ""}
                  onChange={(e) => set((x) => ({ ...x, icp: { osmTags: [], location: "", ...x.icp, description: e.target.value } }))}
                />
              </Field>
              <div className="space-y-3">
                <Field label="Location" hint="Used to find local businesses">
                  <input
                    className={inputCls}
                    value={p.icp?.location ?? ""}
                    onChange={(e) => set((x) => ({ ...x, icp: { description: "", osmTags: [], ...x.icp, location: e.target.value } }))}
                  />
                </Field>
                <Field label="Who are they?" hint="Decides how you find them in step 2">
                  <select
                    className={inputCls}
                    value={p.icp?.customerKind ?? "business"}
                    onChange={(e) =>
                      set((x) => ({
                        ...x,
                        icp: { description: "", location: "", osmTags: [], ...x.icp, customerKind: e.target.value as "business" | "individual" },
                      }))
                    }
                  >
                    <option value="business">Businesses (shops, restaurants, clinics, offices…)</option>
                    <option value="individual">Individual people (consumers, travellers, employees…)</option>
                  </select>
                </Field>
                <Field
                  label={p.icp?.customerKind === "individual" ? "Businesses that can introduce you (OpenStreetMap tags)" : "OpenStreetMap tags"}
                  hint="comma-separated, e.g. amenity=restaurant"
                >
                  <input
                    className={inputCls + " font-mono"}
                    value={p.icp?.osmTags.join(", ") ?? ""}
                    onChange={(e) =>
                      set((x) => ({
                        ...x,
                        icp: { description: "", location: "", ...x.icp, osmTags: e.target.value.split(",").map((s) => s.trim()) },
                      }))
                    }
                  />
                </Field>
              </div>
            </div>
            <div className="mt-3">
              <IcpNotice icp={p.icp} tags={p.icp?.osmTags ?? []} />
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

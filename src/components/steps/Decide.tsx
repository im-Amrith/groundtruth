"use client";

import { Download, RefreshCw, Swords } from "lucide-react";
import { useState } from "react";
import { api, now, updateProject, useBusy } from "@/lib/client";
import type { HypothesesOutT } from "@/lib/schemas";
import type { ChallengeResult, Hypothesis, Project, Stance, Verdict } from "@/lib/types";
import { Badge, Button, Card, Checkpoint, Empty, ErrorBox, inputCls, SectionTitle, STANCE, VERDICT } from "../ui";

function tally(p: Project, hid: string) {
  const t: Record<Stance, number> = { supports: 0, contradicts: 0, mixed: 0, no_evidence: 0 };
  for (const iv of p.interviews) {
    if (!iv.analysis) continue;
    const e = iv.analysis.hypothesisEvidence.find((x) => x.hypothesisId === hid);
    t[e?.stance ?? "no_evidence"]++;
  }
  return t;
}

/** Rule-based sanity checks on a verdict (no AI). */
function ruleWarnings(p: Project, h: Hypothesis): string[] {
  const t = tally(p, h.id);
  const w: string[] = [];
  const n = t.supports + t.contradicts + t.mixed;
  if (h.verdict === "validated" && t.supports < 3) w.push(`Only ${t.supports} interview(s) support this. 3+ independent signals is a common minimum.`);
  if (h.verdict === "validated" && t.contradicts > 0) w.push(`${t.contradicts} interview(s) contradict it.`);
  if (h.verdict === "invalidated" && t.supports > t.contradicts) w.push("More interviews support it than contradict it.");
  if (h.verdict && n === 0) w.push("No interview produced evidence on this, so the verdict is a guess.");
  return w;
}

export function Decide({ p }: { p: Project }) {
  const { busy, error, run } = useBusy();
  const [proposal, setProposal] = useState<HypothesesOutT | null>(null);
  const analysed = p.interviews.filter((i) => i.analysis);
  const set = (fn: (p: Project) => Project) => updateProject(p.id, fn);
  const editH = (id: string, patch: Partial<Hypothesis>) =>
    set((x) => ({ ...x, hypotheses: x.hypotheses.map((h) => (h.id === id ? { ...h, ...patch } : h)) }));
  const allJudged = p.hypotheses.length > 0 && p.hypotheses.every((h) => h.verdict);

  if (!analysed.length) return <Empty>Analyse at least one interview (step 4) to see the evidence here.</Empty>;

  const challenge = () =>
    run("challenge", async () => {
      const r = await api<{ data: Omit<ChallengeResult, "createdAt"> }>(
        "/api/challenge",
        { idea: p.idea, hypotheses: p.hypotheses, interviews: analysed.map(({ name, role, analysis }) => ({ name, role, analysis })) },
        p.id,
      );
      set((x) => ({ ...x, challenge: { ...r.data, createdAt: now() } }));
    });

  const revise = () =>
    run("revise", async () => {
      const learnings = p.challenge?.challenges.map((c) => `${c.hypothesisId}: ${c.evidenceSummary}`).join("\n");
      const r = await api<{ data: HypothesesOutT }>("/api/hypotheses", { idea: p.idea, previous: p.hypotheses, learnings }, p.id);
      setProposal(r.data);
    });

  const exportMemo = () => {
    const md = memo(p);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    a.download = `${p.name.replace(/\W+/g, "-").toLowerCase()}-decision-memo.md`;
    a.click();
  };

  return (
    <div className="space-y-5">
      <SectionTitle
        step="Step 5"
        title="Weigh the evidence and decide"
        sub="You give the verdicts. The agent then argues against them where the evidence is thin, and you answer before you decide."
        right={
          <Button onClick={exportMemo}>
            <Download className="size-4" /> Export decision memo
          </Button>
        }
      />

      <Card className="overflow-x-auto">
        <h3 className="mb-2 font-semibold">Evidence matrix</h3>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted">
              <th className="py-1 pr-2">Hypothesis</th>
              {analysed.map((iv) => (
                <th key={iv.id} className="px-1 py-1 font-medium">
                  {iv.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {p.hypotheses.map((h) => (
              <tr key={h.id} className="border-t border-line">
                <td className="max-w-xs py-2 pr-2">
                  <span className="font-semibold text-accent tabular-nums">{h.id}</span> {h.text}
                </td>
                {analysed.map((iv) => {
                  const st = iv.analysis!.hypothesisEvidence.find((x) => x.hypothesisId === h.id)?.stance ?? "no_evidence";
                  return (
                    <td key={iv.id} className="px-1 py-2">
                      <Badge tone={STANCE[st].tone}>{STANCE[st].label}</Badge>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Checkpoint title="give your verdict on each hypothesis">
        Validated, invalidated, or unclear, and say why in your own words. The agent won&apos;t pick for you. Simple rules (no AI) warn you when a
        verdict outruns the evidence.
      </Checkpoint>

      <div className="space-y-3">
        {p.hypotheses.map((h) => {
          const t = tally(p, h.id);
          const warns = ruleWarnings(p, h);
          const c = p.challenge?.challenges.find((x) => x.hypothesisId === h.id);
          return (
            <Card key={h.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex-1 text-sm">
                  <span className="font-semibold text-accent tabular-nums">{h.id}</span> {h.text}
                  <div className="mt-1 flex gap-1 text-xs">
                    <Badge tone="green">{t.supports} support</Badge>
                    <Badge tone="red">{t.contradicts} contradict</Badge>
                    <Badge tone="amber">{t.mixed} mixed</Badge>
                    <Badge>{t.no_evidence} silent</Badge>
                  </div>
                </div>
                <div className="flex gap-1">
                  {(["validated", "invalidated", "unclear"] as Verdict[]).map((v) => (
                    <Button key={v} variant={h.verdict === v ? "primary" : "secondary"} onClick={() => editH(h.id, { verdict: v })}>
                      {VERDICT[v].label}
                    </Button>
                  ))}
                </div>
              </div>
              <textarea
                className={inputCls + " mt-2 min-h-14"}
                placeholder="Why? What convinced you?"
                value={h.founderNote ?? ""}
                onChange={(e) => editH(h.id, { founderNote: e.target.value })}
              />
              {warns.map((w, i) => (
                <div key={i} className="mt-1 text-sm text-warn">
                  <span className="font-medium">Check: </span>
                  {w}
                </div>
              ))}

              {c && (
                <div className="mt-4 rounded-lg border-l-2 border-bad bg-sunken p-4 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <Swords className="size-4" />
                    <b>Devil&apos;s advocate</b>
                    <Badge tone={STANCE[c.agentReading].tone}>reads evidence as: {STANCE[c.agentReading].label}</Badge>
                    {c.agreesWithFounder ? <Badge tone="green">agrees with you</Badge> : <Badge tone="red">disagrees with you</Badge>}
                  </div>
                  <p className="mt-1 text-secondary">{c.evidenceSummary}</p>
                  <p className="mt-2 font-medium">“{c.challenge}”</p>
                  <p className="mt-1 text-secondary">
                    <b>Would change its mind if:</b> {c.whatWouldChangeMyMind}
                  </p>
                  {c.missingEvidence && (
                    <p className="mt-1 text-secondary">
                      <b>Missing:</b> {c.missingEvidence}
                    </p>
                  )}
                  <textarea
                    className={inputCls + " mt-2 min-h-12"}
                    placeholder="Your answer to the challenge (goes into the memo)"
                    value={c.response ?? ""}
                    onChange={(e) =>
                      set((x) => ({
                        ...x,
                        challenge: x.challenge && {
                          ...x.challenge,
                          challenges: x.challenge.challenges.map((y) => (y.hypothesisId === h.id ? { ...y, response: e.target.value } : y)),
                        },
                      }))
                    }
                  />
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <Card>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary" onClick={challenge} busy={busy === "challenge"} disabled={!allJudged}>
            <Swords className="size-4" /> {p.challenge ? "Challenge my verdicts again" : "Challenge my verdicts"}
          </Button>
          {!allJudged && <span className="text-sm text-muted">Give a verdict on every hypothesis first, so the agent argues with your view, not its own.</span>}
        </div>
        {p.challenge && p.challenge.blindSpots.length > 0 && (
          <div className="mt-3">
            <div className="text-sm font-semibold">Blind spots in this study</div>
            <ul className="list-disc pl-5 text-sm">
              {p.challenge.blindSpots.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-3">
          <ErrorBox error={error} />
        </div>
      </Card>

      <Card>
        <h3 className="font-semibold">Your decision</h3>
        <p className="mb-2 text-sm text-muted">Persevere, pivot, narrow the segment, or run another round? Write it down. Only you decide this.</p>
        <textarea
          className={inputCls + " min-h-20"}
          value={p.decision?.text ?? ""}
          onChange={(e) => set((x) => ({ ...x, decision: { text: e.target.value, decidedAt: now() } }))}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={revise} busy={busy === "revise"} disabled={!allJudged}>
            <RefreshCw className="size-4" /> Propose next-round hypotheses
          </Button>
        </div>
        {proposal && (
          <div className="mt-3 space-y-2 rounded-md bg-sunken p-3 text-sm">
            <div className="font-semibold">Proposed for the next round (nothing changes until you accept)</div>
            {proposal.hypotheses.map((h, i) => (
              <div key={i} className="flex items-start gap-2">
                <span className="flex-1">{h.text}</span> <Badge>{h.type}</Badge>
              </div>
            ))}
            <div className="text-secondary">Segment: {proposal.icp.description}</div>
            <div className="flex gap-2">
              <Button
                variant="primary"
                onClick={() => {
                  exportMemo();
                  set((x) => ({
                    ...x,
                    hypotheses: proposal.hypotheses.map((h, i) => ({ id: `H${i + 1}`, text: h.text, type: h.type })),
                    icp: proposal.icp,
                    challenge: undefined,
                  }));
                  setProposal(null);
                }}
              >
                Accept (saves memo of this round first)
              </Button>
              <Button variant="ghost" onClick={() => setProposal(null)}>
                Discard
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}

function memo(p: Project): string {
  const analysed = p.interviews.filter((i) => i.analysis);
  const lines = [
    `# Decision memo: ${p.name}`,
    `_${new Date().toLocaleDateString()} · ${analysed.length} interviews analysed · generated with Groundtruth (evidence by AI, verdicts and decision by the founder)_`,
    "",
    "## Idea",
    p.idea,
    "",
    "## Hypotheses",
  ];
  for (const h of p.hypotheses) {
    const t = tally(p, h.id);
    const c = p.challenge?.challenges.find((x) => x.hypothesisId === h.id);
    lines.push(
      `### ${h.id}: ${h.text}`,
      `- **Founder verdict:** ${h.verdict ?? "none"}${h.founderNote ? `. ${h.founderNote}` : ""}`,
      `- **Evidence:** ${t.supports} support · ${t.contradicts} contradict · ${t.mixed} mixed · ${t.no_evidence} silent`,
    );
    for (const iv of analysed) {
      const e = iv.analysis!.hypothesisEvidence.find((x) => x.hypothesisId === h.id);
      const q = e?.quotes.find((x) => x.verified);
      if (q) lines.push(`  - ${iv.name}: “${q.text}” (L${q.lineId})`);
    }
    if (c) {
      lines.push(`- **Devil's advocate:** ${c.agreesWithFounder ? "agrees" : "disagrees"}. ${c.challenge}`);
      if (c.response) lines.push(`- **Founder's answer:** ${c.response}`);
    }
    lines.push("");
  }
  if (p.challenge?.blindSpots.length) lines.push("## Blind spots", ...p.challenge.blindSpots.map((b) => `- ${b}`), "");
  lines.push("## Decision", p.decision?.text || "_Not decided yet._", "");
  return lines.join("\n");
}

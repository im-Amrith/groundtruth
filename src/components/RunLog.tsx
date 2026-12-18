"use client";

import type { Project } from "@/lib/types";
import { Badge, Card, Empty, SectionTitle } from "./ui";

export function RunLog({ p }: { p: Project }) {
  const log = p.runLog;
  const ok = log.filter((l) => l.ok);
  const tokens = ok.reduce((n, l) => n + l.promptTokens + l.completionTokens, 0);
  const byAgent = new Map<string, { calls: number; tokens: number; models: Set<string> }>();
  for (const l of ok) {
    const a = byAgent.get(l.agent) ?? { calls: 0, tokens: 0, models: new Set() };
    a.calls++;
    a.tokens += l.promptTokens + l.completionTokens;
    a.models.add(l.model);
    byAgent.set(l.agent, a);
  }

  return (
    <div className="space-y-4">
      <SectionTitle
        title="Run log"
        sub="Every model call this project made: which agent, which free model, how many tokens. Nothing hidden. Calls are proxied to Groq; your data is stored only in this browser."
      />
      {log.length === 0 ? (
        <Empty>No calls yet.</Empty>
      ) : (
        <>
          <dl className="flex flex-wrap gap-x-12 gap-y-4 border-y border-line py-5">
            {(
              [
                ["Successful calls", ok.length.toLocaleString()],
                ["Tokens, free tier", tokens.toLocaleString()],
                ["Failed calls", (log.length - ok.length).toLocaleString()],
                ["Cost", "€0"],
              ] as const
            ).map(([label, value]) => (
              <div key={label}>
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="font-display text-3xl font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <Card className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-muted">
                <tr>
                  <th className="py-1">Agent</th>
                  <th>Calls</th>
                  <th>Tokens</th>
                  <th>Avg / call</th>
                  <th>Models used</th>
                </tr>
              </thead>
              <tbody>
                {[...byAgent.entries()].map(([k, v]) => (
                  <tr key={k} className="border-t border-line">
                    <td className="py-2">{k}</td>
                    <td>{v.calls}</td>
                    <td>{v.tokens.toLocaleString()}</td>
                    <td>{Math.round(v.tokens / v.calls).toLocaleString()}</td>
                    <td className="text-sm">{[...v.models].join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Card className="max-h-96 overflow-auto">
            <table className="w-full text-sm">
              <tbody>
                {[...log].reverse().map((l, i) => (
                  <tr key={i} className="border-t border-line align-top">
                    <td className="py-1 pr-2 text-muted">{new Date(l.at).toLocaleTimeString()}</td>
                    <td className="pr-2">{l.agent}</td>
                    <td className="pr-2">{l.model}</td>
                    <td className="pr-2">{l.promptTokens + l.completionTokens} tok</td>
                    <td className="pr-2">{(l.ms / 1000).toFixed(1)}s</td>
                    <td className="pr-2">{l.attempts > 1 ? <Badge tone="amber">{l.attempts} attempts</Badge> : null}</td>
                    <td>{l.ok ? <Badge tone="green">ok</Badge> : <Badge tone="red">{l.note}</Badge>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </>
      )}
    </div>
  );
}

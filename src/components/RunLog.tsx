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
          <div className="grid gap-3 sm:grid-cols-4">
            <Card>
              <div className="text-2xl font-semibold">{ok.length}</div>
              <div className="text-xs text-ink/55">successful calls</div>
            </Card>
            <Card>
              <div className="text-2xl font-semibold">{tokens.toLocaleString()}</div>
              <div className="text-xs text-ink/55">tokens (free tier)</div>
            </Card>
            <Card>
              <div className="text-2xl font-semibold">{log.length - ok.length}</div>
              <div className="text-xs text-ink/55">failed calls</div>
            </Card>
            <Card>
              <div className="text-2xl font-semibold">€0</div>
              <div className="text-xs text-ink/55">cost</div>
            </Card>
          </div>
          <Card className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-ink/55">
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
                    <td className="py-1.5">{k}</td>
                    <td>{v.calls}</td>
                    <td>{v.tokens.toLocaleString()}</td>
                    <td>{Math.round(v.tokens / v.calls).toLocaleString()}</td>
                    <td className="font-mono text-xs">{[...v.models].join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <Card className="max-h-96 overflow-auto">
            <table className="w-full text-xs">
              <tbody>
                {[...log].reverse().map((l, i) => (
                  <tr key={i} className="border-t border-line align-top">
                    <td className="py-1 pr-2 text-ink/50">{new Date(l.at).toLocaleTimeString()}</td>
                    <td className="pr-2">{l.agent}</td>
                    <td className="pr-2 font-mono">{l.model}</td>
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

import { chatJSON } from "@/lib/server/groq";
import { body, handle } from "@/lib/server/handler";
import { DEVILS_ADVOCATE } from "@/lib/server/prompts";
import { ChallengeOut } from "@/lib/schemas";
import type { Hypothesis, Interview } from "@/lib/types";

export const maxDuration = 60;

interface In {
  idea: string;
  hypotheses: Hypothesis[];
  interviews: Pick<Interview, "name" | "role" | "analysis">[];
}

export const POST = handle(async (req, key) => {
  const { idea, hypotheses, interviews } = await body<In>(req);
  const analysed = interviews.filter((i) => i.analysis);
  if (!analysed.length) throw new Error("Analyse at least one interview first.");

  // Compact evidence table: per hypothesis, per interview, stance + best verified quote.
  const evidence = hypotheses
    .map((h) => {
      const rows = analysed.map((iv) => {
        const e = iv.analysis!.hypothesisEvidence.find((x) => x.hypothesisId === h.id);
        const q = e?.quotes.find((x) => x.verified !== false)?.text;
        return `  - ${iv.name} (${iv.role}): ${e?.stance ?? "no_evidence"}${q ? ` | "${q.slice(0, 160)}"` : ""}`;
      });
      return `${h.id}: ${h.text}\n  FOUNDER VERDICT: ${h.verdict ?? "none yet"}${h.founderNote ? ` (note: ${h.founderNote.slice(0, 300)})` : ""}\n${rows.join("\n")}`;
    })
    .join("\n\n");

  const weak = analysed.reduce((n, iv) => n + iv.analysis!.weakSignals.length, 0);
  const leading = analysed.reduce((n, iv) => n + iv.analysis!.leadingQuestions.length, 0);

  const user = `Idea: ${idea.slice(0, 1200)}

Study: ${analysed.length} interviews analysed. Interviewer asked ${leading} leading/hypothetical questions. ${weak} weak signals (compliments/hypotheticals) were recorded.

Evidence by hypothesis:
${evidence}`;

  return chatJSON({ agent: "Devil's Advocate", tier: "smart", system: DEVILS_ADVOCATE, user, schema: ChallengeOut, key, maxTokens: 2500, temperature: 0.3 });
});

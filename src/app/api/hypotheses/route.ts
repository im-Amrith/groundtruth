import { chatJSON } from "@/lib/server/groq";
import { body, handle } from "@/lib/server/handler";
import { HYPOTHESES } from "@/lib/server/prompts";
import { HypothesesOut } from "@/lib/schemas";
import type { Hypothesis } from "@/lib/types";

export const maxDuration = 60;

interface In {
  idea: string;
  /** Revise mode: previous hypotheses with founder verdicts + notes. */
  previous?: Hypothesis[];
  learnings?: string;
}

export const POST = handle(async (req, key) => {
  const { idea, previous, learnings } = await body<In>(req);
  if (!idea?.trim()) throw new Error("Describe your idea first.");

  let user = `Startup idea (from the founder):\n"""${idea.slice(0, 3000)}"""`;
  if (previous?.length) {
    user += `\n\nThis is a REVISION after interviews. Previous hypotheses and the founder's verdicts:\n${previous
      .map((h) => `- [${h.verdict ?? "untested"}] ${h.text}${h.founderNote ? ` (founder note: ${h.founderNote})` : ""}`)
      .join("\n")}`;
    if (learnings) user += `\n\nKey learnings so far:\n${learnings.slice(0, 2500)}`;
    user += `\n\nKeep validated hypotheses (sharpen them if useful), replace or reframe invalidated ones, and add the next riskiest assumptions to test. Update the ICP if the evidence points to a different segment.`;
  }

  return chatJSON({ agent: "Hypothesis Builder", tier: "smart", system: HYPOTHESES, user, schema: HypothesesOut, key, maxTokens: 1800 });
});

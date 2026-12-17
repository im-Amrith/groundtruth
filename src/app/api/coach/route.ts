import { chatJSON } from "@/lib/server/groq";
import { body, handle } from "@/lib/server/handler";
import { COACH } from "@/lib/server/prompts";
import { CoachOut } from "@/lib/schemas";
import type { Hypothesis } from "@/lib/types";

export const maxDuration = 60;

interface In {
  idea: string;
  hypotheses: Hypothesis[];
  drafts?: string[];
  interviewee?: string;
  /** Only audit the drafts; skip writing a script. */
  auditOnly?: boolean;
}

export const POST = handle(async (req, key) => {
  const { idea, hypotheses, drafts = [], interviewee, auditOnly } = await body<In>(req);
  const user = [
    `Idea: ${idea.slice(0, 1500)}`,
    `Hypotheses:\n${hypotheses.map((h) => `${h.id}: (${h.type}) ${h.text}`).join("\n")}`,
    interviewee ? `Interviewee context: ${interviewee.slice(0, 600)}` : "",
    drafts.length ? `Founder's draft questions to audit:\n${drafts.map((d, i) => `${i + 1}. ${d}`).join("\n")}` : "Founder wrote no draft questions; return an empty audit list.",
    auditOnly ? "Only do Task B (audit). Return an empty questions list." : "",
  ]
    .filter(Boolean)
    .join("\n\n");

  return chatJSON({ agent: "Interview Coach", tier: "smart", system: COACH, user, schema: CoachOut, key, maxTokens: 2200 });
});

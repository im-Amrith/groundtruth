import { chatJSON } from "@/lib/server/groq";
import { body, handle } from "@/lib/server/handler";
import { ANALYST } from "@/lib/server/prompts";
import { AnalysisOut } from "@/lib/schemas";
import { formatLines } from "@/lib/transcript";
import type { Hypothesis, Line } from "@/lib/types";

export const maxDuration = 60;

interface In {
  hypotheses: Hypothesis[];
  interviewee: string;
  lines: Line[]; // one chunk; the client splits long transcripts
  part: number;
  parts: number;
}

export const POST = handle(async (req, key) => {
  const { hypotheses, interviewee, lines, part, parts } = await body<In>(req);
  if (!lines?.length) throw new Error("Empty transcript.");
  const text = formatLines(lines);
  if (text.length > 14000) throw new Error("Chunk too large; split the transcript.");

  const user = [
    `Hypotheses (use these ids):\n${hypotheses.map((h) => `${h.id}: ${h.text}`).join("\n")}`,
    `Interviewee: ${interviewee || "unknown"}`,
    `Transcript part ${part} of ${parts}:\n${text}`,
  ].join("\n\n");

  return chatJSON({ agent: "Synthesizer + Bias Auditor", tier: "smart", system: ANALYST, user, schema: AnalysisOut, key, maxTokens: 2500 });
});

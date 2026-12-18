import { z } from "zod";

// Lenient schemas for model output: models drift, so we coerce and default
// rather than fail on small deviations. Anything structurally wrong still fails
// and triggers a repair retry in chatJSON.

const str = z.coerce.string().catch("");
const num = (min: number, max: number, d: number) =>
  z.coerce.number().catch(d).transform((n) => Math.max(min, Math.min(max, Math.round(n))));
const arr = <T extends z.ZodTypeAny>(item: T) => z.array(item).catch([]).default([]);

const quote = z.object({ lineId: z.coerce.number().catch(-1), text: str });
const stance = z.enum(["supports", "contradicts", "mixed", "no_evidence"]).catch("no_evidence");

export const HypothesesOut = z.object({
  hypotheses: z
    .array(
      z.object({
        text: str,
        type: z.enum(["customer", "problem", "solution", "willingness_to_pay"]).catch("problem"),
      }),
    )
    .min(1),
  icp: z.object({
    description: str,
    osmTags: arr(str),
    location: str,
    customerKind: z.enum(["business", "individual"]).catch("business"),
    whereToFind: arr(str),
  }),
  riskiest: str,
});

export const CoachOut = z.object({
  // Required (no catch): a missing list means bad output, which triggers a repair retry.
  questions: z.array(z.object({ section: str, question: str, tests: str, why: str })),
  audit: z.array(
    z.object({ original: str, problem: str, rewrite: str, ok: z.coerce.boolean().catch(false) }),
  ),
});

export const AnalysisOut = z.object({
  summary: str,
  pains: arr(z.object({ title: str, severity: num(1, 5, 3), quotes: arr(quote) })),
  hypothesisEvidence: z
    .array(z.object({ hypothesisId: str, stance, reasoning: str, quotes: arr(quote) }))
    .min(1),
  leadingQuestions: arr(
    z.object({ lineId: z.coerce.number().catch(-1), question: str, issue: str, betterQuestion: str }),
  ),
  weakSignals: arr(z.object({ lineId: z.coerce.number().catch(-1), text: str, why: str })),
  followUps: arr(str),
});

export const ChallengeOut = z.object({
  challenges: z.array(
    z.object({
      hypothesisId: str,
      evidenceSummary: str,
      agentReading: stance,
      agreesWithFounder: z.coerce.boolean().catch(true),
      challenge: str,
      whatWouldChangeMyMind: str,
      missingEvidence: str,
    }),
  ),
  blindSpots: arr(str),
});

export const OsmPlanOut = z.object({
  osmTags: arr(str),
  location: str,
  customerKind: z.enum(["business", "individual"]).catch("business"),
  whereToFind: arr(str),
  note: str,
});

export const FitOut = z.object({
  score: num(0, 100, 0),
  reasons: arr(str),
  evidence: arr(z.object({ quote: str })),
  likelyContactRole: str,
});

export const EmailOut = z.object({
  subject: str,
  body: str,
});

export type HypothesesOutT = z.infer<typeof HypothesesOut>;
export type AnalysisOutT = z.infer<typeof AnalysisOut>;

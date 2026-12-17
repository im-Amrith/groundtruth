import { chatJSON } from "@/lib/server/groq";
import { body, handle } from "@/lib/server/handler";
import { OUTREACH, OUTREACH_WHATSAPP } from "@/lib/server/prompts";
import { EmailOut } from "@/lib/schemas";
import type { Channel, Prospect } from "@/lib/types";

export const maxDuration = 60;

interface In {
  idea: string;
  problem: string;
  prospect: Prospect;
  language?: string;
  channel?: Channel;
}

export const POST = handle(async (req, key) => {
  const { idea, problem, prospect, language, channel = "email" } = await body<In>(req);
  const evidence = prospect.fit?.evidence.filter((e) => e.verified !== false).map((e) => `"${e.quote}"`).join("; ");
  const user = [
    `Problem the founder is researching: ${problem.slice(0, 600)}`,
    `Founder's idea (do NOT pitch it, context only): ${idea.slice(0, 600)}`,
    `Recipient business: ${prospect.name} (${prospect.category})${prospect.address ? `, ${prospect.address}` : ""}`,
    evidence ? `Verified details from their website: ${evidence}` : "No website details available: keep it generic but honest.",
    prospect.fit?.reasons.length ? `Why they might relate: ${prospect.fit.reasons.join("; ")}` : "",
    language ? `Write the message in ${language}.` : "",
  ]
    .filter(Boolean)
    .join("\n");
  const wa = channel === "whatsapp";
  return chatJSON({
    agent: wa ? "Outreach Writer (WhatsApp)" : "Outreach Writer",
    tier: "smart",
    system: wa ? OUTREACH_WHATSAPP : OUTREACH,
    user,
    schema: EmailOut,
    key,
    maxTokens: 900,
    temperature: 0.5,
  });
});

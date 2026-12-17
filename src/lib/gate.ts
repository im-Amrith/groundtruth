// Pre-send gate: plain rules, no model. Inspired by Sellbird's pre-send checks.
// A message with any "block" issue cannot be opened for sending.

import type { Channel } from "./types";

export interface GateIssue {
  level: "block" | "warn";
  message: string;
}

const BANNED = [
  "game-changer", "game changer", "revolutionary", "disrupt", "synergy", "limited time",
  "act now", "guarantee", "risk-free", "free trial", "discount", "buy now", "100%",
  "don't miss", "exclusive offer", "i hope this email finds you well", "quick question",
];

export function checkMessage(input: {
  channel?: Channel;
  to?: string;
  subject: string;
  body: string;
  /** Founder's real name from Settings; the body must contain it (or the placeholder). */
  founderName?: string;
}): GateIssue[] {
  const wa = input.channel === "whatsapp";
  const issues: GateIssue[] = [];
  const text = `${input.subject}\n${input.body}`;
  const lower = text.toLowerCase();

  if (wa) {
    if (!input.to) issues.push({ level: "block", message: "No WhatsApp/phone number with country code. Add one, or set a default country code in Settings." });
    else if (!/^\d{10,15}$/.test(input.to)) issues.push({ level: "block", message: `"${input.to}" doesn't look like a full international number.` });
  } else if (!input.to) issues.push({ level: "block", message: "No email address. Find one on their website or contact them another way." });
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.to)) issues.push({ level: "block", message: `"${input.to}" is not a valid email address.` });

  const tags = text.match(/\{\{[^}]*\}\}|\[[A-Z][A-Za-z _]*\]|<[A-Z][A-Za-z _]*>/g);
  if (tags) issues.push({ level: "block", message: `Unfilled placeholder: ${[...new Set(tags)].join(", ")}` });

  if (input.founderName !== undefined && !input.body.includes("{{founder_name}}") && !(input.founderName && input.body.includes(input.founderName)))
    issues.push({ level: "block", message: "Your name isn't in the message. The AI may have invented a name: check who it says is writing." });

  const words = input.body.trim().split(/\s+/).length;
  const [warnAt, blockAt] = wa ? [80, 120] : [120, 150];
  if (words > blockAt) issues.push({ level: "block", message: `Too long (${words} words). Keep it under ${blockAt}.` });
  else if (words > warnAt) issues.push({ level: "warn", message: `${words} words. Shorter messages get more replies.` });

  const links = input.body.match(/https?:\/\/|www\./g)?.length ?? 0;
  if (links > (wa ? 0 : 1)) issues.push({ level: "block", message: wa ? "Links in a first WhatsApp message look like spam. Remove them." : `${links} links. Use at most one (ideally none).` });

  const hits = BANNED.filter((b) => lower.includes(b));
  if (hits.length) issues.push({ level: "warn", message: `Salesy phrases: ${hits.join(", ")}` });

  const plain = input.body.replace(/[‘’]/g, "'").replace(/[“”]/g, '"');
  if (!/(not for you|isn't for you|no thanks|reply ['"]?no|won't follow up|won't message|not contact you again|unsubscribe|not interested)/i.test(plain))
    issues.push({ level: "block", message: "No opt-out line. Give them an easy way to say no." });

  if (!wa) {
    if (!input.subject.trim()) issues.push({ level: "block", message: "Empty subject." });
    else if (input.subject.length > 60) issues.push({ level: "warn", message: "Subject over 60 characters." });
  }

  if (/would you (use|buy|pay)/i.test(input.body))
    issues.push({ level: "warn", message: "Asks a hypothetical (would you use/buy). This is a pitch, not discovery." });

  return issues;
}

/** Back-compat name used by tests. */
export const checkEmail = checkMessage;

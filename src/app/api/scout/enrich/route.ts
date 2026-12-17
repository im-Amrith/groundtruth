import { AgentError, chatJSON } from "@/lib/server/groq";
import { body, handle } from "@/lib/server/handler";
import { FIT_SCORER } from "@/lib/server/prompts";
import { FitOut } from "@/lib/schemas";
import { quoteAppearsIn } from "@/lib/transcript";
import type { Hypothesis, Prospect } from "@/lib/types";

export const maxDuration = 60;

const UA = "Mozilla/5.0 (compatible; Groundtruth/0.1; customer-discovery research)";

/** Only fetch public http(s) sites; block localhost / private ranges (basic SSRF guard). */
function safeUrl(raw?: string): URL | null {
  if (!raw) return null;
  try {
    const u = new URL(raw);
    if (!/^https?:$/.test(u.protocol)) return null;
    const h = u.hostname.toLowerCase();
    if (
      h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || !h.includes(".") ||
      /^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) || h.startsWith("[")
    )
      return null;
    return u;
  } catch {
    return null;
  }
}

const ENTITIES: Record<string, string> = {
  nbsp: " ", amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"',
  hellip: "…", ndash: "–", mdash: "—", euro: "€", laquo: "«", raquo: "»", copy: "©", deg: "°",
  eacute: "é", egrave: "è", ecirc: "ê", euml: "ë", agrave: "à", acirc: "â", auml: "ä", ccedil: "ç",
  icirc: "î", iuml: "ï", ocirc: "ô", ouml: "ö", ugrave: "ù", ucirc: "û", uuml: "ü", oelig: "œ", szlig: "ß",
};

function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, name: string) => ENTITIES[name.toLowerCase()] ?? m)
    .replace(/\s+/g, " ")
    .trim();
}

const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
function findEmails(s: string): string[] {
  return [...new Set((s.match(EMAIL_RE) ?? []).map((e) => e.toLowerCase()))].filter(
    (e) => !/\.(png|jpe?g|gif|svg|webp)$/.test(e) && !/(example|sentry|wixpress|domain\.com|email\.com|yourname)/.test(e),
  );
}

async function get(url: URL, ms: number): Promise<string | null> {
  try {
    const r = await fetch(url, { headers: { "User-Agent": UA }, redirect: "follow", signal: AbortSignal.timeout(ms) });
    if (!r.ok || !(r.headers.get("content-type") ?? "").includes("html")) return null;
    return (await r.text()).slice(0, 400_000);
  } catch {
    return null;
  }
}

/** WhatsApp / phone / Instagram links on the page (common for Indian small businesses). */
function findContacts(html: string) {
  const wa = html.match(/(?:wa\.me\/|api\.whatsapp\.com\/send\/?\?phone=|whatsapp:\/\/send\?phone=)\+?(\d{8,15})/i)?.[1];
  const tel = html.match(/href=["']tel:([+\d\s().-]{7,20})["']/i)?.[1]?.trim();
  const ig = html.match(/https?:\/\/(?:www\.)?instagram\.com\/([A-Za-z0-9_.]{2,30})\/?["'?]/i)?.[1];
  return {
    whatsapp: wa ? `+${wa}` : undefined,
    phone: tel,
    instagram: ig && !["p", "explore", "accounts", "reel"].includes(ig) ? `https://instagram.com/${ig}` : undefined,
  };
}

async function readSite(url: URL): Promise<{ text: string; emails: string[]; source: string; contacts: ReturnType<typeof findContacts> }> {
  let text = "";
  let emails: string[] = [];
  let source = url.toString();
  let contacts: ReturnType<typeof findContacts> = { whatsapp: undefined, phone: undefined, instagram: undefined };
  const html = await get(url, 9000);
  if (html) {
    text = htmlToText(html);
    emails = findEmails(html);
    contacts = findContacts(html);
    const m = html.match(/href=["']([^"']*(contact|kontakt|impressum|mentions|about|a-propos|nous)[^"']*)["']/i);
    const contact = m ? safeUrl(new URL(m[1], url).toString()) : null;
    if (contact && contact.hostname === url.hostname) {
      const c = await get(contact, 7000);
      if (c) {
        text += " " + htmlToText(c);
        emails = [...new Set([...emails, ...findEmails(c)])];
        const more = findContacts(c);
        contacts = { whatsapp: contacts.whatsapp ?? more.whatsapp, phone: contacts.phone ?? more.phone, instagram: contacts.instagram ?? more.instagram };
      }
    }
  }
  if (text.length < 300) {
    // JS-rendered site: fall back to Jina Reader (free, renders pages to text)
    try {
      const r = await fetch(`https://r.jina.ai/${url.toString()}`, { signal: AbortSignal.timeout(15_000) });
      if (r.ok) {
        const t = await r.text();
        text = t.replace(/\s+/g, " ");
        emails = [...new Set([...emails, ...findEmails(t)])];
        source = url.toString();
      }
    } catch {
      /* keep what we have */
    }
  }
  // Prefer addresses on the business's own domain.
  const domain = url.hostname.replace(/^www\./, "");
  emails.sort((a, b) => Number(b.endsWith(domain)) - Number(a.endsWith(domain)));
  return { text, emails, source, contacts };
}

interface In {
  prospect: Prospect;
  icp: string;
  hypotheses: Hypothesis[];
}

export const POST = handle(async (req, key) => {
  const { prospect, icp, hypotheses } = await body<In>(req);
  const url = safeUrl(prospect.website);
  if (!url) throw new AgentError("No usable public website for this business.", 400);

  const site = await readSite(url);
  const excerpt = site.text.slice(0, 5000);
  const user = [
    `ICP: ${icp.slice(0, 800)}`,
    `Hypotheses: ${hypotheses.map((h) => h.text).join(" | ").slice(0, 1200)}`,
    `Business: ${prospect.name} (${prospect.category})`,
    `Website text (${site.source}):\n"""${excerpt || "(could not read the website)"}"""`,
  ].join("\n\n");

  const { data, meta } = await chatJSON({ agent: "Prospect Scout (fit)", tier: "fast", system: FIT_SCORER, user, schema: FitOut, key, maxTokens: 700 });

  return {
    fit: {
      score: excerpt ? data.score : Math.min(data.score, 20),
      reasons: data.reasons,
      evidence: data.evidence.map((e) => ({ quote: e.quote, verified: quoteAppearsIn(e.quote, site.text) })),
      sourceUrl: site.source,
    },
    likelyContactRole: data.likelyContactRole,
    email: prospect.email || site.emails[0],
    emailSource: prospect.email ? prospect.emailSource : site.emails[0] ? "their website" : undefined,
    phone: prospect.phone || site.contacts.phone,
    whatsapp: prospect.whatsapp || site.contacts.whatsapp,
    instagram: prospect.instagram || site.contacts.instagram,
    meta,
  };
});

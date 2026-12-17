// Phone helpers for WhatsApp links (wa.me needs digits with country code, no "+").

/** First number from an OSM-style field ("+91 80 1234 5678; +91 98…"). */
export function firstPhone(raw?: string): string | undefined {
  const first = raw?.split(/[;,/]/)[0]?.trim();
  return first && first.replace(/\D/g, "").length >= 7 ? first : undefined;
}

/** Digits for wa.me, adding the default country code to national numbers. */
export function waNumber(raw: string | undefined, defaultCc: string): string | undefined {
  const p = firstPhone(raw);
  if (!p) return undefined;
  const cc = defaultCc.replace(/\D/g, "");
  if (p.trim().startsWith("+")) return p.replace(/\D/g, "");
  let d = p.replace(/\D/g, "");
  if (d.startsWith("00")) return d.slice(2);
  if (cc && d.startsWith(cc) && d.length > 10) return d;
  if (d.startsWith("0")) d = d.slice(1);
  return cc ? cc + d : d.length > 10 ? d : undefined;
}

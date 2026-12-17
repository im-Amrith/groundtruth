import { firstPhone } from "@/lib/phone";
import type { Prospect } from "@/lib/types";

export const maxDuration = 60;

// Finds real local businesses on OpenStreetMap (free, no key) — the same free
// default discovery source Sellbird uses. No model involved.

// Keep this plain: some Overpass mirrors return 403 for user agents with extra text.
const UA = "Groundtruth/0.1";
const OVERPASS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];
// A business is only useful if we can reach it: website, email, phone or WhatsApp.
const CONTACT_KEYS = ["website", "contact:website", "email", "contact:email", "phone", "contact:phone", "contact:mobile", "mobile", "contact:whatsapp"];
const TAG_RE = /^[a-z_:]{2,30}=[A-Za-z0-9_\-;: ]{1,40}$/;

interface In {
  osmTags: string[];
  location: string;
  limit?: number;
}

interface OsmEl {
  type: string;
  id: number;
  tags?: Record<string, string>;
}

export async function POST(req: Request) {
  try {
    const { osmTags, location, limit = 40 } = (await req.json()) as In;
    const tags = (osmTags || []).map((t) => t.trim()).filter((t) => TAG_RE.test(t)).slice(0, 3);
    if (!tags.length) return Response.json({ error: "Add at least one OpenStreetMap tag like amenity=restaurant." }, { status: 400 });
    if (!location?.trim()) return Response.json({ error: "Add a location, e.g. 'Lyon, France'." }, { status: 400 });

    const geo = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(location.trim())}`,
      { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(10_000) },
    );
    const places = (await geo.json()) as { boundingbox: string[]; display_name: string }[];
    if (!places.length) return Response.json({ error: `Could not find "${location}" on the map.` }, { status: 404 });
    let [s, n, w, e] = places[0].boundingbox.map(Number);
    // Keep the search area city-sized so Overpass answers quickly.
    const cy = (s + n) / 2, cx = (w + e) / 2;
    if (n - s > 0.4) { s = cy - 0.2; n = cy + 0.2; }
    if (e - w > 0.6) { w = cx - 0.3; e = cx + 0.3; }
    const bbox = `${s},${w},${n},${e}`;

    const parts = tags.flatMap((t) => {
      const [k, v] = t.split("=");
      return CONTACT_KEYS.map((c) => `nwr["${k}"="${v}"]["${c}"](${bbox});`);
    });
    const query = `[out:json][timeout:25];(${parts.join("")});out tags ${Math.min(limit * 3, 150)};`;

    // Public Overpass servers are often busy: try mirrors in turn.
    let data: { elements: OsmEl[] } | null = null;
    let lastStatus = "";
    for (const server of OVERPASS) {
      try {
        const ov = await fetch(server, {
          method: "POST",
          headers: { "User-Agent": UA, "Content-Type": "application/x-www-form-urlencoded" },
          body: "data=" + encodeURIComponent(query),
          signal: AbortSignal.timeout(12_000),
        });
        // Broken mirrors can answer 200 with an HTML error page: only accept JSON.
        if (ov.ok && (ov.headers.get("content-type") ?? "").includes("json")) {
          data = await ov.json();
          break;
        }
        lastStatus = ov.ok ? "mirror returned an error page" : `HTTP ${ov.status}`;
      } catch (e) {
        lastStatus = (e as Error).message;
      }
    }
    let source = "Overpass";
    if (!data) {
      // Fallback: Nominatim's own search understands "[key=value]" queries inside a bounding box.
      data = await nominatimSearch(tags, `${w},${n},${e},${s}`);
      source = "Nominatim";
    }
    if (!data.elements.length && source === "Nominatim")
      return Response.json({ error: `OpenStreetMap search is busy (${lastStatus}). Try again in a minute.` }, { status: 502 });

    const seen = new Set<string>();
    const prospects: Prospect[] = [];
    // Most reachable first: website (for research) and a phone/email (to contact).
    const reach = (t: Record<string, string> = {}) =>
      Number(!!(t.website || t["contact:website"])) * 2 + Number(CONTACT_KEYS.slice(2).some((c) => t[c]));
    const elements = [...data.elements].sort((a, b) => reach(b.tags) - reach(a.tags));
    for (const el of elements) {
      const t = el.tags ?? {};
      if (!t.name || seen.has(t.name.toLowerCase())) continue;
      seen.add(t.name.toLowerCase());
      const website = t.website || t["contact:website"];
      const rawEmail = (t.email || t["contact:email"] || "").split(";")[0].trim();
      const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) ? rawEmail : undefined; // OSM tags are hand-typed
      prospects.push({
        id: `osm-${el.type}-${el.id}`,
        name: t.name,
        category: tags.find((tg) => t[tg.split("=")[0]] === tg.split("=")[1]) ?? tags[0],
        address: [t["addr:housenumber"], t["addr:street"], t["addr:city"]].filter(Boolean).join(" ") || undefined,
        website: website && !/^https?:\/\//.test(website) ? `https://${website}` : website,
        email,
        emailSource: email ? "OpenStreetMap" : undefined,
        phone: firstPhone(t.phone || t["contact:phone"] || t.mobile || t["contact:mobile"]),
        whatsapp: firstPhone(t["contact:whatsapp"]),
        instagram: t["contact:instagram"] || undefined,
        osmUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
        status: "new",
      });
      if (prospects.length >= limit) break;
    }
    return Response.json({ prospects, area: places[0].display_name, query: tags, source });
  } catch (e) {
    return Response.json({ error: `Search failed: ${(e as Error).message}` }, { status: 502 });
  }
}

interface NomHit {
  place_id: number;
  osm_type: string;
  osm_id: number;
  name: string;
  category: string;
  type: string;
  extratags?: Record<string, string> | null;
  address?: Record<string, string>;
}

async function nominatimSearch(tags: string[], viewbox: string): Promise<{ elements: OsmEl[] }> {
  const elements: OsmEl[] = [];
  for (const tag of tags) {
    const [k, v] = tag.split("=");
    // Nominatim returns at most 50 per request: page with exclude_place_ids (3 pages max).
    const excluded: number[] = [];
    for (let page = 0; page < 3; page++) {
      try {
        const r = await fetch(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&extratags=1&addressdetails=1&limit=50&bounded=1&viewbox=${viewbox}&q=${encodeURIComponent(`[${tag}]`)}${excluded.length ? `&exclude_place_ids=${excluded.join(",")}` : ""}`,
          { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(12_000) },
        );
        if (!r.ok) break;
        const hits = (await r.json()) as NomHit[];
        excluded.push(...hits.map((h) => h.place_id));
        for (const h of hits) {
          if (h.category !== k || h.type !== v || !h.name) continue;
          const x = h.extratags ?? {};
          if (!CONTACT_KEYS.some((c) => x[c])) continue;
          elements.push({
            type: h.osm_type,
            id: h.osm_id,
            tags: {
              ...x,
              name: h.name,
              [k]: v,
              "addr:housenumber": h.address?.house_number ?? "",
              "addr:street": h.address?.road ?? "",
              "addr:city": h.address?.city ?? h.address?.town ?? "",
            },
          });
        }
        await new Promise((res) => setTimeout(res, 1100)); // Nominatim policy: max 1 request/second
        if (hits.length < 50) break;
      } catch {
        break;
      }
    }
  }
  return { elements };
}

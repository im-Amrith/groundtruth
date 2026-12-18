import type { Icp } from "./types";

/** OpenStreetMap keys that describe businesses or organisations you can contact. */
const CONTACTABLE_KEYS = ["amenity", "shop", "craft", "office", "tourism", "leisure", "healthcare", "club"];
/** Values under those keys that are places, not organisations with someone to talk to. */
const PLACE_VALUES = ["parking", "bench", "bus_station", "toilets", "waste_basket", "shelter", "fountain", "park", "playground", "viewpoint"];

/** Rule-based (no AI): map tags that will find places, not people to interview. */
export function placeTags(tags: string[]): string[] {
  return tags
    .map((t) => t.trim())
    .filter(Boolean)
    .filter((t) => {
      const [k, v = ""] = t.split("=").map((s) => s.trim().toLowerCase());
      return !CONTACTABLE_KEYS.includes(k) || PLACE_VALUES.includes(v);
    });
}

export function isIndividuals(icp?: Icp) {
  return icp?.customerKind === "individual";
}

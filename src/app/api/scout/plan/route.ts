import { chatJSON } from "@/lib/server/groq";
import { body, handle } from "@/lib/server/handler";
import { OSM_PLANNER } from "@/lib/server/prompts";
import { OsmPlanOut } from "@/lib/schemas";

export const maxDuration = 60;

export const POST = handle(async (req, key) => {
  const { description, location } = await body<{ description: string; location?: string }>(req);
  const user = `ICP: ${description.slice(0, 1200)}\nPreferred location: ${location || "not given"}`;
  return chatJSON({ agent: "Prospect Scout (OSM planner)", tier: "fast", system: OSM_PLANNER, user, schema: OsmPlanOut, key, maxTokens: 600 });
});

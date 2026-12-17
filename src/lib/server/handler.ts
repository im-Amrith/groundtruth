import "server-only";
import { AgentError, resolveKey } from "./groq";

// Light per-IP limit when the shared demo key is used (BYO keys are not limited).
// In-memory, so per server instance: good enough to stop one visitor draining the demo quota.
const hits = new Map<string, number[]>();
const LIMIT = Number(process.env.DEMO_RATE_LIMIT_PER_MIN || 12);

function limited(ip: string): boolean {
  const now = Date.now();
  const arr = (hits.get(ip) ?? []).filter((t) => now - t < 60_000);
  arr.push(now);
  hits.set(ip, arr);
  if (hits.size > 5000) hits.clear();
  return arr.length > LIMIT;
}

export function handle(fn: (req: Request, key: string) => Promise<unknown>) {
  return async (req: Request): Promise<Response> => {
    try {
      const { key, byo } = resolveKey(req);
      if (!byo) {
        const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
        if (limited(ip))
          throw new AgentError(
            "Demo rate limit reached (shared key). Wait a minute, or add your own free Groq key in Settings.",
            429,
          );
      }
      return Response.json(await fn(req, key));
    } catch (e) {
      const err = e instanceof AgentError ? e : new AgentError((e as Error).message || "Unexpected error");
      if (!(e instanceof AgentError)) console.error(e);
      return Response.json({ error: err.message, raw: err.raw }, { status: err.status });
    }
  };
}

export async function body<T>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new AgentError("Invalid JSON body", 400);
  }
}

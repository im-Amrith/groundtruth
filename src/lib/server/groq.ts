import "server-only";
import type { z } from "zod";
import type { AgentMeta } from "@/lib/types";

/**
 * Thin Groq client (OpenAI-compatible REST, no SDK).
 *
 * Reliability features:
 *  - model fallback chain (each Groq model has its own free-tier quota)
 *  - waits and retries on short 429s, skips to the next model on long ones
 *  - JSON mode + zod validation, one repair retry on invalid output
 */

const BASE = "https://api.groq.com/openai/v1";

function list(env: string | undefined, fallback: string): string[] {
  return (env || fallback)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export const MODELS = {
  smart: () =>
    list(
      process.env.GROQ_MODELS,
      "openai/gpt-oss-120b,qwen/qwen3.8-27b,openai/gpt-oss-20b",
    ),
  fast: () =>
    list(
      process.env.GROQ_FAST_MODELS,
      "openai/gpt-oss-20b,qwen/qwen3.8-27b,openai/gpt-oss-120b",
    ),
  stt: () => list(process.env.GROQ_STT_MODELS, "whisper-large-v3-turbo,whisper-large-v3"),
};

export class AgentError extends Error {
  constructor(
    message: string,
    public status = 500,
    public raw?: string,
  ) {
    super(message);
  }
}

export function resolveKey(req: Request): { key: string; byo: boolean } {
  const byo = req.headers.get("x-groq-key")?.trim();
  if (byo) return { key: byo, byo: true };
  const key = process.env.GROQ_API_KEY?.trim();
  if (!key)
    throw new AgentError(
      "No Groq API key configured. Add your free key in Settings (console.groq.com/keys).",
      400,
    );
  return { key, byo: false };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function retryAfterMs(res: Response): number {
  const h = res.headers.get("retry-after");
  if (h && !Number.isNaN(Number(h))) return Number(h) * 1000;
  return 4000;
}

function extractJson(text: string): unknown {
  const cleaned = text.replace(/<think>[\s\S]*?<\/think>/gi, "").replace(/```(?:json)?/gi, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const a = cleaned.indexOf("{");
    const b = cleaned.lastIndexOf("}");
    if (a >= 0 && b > a) return JSON.parse(cleaned.slice(a, b + 1));
    throw new Error("No JSON object in model output");
  }
}

interface ChatOpts<T> {
  agent: string;
  tier: "smart" | "fast";
  system: string;
  user: string;
  schema: z.ZodType<T>;
  key: string;
  maxTokens?: number;
  temperature?: number;
}

export async function chatJSON<T>(opts: ChatOpts<T>): Promise<{ data: T; meta: AgentMeta }> {
  const started = Date.now();
  const models = MODELS[opts.tier]();
  let attempts = 0;
  let lastErr = "";
  let lastRaw: string | undefined;

  for (const model of models) {
    let useReasoningParam = model.startsWith("openai/gpt-oss");
    let repairNote = "";
    let waitedOn429 = false;

    for (let tryNo = 0; tryNo < 3; tryNo++) {
      attempts++;
      const body: Record<string, unknown> = {
        model,
        temperature: opts.temperature ?? 0.2,
        max_completion_tokens: opts.maxTokens ?? 2500,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: opts.system },
          { role: "user", content: opts.user + repairNote },
        ],
      };
      if (useReasoningParam) body.reasoning_effort = "low";

      let res: Response;
      try {
        res = await fetch(`${BASE}/chat/completions`, {
          method: "POST",
          headers: { Authorization: `Bearer ${opts.key}`, "Content-Type": "application/json" },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(55_000),
        });
      } catch (e) {
        lastErr = `${model}: network error (${(e as Error).message})`;
        break; // next model
      }

      if (res.status === 401) throw new AgentError("Groq rejected the API key (401). Check it in Settings.", 401);

      if (res.status === 429) {
        const wait = retryAfterMs(res);
        lastErr = `${model}: rate limited`;
        if (!waitedOn429 && wait <= 15_000) {
          waitedOn429 = true;
          await sleep(wait + 250);
          continue; // same model again
        }
        break; // long wait (daily quota): try next model
      }

      if (!res.ok) {
        const text = await res.text();
        lastErr = `${model}: HTTP ${res.status} ${text.slice(0, 200)}`;
        if (res.status === 400 && useReasoningParam && /reasoning/i.test(text)) {
          useReasoningParam = false; // older API: drop the param and retry
          continue;
        }
        if (res.status === 400 && /json/i.test(text) && /fail|generate/i.test(text) && tryNo === 0) {
          // json_validate_failed: model broke JSON, retry once
          repairNote = "\n\nReturn ONLY one valid JSON object.";
          continue;
        }
        break; // 404 decommissioned, 413 too large, 5xx: next model
      }

      const json = await res.json();
      const content: string = json.choices?.[0]?.message?.content ?? "";
      if (json.choices?.[0]?.finish_reason === "length") {
        // Ran out of tokens mid-answer (reasoning models spend some on thinking): retry with more room.
        lastErr = `${model}: output cut off`;
        body.max_completion_tokens = Math.min(Number(body.max_completion_tokens) * 2, 6000);
        opts = { ...opts, maxTokens: Number(body.max_completion_tokens) };
        continue;
      }
      lastRaw = content;
      if (process.env.GROQ_DEBUG) console.log(`[groq] ${opts.agent} ${model}:`, content.slice(0, 3000));
      try {
        const parsed = opts.schema.safeParse(extractJson(content));
        if (!parsed.success) throw new Error(parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
        return {
          data: parsed.data,
          meta: {
            agent: opts.agent,
            model,
            promptTokens: json.usage?.prompt_tokens ?? 0,
            completionTokens: json.usage?.completion_tokens ?? 0,
            ms: Date.now() - started,
            attempts,
          },
        };
      } catch (e) {
        lastErr = `${model}: invalid output (${(e as Error).message})`;
        repairNote = `\n\nYour previous answer was invalid (${(e as Error).message}). Return ONLY one valid JSON object that follows the schema exactly.`;
      }
    }
  }

  throw new AgentError(
    `All models failed for ${opts.agent}. Last error: ${lastErr}. If this is a rate limit, wait a minute and retry.`,
    502,
    lastRaw,
  );
}

export async function transcribeChunk(
  audio: Blob,
  key: string,
  opts: { language?: string; translate?: boolean; prompt?: string } = {},
): Promise<{ segments: { start: number; end: number; text: string }[]; model: string; ms: number; attempts: number }> {
  const started = Date.now();
  let attempts = 0;
  let lastErr = "";
  // Translation to English is only offered by whisper-large-v3 (not turbo).
  const models = opts.translate ? ["whisper-large-v3"] : MODELS.stt();
  for (const model of models) {
    for (let tryNo = 0; tryNo < 2; tryNo++) {
      attempts++;
      const form = new FormData();
      form.append("file", audio, "chunk.wav");
      form.append("model", model);
      form.append("response_format", "verbose_json");
      form.append("temperature", "0");
      if (opts.language && !opts.translate) form.append("language", opts.language);
      // A short context text helps Whisper spell domain words (e.g. "khata", "udhaar", product names).
      if (opts.prompt) form.append("prompt", opts.prompt);
      const res = await fetch(`${BASE}/audio/${opts.translate ? "translations" : "transcriptions"}`, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}` },
        body: form,
        signal: AbortSignal.timeout(55_000),
      });
      if (res.status === 401) throw new AgentError("Groq rejected the API key (401).", 401);
      if (res.status === 429) {
        const wait = retryAfterMs(res);
        lastErr = `${model}: rate limited (audio quota)`;
        if (tryNo === 0 && wait <= 15_000) {
          await sleep(wait + 250);
          continue;
        }
        break;
      }
      if (!res.ok) {
        lastErr = `${model}: HTTP ${res.status} ${(await res.text()).slice(0, 200)}`;
        break;
      }
      const json = await res.json();
      const segments = (json.segments ?? []).map((s: { start: number; end: number; text: string }) => ({
        start: s.start,
        end: s.end,
        text: String(s.text).trim(),
      }));
      if (!segments.length && json.text) segments.push({ start: 0, end: 0, text: String(json.text).trim() });
      return { segments, model, ms: Date.now() - started, attempts };
    }
  }
  throw new AgentError(`Transcription failed. ${lastErr}`, 502);
}

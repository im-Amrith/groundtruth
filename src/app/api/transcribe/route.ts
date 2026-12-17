import { AgentError, transcribeChunk } from "@/lib/server/groq";
import { handle } from "@/lib/server/handler";

export const maxDuration = 60;

// Receives one ~2-minute 16 kHz mono WAV chunk (the browser splits long audio
// to stay under serverless body limits) and returns timestamped segments.
export const POST = handle(async (req, key) => {
  const form = await req.formData();
  const file = form.get("file");
  const offset = Number(form.get("offset") || 0);
  if (!(file instanceof Blob)) throw new AgentError("No audio file.", 400);
  if (file.size > 4_400_000) throw new AgentError("Chunk too large.", 413);

  const language = String(form.get("language") || "").trim();
  const translate = form.get("translate") === "1";
  if (language && !/^[a-z]{2,3}$/.test(language)) throw new AgentError("Invalid language code.", 400);
  const prompt = String(form.get("prompt") || "").slice(0, 400) || undefined;
  const { segments, model, ms, attempts } = await transcribeChunk(file, key, { language: language || undefined, translate, prompt });
  return {
    segments: segments.map((s) => ({ ...s, start: s.start + offset, end: s.end + offset })),
    meta: { agent: translate ? "Transcriber (translate to English)" : "Transcriber", model, promptTokens: 0, completionTokens: 0, ms, attempts },
  };
});

// Ignore old paid model settings, including those on existing deployments.
export function freeModel(id?: string) {
  const name = id?.trim() ?? "";
  return /^[a-z0-9._-]+\/[a-z0-9._-]+:free$/i.test(name)
    ? name
    : "openrouter/free";
}
export const model = freeModel(process.env.OPENROUTER_MODEL);
export function available() {
  return !!(
    process.env.OPENROUTER_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim()
  );
}
export class ProviderError extends Error {
  constructor(readonly status: number) {
    super("AI service unavailable");
  }
}
type Result = {
  choices?: {
    message?: { content?: string; refusal?: string };
    finish_reason?: string;
  }[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
  candidates?: {
    finishReason?: string;
    content?: { parts?: { text?: string; thought?: boolean }[] };
  }[];
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
};
export async function generate(
  payload: unknown,
  instructions: string,
  signal: AbortSignal,
  maxOutputTokens: number,
  json = false,
  validate?: (text: string) => void,
  primaryMs = 5500,
) {
  const primary = process.env.OPENROUTER_API_KEY?.trim();
  const backup = process.env.GEMINI_API_KEY?.trim();
  const fallbackModel =
    process.env.GEMINI_MODEL?.trim() || "gemini-3.1-flash-lite";
  const wire = JSON.stringify(payload);
  for (const first of [true, false]) {
    const key = first ? primary : backup;
    if (!key) continue;
    signal.throwIfAborted();
    try {
      const res = await fetch(
        first
          ? "https://openrouter.ai/api/v1/chat/completions"
          : "https://generativelanguage.googleapis.com/v1beta/models/" +
              encodeURIComponent(fallbackModel) +
              ":generateContent",
        {
          method: "POST",
          cache: "no-store",
          redirect: "error",
          signal:
            first && backup
              ? AbortSignal.any([signal, AbortSignal.timeout(primaryMs)])
              : signal,
          headers: first
            ? {
                "Content-Type": "application/json",
                Authorization: "Bearer " + key,
              }
            : { "Content-Type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify(
            first
              ? {
                  model,
                  messages: [
                    { role: "system", content: instructions },
                    { role: "user", content: wire },
                  ],
                  max_tokens: maxOutputTokens,
                  temperature: 0.25,
                  provider: { data_collection: "deny", sort: "latency" },
                  ...(json ? { response_format: { type: "json_object" } } : {}),
                }
              : {
                  systemInstruction: { parts: [{ text: instructions }] },
                  contents: [{ role: "user", parts: [{ text: wire }] }],
                  generationConfig: {
                    maxOutputTokens,
                    responseMimeType: json ? "application/json" : "text/plain",
                    temperature: 0.25,
                  },
                },
          ),
        },
      );
      if (!res.ok) throw new ProviderError(res.status === 429 ? 429 : 502);
      const data = (await res.json()) as Result;
      const choice = data.choices?.[0],
        candidate = data.candidates?.[0];
      if (
        first &&
        (choice?.finish_reason === "content_filter" || choice?.message?.refusal)
      )
        throw new ProviderError(422);
      const text = first
        ? choice?.message?.content
        : candidate?.content?.parts
            ?.filter((p) => !p.thought)
            .map((p) => p.text)
            .join("");
      if (
        typeof text !== "string" ||
        !text.trim() ||
        (first
          ? choice?.finish_reason && choice.finish_reason !== "stop"
          : candidate?.finishReason && candidate.finishReason !== "STOP")
      )
        throw new ProviderError(502);
      if (json) JSON.parse(text);
      validate?.(text);
      return {
        text,
        input: first
          ? data.usage?.prompt_tokens
          : data.usageMetadata?.promptTokenCount,
        output: first
          ? data.usage?.completion_tokens
          : data.usageMetadata?.candidatesTokenCount,
      };
    } catch (err) {
      signal.throwIfAborted();
      if (err instanceof ProviderError && err.status === 422) throw err;
      if (!first || !backup)
        throw err instanceof ProviderError ? err : new ProviderError(502);
    }
  }
  throw new ProviderError(503);
}

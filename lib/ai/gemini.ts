import { aiKey } from "../env";
export const model =
  process.env.GEMINI_MODEL?.trim() || "gemini-3.1-flash-lite";
export async function generate(
  payload: unknown,
  instructions: string,
  signal: AbortSignal,
  maxOutputTokens: number,
  json = false,
) {
  const key = aiKey();
  if (!key.success || !/^gemini-[a-z0-9.-]+$/i.test(model))
    throw Error("AI unavailable");
  const response = await fetch(
    "https://generativelanguage.googleapis.com/v1beta/models/" +
      model +
      ":generateContent",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": key.data,
      },
      signal,
      cache: "no-store",
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: instructions }] },
        contents: [
          { role: "user", parts: [{ text: JSON.stringify(payload) }] },
        ],
        generationConfig: {
          maxOutputTokens,
          responseMimeType: json ? "application/json" : "text/plain",
        },
      }),
    },
  );
  if (!response.ok) throw Error("Provider unavailable");
  const data = await response.json(),
    candidate = data.candidates?.[0];
  const text = candidate?.content?.parts?.find(
    (p: { thought?: boolean; text?: string }) => !p.thought && p.text,
  )?.text;
  if (candidate?.finishReason !== "STOP" || typeof text !== "string")
    throw Error("Incomplete response");
  return {
    text,
    input: data.usageMetadata?.promptTokenCount,
    output: data.usageMetadata?.candidatesTokenCount,
  };
}

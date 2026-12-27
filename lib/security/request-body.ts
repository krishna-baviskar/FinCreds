import { config } from "../config";
export async function body(req: Request) {
  const reader = req.body?.getReader();
  if (!reader) return null;
  let size = 0,
    raw = "";
  const decoder = new TextDecoder();
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    size += part.value.byteLength;
    if (size > config.maxBytes) {
      void reader.cancel();
      throw new RangeError();
    }
    raw += decoder.decode(part.value, { stream: true });
  }
  return JSON.parse(raw + decoder.decode());
}

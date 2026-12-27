import "server-only";
import OpenAI from "openai";
import { aiKey } from "../../env";
import { instructions, type AIProvider } from "./provider";
export function configured(): AIProvider[] {
  const key = aiKey(),
    model = process.env.FINCREDS_COACH_MODEL?.trim();
  if (
    !key.success ||
    !model ||
    !/^[-a-zA-Z0-9.]{1,100}$/.test(model) ||
    process.env.FINCREDS_COACH_PROVIDER !== "openai"
  )
    return [];
  return [
    {
      id: "openai",
      model,
      available: true,
      capabilities: {
        text: true,
        structured: true,
        stream: true,
        tools: false,
      },
      async generate(payload, signal, max) {
        const client = new OpenAI({
          apiKey: key.data,
          baseURL: "https://api.openai.com/v1",
          timeout: 5000,
          maxRetries: 0,
        });
        const stream = await client.chat.completions.create(
          {
            model,
            max_completion_tokens: max,
            messages: [
              { role: "system", content: instructions },
              { role: "user", content: JSON.stringify(payload) },
            ],
            response_format: { type: "json_object" },
            stream: true,
            stream_options: { include_usage: true },
          },
          { signal },
        );
        let text = "",
          input,
          output;
        for await (const chunk of stream) {
          text += chunk.choices[0]?.delta.content ?? "";
          if (text.length > 500) throw Error("Output limit");
          if (chunk.usage) {
            input = chunk.usage.prompt_tokens;
            output = chunk.usage.completion_tokens;
          }
        }
        return { text, input, output };
      },
    },
  ];
}

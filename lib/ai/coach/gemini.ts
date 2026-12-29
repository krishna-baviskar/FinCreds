import "server-only";
import { generate, model } from "../gemini";
import { aiKey } from "../../env";
import { instructions, type AIProvider } from "./provider";
export function configured(): AIProvider[] {
  if (!aiKey().success) return [];
  return [
    {
      id: "gemini",
      model,
      available: true,
      capabilities: {
        text: true,
        structured: true,
        stream: false,
        tools: false,
      },
      async generate(payload, signal, max) {
        return generate(payload, instructions, signal, max, true);
      },
    },
  ];
}

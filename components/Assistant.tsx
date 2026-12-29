import { useState } from "react";
import type { Simulation } from "@/lib/validation/simulation";
import { Button } from "./ui/button";
import { explanation } from "@/lib/validation/education";
export function Assistant({
  path,
  data,
  id,
  demo,
  cached,
  onSaved,
}: {
  path: string;
  data: Simulation;
  id?: string;
  demo: boolean;
  cached?: string;
  onSaved: (value: string) => void;
}) {
  const [result, set] = useState(explanation.safeParse(cached).data || "");
  const [busy, wait] = useState(false);
  async function run() {
    wait(true);
    try {
      const response = await fetch("/api/" + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          simulation: data,
          simulationId: id,
        }),
      });
      if (!response.ok) throw Error();
      const answer = (await response.json()).data;
      explanation.parse(answer.text);
      if (answer.saved) onSaved(answer.text);
      set(
        answer.text +
          (answer.saved === false ? " (Could not save this response.)" : ""),
      );
    } catch {
      set("AI unavailable. Check your session or try again later.");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="space-y-4 rounded-xl bg-white p-5">
      <p>
        {id && path !== "chat"
          ? "Responses are saved with this simulation. "
          : ""}
        {demo
          ? "AI is disabled in the demo."
          : "Sends only categories, frequency and qualitative direction to Google Gemini. Use synthetic examples only. AI responses may contain mistakes."}
      </p>
      <Button disabled={demo || busy} onClick={run}>
        {busy ? "Working…" : "Explain with AI"}
      </Button>
      <p className="whitespace-pre-wrap break-words" role="status">
        {result}
      </p>
    </section>
  );
}

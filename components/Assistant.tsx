import { useState } from "react";
import type { Simulation } from "@/lib/validation/simulation";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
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
  const [question, ask] = useState("");
  const [result, set] = useState(cached || "");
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
          question: path === "chat" ? question : undefined,
        }),
      });
      if (!response.ok) throw Error();
      const answer = (await response.json()).data;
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
          : "Sends hypothetical scenario details to OpenAI. Use synthetic examples only. AI responses may contain mistakes."}
      </p>
      {path === "chat" && (
        <Textarea
          placeholder="Ask a credit education question"
          maxLength={800}
          value={question}
          onChange={(e) => ask(e.target.value)}
        />
      )}
      <Button
        disabled={demo || busy || (path === "chat" && !question.trim())}
        onClick={run}
      >
        {busy ? "Working…" : "Ask FinCreds AI"}
      </Button>
      <p className="whitespace-pre-wrap break-words" role="status">
        {result}
      </p>
    </section>
  );
}

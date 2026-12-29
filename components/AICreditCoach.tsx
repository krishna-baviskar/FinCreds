import { useState, useEffect, useRef } from "react";
import { motion } from "motion/react";
import { Button } from "./ui/button";
import { question, explanation, type Turn } from "@/lib/validation/education";
import type { Simulation } from "@/lib/validation/simulation";
import { simulate } from "@/lib/engines/simulation";
export function AICreditCoach({
  data,
  demo,
}: {
  data: Simulation;
  demo: boolean;
}) {
  const [open, toggle] = useState(false),
    [turns, set] = useState<Turn[]>([]),
    [input, ask] = useState(""),
    [pending, wait] = useState(false),
    [error, fail] = useState("");
  const log = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [open, turns, pending, error]);
  useEffect(() => {
    const el = document.getElementById("score-coach");
    function draft(e: Event) {
      const text = (e as CustomEvent).detail?.message;
      if (typeof text === "string") {
        ask(text);
        toggle(true);
      }
    }
    el?.addEventListener("coach-topic", draft);
    return () => el?.removeEventListener("coach-topic", draft);
  }, []);
  async function send() {
    const q = question.safeParse(input);
    if (!q.success) {
      fail(
        "Ask a general question without numbers, amounts or personal details.",
      );
      return;
    }
    if (demo) {
      fail(
        "Live AI is unavailable in this demo. Explore Analysis for a local explanation.",
      );
      return;
    }
    wait(true);
    fail("");
    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          simulation: data,
          question: q.data,
          history: turns
            .slice(-4)
            .map((t) => ({ ...t, answer: t.answer.slice(0, 900) })),
        }),
      });
      if (!response.ok) throw Error();
      const answer = explanation.parse((await response.json()).data.text);
      set([...turns, { question: q.data, answer }]);
      ask("");
    } catch {
      fail(
        "Coach unavailable. Your question is still here. Retry or use the Analysis tab.",
      );
    } finally {
      wait(false);
    }
  }
  return (
    <div id="score-coach" className="fixed bottom-3 right-3 z-40">
      {!open ? (
        <Button
          className="bg-teal-900 rounded-full shadow-lg"
          onClick={() => toggle(true)}
        >
          Credit coach
        </Button>
      ) : (
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          aria-label="Credit coach"
          className="flex flex-col w-[min(25rem,calc(100vw-1.5rem))] max-h-[88dvh] overflow-auto rounded-2xl border bg-white shadow-2xl"
        >
          <header className="flex justify-between bg-teal-900 text-white p-4">
            <b>FinCreds · Credit coach</b>
            <button onClick={() => toggle(false)}>Close</button>
          </header>
          <div className="p-4 text-sm">
            <a
              className="block underline"
              href={demo ? "#practice-coach" : "#report-coach"}
              onClick={() => toggle(false)}
            >
              Financial coach · open a confirmed report for account questions
            </a>
            Example · {data.scenarios.length} actions ·{" "}
            {simulate(data)[23].score} final points. Use general questions only.
            Google Gemini receives your question, recent context and abstract scenario
            categories.
          </div>
          <div
            ref={log}
            role="log"
            className="min-h-24 max-h-72 overflow-y-auto px-4 space-y-3 break-words"
          >
            {!turns.length &&
              [
                "Why does the timeline change?",
                "How does utilisation work?",
                "What should I review first?",
              ].map((q) => (
                <button
                  className="block text-left rounded-lg border p-2 text-teal-900"
                  key={q}
                  onClick={() => ask(q)}
                >
                  {q}
                </button>
              ))}
            {turns.map((t, i) => (
              <div key={i}>
                <p className="ml-6 rounded-xl bg-teal-100 p-3">{t.question}</p>
                <p className="whitespace-pre-wrap py-3">
                  {t.answer
                    .split("**")
                    .map((part, j) =>
                      j % 2 ? <strong key={j}>{part}</strong> : part,
                    )}
                </p>
              </div>
            ))}
            {pending && <p>Explaining your example…</p>}
            {error && <p role="alert">{error}</p>}
          </div>
          <form
            className="flex gap-2 p-3"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <input
              aria-label="Coach question"
              placeholder="Ask a question"
              className="border rounded min-w-0 flex-1 p-2"
              disabled={pending}
              maxLength={500}
              value={input}
              onChange={(e) => {
                ask(e.target.value);
                fail("");
              }}
            />
            <Button disabled={pending || !input.trim()}>
              {error ? "Retry" : "Send"}
            </Button>
          </form>
        </motion.section>
      )}
    </div>
  );
}

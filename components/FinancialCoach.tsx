"use client";
import { useEffect, useRef, useState } from "react";
import type { Context } from "@/lib/ai/coach/context";
import { practice, language } from "@/lib/ai/coach/context";
import { coach } from "@/lib/ai/coach/orchestrator";
import { decide, type Prepared, type Proposal } from "@/lib/ai/coach/approval";
import {
  append,
  empty,
  thread,
  title,
  type Thread,
} from "@/lib/ai/coach/memory";
import { rupeesToPaise } from "@/lib/domain/money";
import type { CreditReport } from "@/lib/domain/credit";
import type { Book } from "@/lib/engines/planning/state-machine";
import type { State } from "@/lib/guardian/state";
import { FinancialCards } from "./FinancialCards";
type Sources = {
  companion?: boolean;
  report?: CreditReport;
  plan?: Book;
  ledger?: State;
  local?: Context;
  onChange?: (c: Context) => void;
};
const suggestions = [
  "Why does my profile need attention?",
  "Compare repayment strategies",
  "Simulate repayment ₹10,000",
  "Explain utilization",
  "Show my improvement plan",
  "Show upcoming payments",
  "Review cash flow shortfall",
  "Explain report inconsistencies",
  "Prepare a dispute letter",
  "Generate revised plan ₹5,000",
  "Review progress",
];
type Header = Pick<Thread, "id" | "title" | "revision">;
export function FinancialCoach(props: Sources) {
  const [visible, show] = useState(!!props.companion),
    [topic, setTopic] = useState<import("./CoachLink").Topic>();
  useEffect(() => {
    const el = document.getElementById(
      props.companion
        ? "companion-coach"
        : props.report
          ? "report-coach"
          : "practice-coach",
    );
    function listen(e: Event) {
      const v = (e as CustomEvent).detail;
      if (typeof v?.message !== "string") return;
      setTopic(v);
      show(true);
    }
    el?.addEventListener("coach-topic", listen);
    return () => el?.removeEventListener("coach-topic", listen);
  }, [props.report, props.companion]);
  return (
    <section
      id={
        props.companion
          ? "companion-coach"
          : props.report
            ? "report-coach"
            : "practice-coach"
      }
      className="mx-auto my-5 w-full max-w-5xl min-w-0 rounded-2xl border border-teal-800 bg-white p-4 text-left text-sm leading-relaxed text-slate-900 [overflow-wrap:anywhere] [&_button]:min-h-11 [&_button]:rounded-lg [&_button]:border [&_button]:px-3 [&_button]:py-2 [&_button:disabled]:opacity-50 [&_input]:min-h-10 [&_input]:max-w-full [&_input]:rounded-md [&_input]:border [&_input]:p-2 [&_select]:min-h-11 [&_select]:max-w-full [&_select]:border [&_summary]:cursor-pointer [&_summary]:py-2 [&_summary]:font-semibold"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xl font-semibold">FinCreds · Financial coach</h3>
          <p>
            {props.report
              ? "Ask about this report"
              : "Practice with synthetic records"}{" "}
            · calculations stay in FinCreds
          </p>
        </div>
        <button
          className="bg-teal-900 text-white"
          onClick={() => show(!visible)}
        >
          {visible
            ? "Close financial coach"
            : props.report
              ? "Ask about this report"
              : "Explore financial coach"}
        </button>
      </div>
      {visible && <Workspace {...props} topic={topic} />}
    </section>
  );
}
function Workspace({
  report,
  local,
  plan,
  ledger,
  onChange,
  topic,
}: Sources & { topic?: import("./CoachLink").Topic }) {
  const [sample, update] = useState(
      () => local ?? (!report ? practice() : undefined),
    ),
    demo = !!sample;
  const c = local
    ? { ...local, pending: sample?.pending, version: local.version }
    : sample;
  const r = c?.d.report ?? report!,
    active = c?.plan ?? plan,
    l = c?.ledger ?? ledger;
  const [t, set] = useState(() => empty()),
    [history, save] = useState<Record<string, Thread>>({}),
    [headers, list] = useState<Header[]>([]),
    [question, ask] = useState(""),
    [search, find] = useState(""),
    [busy, wait] = useState(false),
    [status, say] = useState(""),
    [assist, consent] = useState(false),
    [provider, availability] = useState("Not checked"),
    [account, pick] = useState(""),
    [obligation, choose] = useState(""),
    [dispute, select] = useState(""),
    [goal, target] = useState(""),
    [last, remember] = useState(""),
    [all, expand] = useState(false);
  const deadlines = useRef(new Map<string, number>());
  const controller = useRef<AbortController | null>(null),
    pending = useRef(new Map<string, Prepared>()),
    form = useRef<HTMLFormElement>(null);
  const [previousTopic, changeTopic] = useState<typeof topic>();
  if (topic && previousTopic !== topic) {
    changeTopic(topic);
    ask(topic.message);
    select(topic.dispute ?? "");
    target(topic.goal ?? "");
  }
  useEffect(() => {
    if (topic) form.current?.querySelector("textarea")?.focus();
  }, [topic]);
  function keep(x: Thread) {
    set(x);
    save((old) => ({ ...old, [x.id]: x }));
    list((old) => [x, ...old.filter((y) => y.id !== x.id)]);
  }
  async function api(payload: Record<string, unknown>, signal?: AbortSignal) {
    const response = await fetch("/api/ai/coach", {
      method: "POST",
      cache: "no-store",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...payload, report: r.id }),
      signal,
    });
    const data = await response.json();
    if (!response.ok) throw Error(data.error.message);
    return data.data;
  }
  async function run(fn: (s: AbortSignal) => Promise<void>) {
    if (controller.current) return;
    const ac = new AbortController();
    controller.current = ac;
    wait(true);
    say("Checking request…");
    try {
      await fn(ac.signal);
    } catch (e) {
      say(
        ac.signal.aborted
          ? "Stopped. Refresh saved history before retrying."
          : e instanceof Error && e.message.length < 105
            ? e.message
            : "Check the selected records or retry.",
      );
    } finally {
      wait(false);
      controller.current = null;
    }
  }
  function send(text: string) {
    if (!text.trim()) return;
    remember(text);
    run(async (signal) => {
      const f = new FormData(form.current!),
        v = (k: string) => String(f.get(k) ?? "");
      if (v("principal") && (!v("rate") || !v("term")))
        throw Error("Supply loan term and nominal rate.");
      const input = {
        conversation: t.id,
        question: text,
        language: t.language,
        assist: !demo && assist,
        arguments: {
          account: account || undefined,
          obligation: obligation || undefined,
          dispute: dispute || undefined,
          goal: goal || undefined,
          amount: v("amount") ? rupeesToPaise(v("amount")) : undefined,
          loan: v("principal")
            ? {
                principalPaise: rupeesToPaise(v("principal")),
                months: Number(v("term")),
                nominalAnnualPercent: Number(v("rate")),
              }
            : undefined,
        },
      };
      if (c) {
        const a = await coach(c, input, {
          signal,
          last: t.turns.at(-1)?.question,
          trace: (e) =>
            say(
              e.tool
                ? "Checking " + e.tool.replaceAll("_", " ") + "…"
                : "Reviewing sources…",
            ),
        });
        if (a.prepared) {
          pending.current.set(a.prepared.view.id, a.prepared);
          deadlines.current.set(a.prepared.view.id, Date.now() + 300000);
        }
        keep(append(t, a.question, a.result));
      } else {
        say("Waiting for verified results…");
        const x = await api(
          { action: "ask", id: t.id, revision: t.revision, input },
          signal,
        );
        keep(thread.parse(x.thread));
      }
      ask("");
      say("Response checked");
    });
  }
  function confirm(p: Proposal, approve: boolean) {
    run(async (signal) => {
      if (c) {
        const stored = pending.current.get(p.id);
        if (!stored || Date.now() > (deadlines.current.get(p.id) ?? 0))
          throw Error("Ask again for a fresh proposal.");
        const next = decide(
          { ...c, now: local ? new Date().toISOString() : c.now },
          stored,
          t.id,
          p.id,
          approve,
        );
        update(next);
        onChange?.(next);
        const copy = structuredClone(t);
        copy.revision++;
        for (const x of copy.turns)
          if (x.result.proposal?.id === p.id) x.result.proposal = stored.view;
        keep(copy);
        say(
          approve
            ? "Practice change recorded · " + p.operation
            : "Proposal rejected",
        );
      } else {
        const x = await api(
          {
            action: "decide",
            id: t.id,
            revision: t.revision,
            proposal: p.id,
            approve,
          },
          signal,
        );
        keep(thread.parse(x.thread));
        say(
          x.receipt.status +
            " · " +
            (x.receipt.result ?? "No write") +
            " · reload the related workspace.",
        );
      }
    });
  }
  const current = { id: t.id, revision: t.revision };
  function refresh(offset = 0) {
    run(async (signal) => {
      const x = await api(
        { action: "list", search: search || undefined, offset },
        signal,
      );
      list(offset ? [...headers, ...x.items] : x.items);
      availability(x.provider ?? "External provider disabled");
      say(x.persistence ? "History refreshed" : "Storage disabled");
    });
  }
  return (
    <div className="mt-4 space-y-3">
      <p>
        {r.bureau} · {r.reportDate ?? "date missing"} · {r.coverage} ·{" "}
        {active ? "Plan v" + active.plan.version : "Plan checked on request"}{" "}
        {c?.pending && " · Draft v" + c.pending.plan.version}{" "}
        {demo
          ? " · Local practice. Closing clears history."
          : " · Selected snapshot. Check for newer reports."}
      </p>
      <div role="status" aria-live="polite">
        {status}
      </div>
      {busy && (
        <button onClick={() => controller.current?.abort()}>
          Stop generation
        </button>
      )}
      <fieldset
        disabled={busy}
        className="grid min-w-0 gap-4 lg:grid-cols-[12rem_minmax(0,1fr)]"
      >
        <aside className="min-w-0 space-y-2">
          <button
            onClick={() => {
              set(empty());
              pick("");
              choose("");
              select("");
              target("");
              form.current?.reset();
              ask("");
              say("");
              remember("");
              expand(false);
            }}
          >
            New conversation
          </button>
          <label className="block">
            Search titles
            <input
              className="w-full"
              value={search}
              onChange={(e) => find(e.target.value)}
            />
          </label>
          {!demo && <button onClick={() => refresh()}>Load saved chats</button>}
          {headers
            .filter((x) => x.title.toLowerCase().includes(search.toLowerCase()))
            .slice(0, 2000)
            .map((h) => (
              <button
                className="block w-full text-left aria-pressed:bg-teal-100"
                aria-pressed={t.id === h.id}
                key={h.id}
                onClick={() =>
                  run(async (signal) => {
                    set(
                      demo
                        ? history[h.id]
                        : thread.parse(
                            (await api({ action: "get", id: h.id }, signal))
                              .thread,
                          ),
                    );
                    say(
                      "Historical responses · new questions use current sources.",
                    );
                    remember("");
                    ask("");
                  })
                }
              >
                {h.title}
              </button>
            ))}
          {!demo && headers.length > 0 && headers.length % 15 === 0 && (
            <button onClick={() => refresh(headers.length)}>Load older</button>
          )}
          {t.revision > 0 && (
            <details>
              <summary>Manage chat</summary>
              <form
                key={t.id}
                onSubmit={(e) => {
                  e.preventDefault();
                  const value = new FormData(e.currentTarget).get("label");
                  run(async (signal) => {
                    const label = title.parse(value);
                    keep(
                      demo
                        ? { ...t, title: label, revision: t.revision + 1 }
                        : thread.parse(
                            (
                              await api(
                                { action: "rename", ...current, title: label },
                                signal,
                              )
                            ).thread,
                          ),
                    );
                    say("Renamed");
                  });
                }}
              >
                <label>
                  Conversation title
                  <input name="label" defaultValue={t.title} maxLength={80} />
                </label>
                <button>Rename</button>
              </form>
              <details>
                <summary>Delete conversation</summary>
                <button
                  onClick={() =>
                    run(async (signal) => {
                      if (!demo)
                        await api({ action: "delete", ...current }, signal);
                      const copy = { ...history };
                      delete copy[t.id];
                      save(copy);
                      list(headers.filter((x) => x.id !== t.id));
                      set(empty());
                      remember("");
                      ask("");
                      say("Conversation deleted");
                    })
                  }
                >
                  Confirm deletion
                </button>
              </details>
            </details>
          )}
        </aside>
        <div className="min-w-0 space-y-3">
          <h4 className="text-lg font-bold">{t.title}</h4>
          <details>
            <summary>Privacy and language</summary>
            <p>
              {demo ? "External AI disabled in practice" : provider}. The
              financial engine works without external AI. Never include identity
              numbers or passwords.
            </p>
            {!demo && (
              <label>
                <input
                  type="checkbox"
                  checked={assist}
                  onChange={(e) => consent(e.target.checked)}
                />{" "}
                Allow Google Gemini to select an explanation theme from topic labels
                and language only
              </label>
            )}
            <label>
              Introduction language
              <select
                value={t.language}
                onChange={(e) =>
                  set({ ...t, language: language.parse(e.target.value) })
                }
              >
                {language.options.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
            <p>Detailed results in English.</p>
          </details>
          <details open={!t.turns.length}>
            <summary>Suggested questions by topic</summary>
            <div className="flex flex-wrap gap-1">
              {suggestions.map((q) => (
                <button key={q} onClick={() => send(q)}>
                  {q}
                </button>
              ))}
            </div>
          </details>
          {t.turns.length > 3 && (
            <button onClick={() => expand(!all)}>
              {all ? "Show recent turns" : "Show full history"}
            </button>
          )}
          <div role="log" className="space-y-4">
            {t.turns.slice(all ? 0 : -3).map(({ question: q, result: x }) => (
              <article
                key={x.id}
                className="space-y-2 rounded-xl bg-teal-50 p-3"
              >
                <p className="font-semibold">You · {q}</p>
                <FinancialCards data={x} />
                {x.proposal && (
                  <section className="rounded-lg border border-amber-700 bg-white p-3">
                    <h5 className="font-semibold">
                      Proposal · {x.proposal.operation} · {x.proposal.status}
                    </h5>
                    <p>{x.proposal.consequence}</p>
                    {x.proposal.changes.map((s, i) => (
                      <p key={i}>{s}</p>
                    ))}
                    <p>
                      Expires {x.proposal.expires} {demo && "· scenario clock"}
                    </p>
                    {x.proposal.status === "pending" && (
                      <>
                        <button onClick={() => confirm(x.proposal!, true)}>
                          Confirm exact change
                        </button>
                        <button onClick={() => confirm(x.proposal!, false)}>
                          Reject proposal
                        </button>
                      </>
                    )}
                  </section>
                )}
              </article>
            ))}
          </div>
          <form
            ref={form}
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              send(question);
            }}
          >
            <details>
              <summary>Choose context and calculation inputs</summary>
              <div className="grid gap-2 sm:grid-cols-2 [&_label]:min-w-0">
                <label>
                  Coach account
                  <select
                    value={account}
                    onChange={(e) => pick(e.target.value)}
                  >
                    <option value="">Portfolio</option>
                    {r.accounts.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.accountType} {x.maskedAccountReference}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Payment to record
                  <select
                    value={obligation}
                    onChange={(e) => choose(e.target.value)}
                  >
                    <option value="">Choose a Guardian item</option>
                    {l?.obligations.map((x) => (
                      <option value={x.id} key={x.id}>
                        {x.title} · {x.due}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Coach goal
                  <select value={goal} onChange={(e) => target(e.target.value)}>
                    <option value="">All</option>
                    {active?.plan.goals.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.type}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Coach case
                  <select
                    value={dispute}
                    onChange={(e) => select(e.target.value)}
                  >
                    <option value="">Single case</option>
                    {l?.disputes.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.field} · {x.status}
                      </option>
                    ))}
                  </select>
                </label>
                {["amount", "principal", "rate", "term"].map((k, i) => (
                  <label key={k}>
                    {
                      [
                        "Amount override ₹",
                        "Loan principal ₹",
                        "Nominal rate %",
                        "Loan months",
                      ][i]
                    }
                    <input
                      name={k}
                      type="number"
                      step={i === 3 ? 1 : 0.01}
                      min={0}
                    />
                  </label>
                ))}
              </div>
            </details>
            <label>
              Ask the financial coach
              <textarea
                className="block min-h-24 w-full rounded-lg border p-2"
                value={question}
                maxLength={500}
                onChange={(e) => ask(e.target.value)}
                placeholder="What can I afford to repay?"
              />
            </label>
            <div className="flex flex-wrap gap-1">
              <button
                className="bg-teal-900 text-white"
                disabled={!question.trim()}
              >
                Ask coach
              </button>
              {last && (
                <button type="button" onClick={() => send(last)}>
                  Retry question
                </button>
              )}
            </div>
          </form>
          <div className="flex flex-wrap gap-1">
            {t.turns.at(-1)?.result.follow.map((q) => (
              <button key={q} onClick={() => send(q)}>
                {q}
              </button>
            ))}
          </div>
        </div>
      </fieldset>
    </div>
  );
}

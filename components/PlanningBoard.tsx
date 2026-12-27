"use client";
import { useState } from "react";
import { formatINR, rupeesToPaise } from "@/lib/domain/money";
import {
  blocked,
  transitions,
  type Book,
} from "@/lib/engines/planning/state-machine";
import type { Command, ImprovementAction } from "@/lib/engines/planning/model";
export const cash = (n?: number | null) =>
  n == null ? "Unknown" : formatINR(n);
export const pct = (n?: number | null) =>
  n == null ? "Unknown" : Number(n.toFixed(2)) + "%";
export type Send = (c: Command) => void;
export function Board({ b, day, send }: { b: Book; day: string; send: Send }) {
  const [group, select] = useState("All"),
    [page, move] = useState(0);
  const actions = b.plan.actions;
  const filter = actions.filter(
    (a) =>
      group === "All" ||
      a.status === group ||
      (group === "Today" &&
        a.scheduled <= day &&
        ["pending", "in-progress", "scheduled"].includes(a.status)),
  );
  const start = page * 12 >= filter.length ? 0 : page * 12;
  return (
    <section className="space-y-3">
      <h4 className="text-lg font-semibold">Priorities and action board</h4>
      <label>
        Action status
        <select
          value={group}
          onChange={(e) => {
            select(e.target.value);
            move(0);
          }}
        >
          {["All", "Today", ...Object.keys(transitions)].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </label>
      {filter.slice(start, start + 12).map((a) => (
        <Item key={a.id + a.updated} a={a} b={b} day={day} send={send} />
      ))}
      <p>
        {filter.length} actions · page {start / 12 + 1}
      </p>
      {start > 0 && (
        <button onClick={() => move(page - 1)}>Previous actions</button>
      )}
      {start + 12 < filter.length && (
        <button onClick={() => move(start / 12 + 1)}>More actions</button>
      )}
    </section>
  );
}
function Item({
  a,
  b,
  day,
  send,
}: {
  a: ImprovementAction;
  b: Book;
  day: string;
  send: Send;
}) {
  const account = b.plan.baseline.accounts.find((x) => x.id === a.account);
  const held = blocked(b, a.id),
    open = b.plan.status === "active";
  const [error, set] = useState("");
  const locked = held || day < a.scheduled;
  return (
    <details className="rounded-xl border p-3">
      <summary>
        <b>
          P{a.priority} · {a.title}
        </b>{" "}
        · {a.status} · {a.scheduled}{" "}
        {account && " · " + account.type + " " + (account.reference ?? "")}
      </summary>
      <div className="space-y-2 pt-3">
        <p>
          {a.stage} · {a.severity} · {a.verification} ·{" "}
          {a.due ? "Reported due " + a.due : "No confirmed due date"}
        </p>
        <p>
          {a.description} {a.effect}
        </p>
        <p>
          {a.criteria} {a.method}
        </p>
        {!!a.amount && (
          <p>
            Planned {cash(a.amount)} · recorded {cash(a.paid)} · variance{" "}
            {cash(a.paid - a.amount)}
          </p>
        )}
        {a.evidence.length > 0 && <p>Evidence · {a.evidence.join(" · ")}</p>}
        {a.dependencies.length > 0 && (
          <p>
            Requires ·{" "}
            {a.dependencies
              .map((k) => {
                const x = b.plan.actions.find((t) => t.id === k);
                return x?.title + " (" + x?.status + ")";
              })
              .join(", ")}
          </p>
        )}
        <p>
          Evidence · {a.evidence.join(", ") || "Plan assumptions"} · findings{" "}
          {a.findings.join(", ") || "none"}
        </p>
        {a.notes && <p>Note · {a.notes}</p>}
        {open && (
          <>
            {transitions[a.status].includes("completed") && (
              <form
                className="grid gap-2 sm:grid-cols-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget),
                    get = (k: string) => String(f.get(k) ?? "");
                  try {
                    send({
                      kind: "action",
                      action: a.id,
                      to: "completed",
                      day: get("day"),
                      amount: a.amount ? rupeesToPaise(get("amount")) : 0,
                      note: get("note"),
                      evidence: get("reference") || undefined,
                      method: get("method") as "manual",
                    });
                  } catch {
                    set("Check the payment amount.");
                  }
                }}
              >
                <label>
                  Completion date
                  <input
                    type="date"
                    required
                    name="day"
                    min={a.scheduled}
                    max={day}
                    defaultValue={day}
                  />
                </label>
                {!!a.amount && (
                  <label>
                    Amount recorded now ₹
                    <input
                      name="amount"
                      type="number"
                      required
                      step="0.01"
                      min="0.01"
                      defaultValue={(a.amount - a.paid) / 100}
                    />
                  </label>
                )}
                <label>
                  Method
                  <select name="method">
                    <option>manual</option>
                    <option>statement review</option>
                    <option>other</option>
                  </select>
                </label>
                <label>
                  Note · no identifiers
                  <input name="note" maxLength={180} />
                </label>
                <label>
                  Optional evidence label
                  <input
                    name="reference"
                    maxLength={60}
                    placeholder="March statement"
                  />
                </label>
                <button className="bg-teal-900 text-white" disabled={locked}>
                  {a.amount ? "Record amount" : "Mark reviewed"}
                </button>
                {error && <p>{error}</p>}
              </form>
            )}
            {locked && (
              <p>
                Wait for the scheduled day and clear prerequisites before
                completion.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {transitions[a.status]
                .filter((x) => !["completed", "scheduled"].includes(x))
                .map((x) => (
                  <button
                    key={x}
                    disabled={locked && x === "in-progress"}
                    onClick={() =>
                      send({
                        kind: "action",
                        action: a.id,
                        to: x as "pending",
                        day,
                      })
                    }
                  >
                    {x === "pending" && a.status === "completed" ? "Reopen" : x}
                  </button>
                ))}
            </div>
            {transitions[a.status].includes("scheduled") && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send({
                    kind: "action",
                    action: a.id,
                    to: "scheduled",
                    day: String(new FormData(e.currentTarget).get("day")),
                  });
                }}
              >
                <label>
                  New planning date
                  <input
                    type="date"
                    name="day"
                    min={day}
                    max={b.plan.end}
                    required
                  />
                </label>
                <button>Reschedule</button>
              </form>
            )}
          </>
        )}
      </div>
    </details>
  );
}

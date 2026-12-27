"use client";
import { useState } from "react";
import { Button } from "./ui/button";
import { FinancialActionBuilder } from "./FinancialActionBuilder";
import { Outcomes, cash } from "./ProjectionOutcomes";
import { cases, defaults } from "@/lib/domain/decision-examples";
import { strategies, type Settings } from "@/lib/domain/decisions";
import { indianCalendarDate } from "@/lib/domain/rates";
import {
  demoTwin,
  templates,
  names,
  duplicate,
} from "@/lib/engines/simulation/templates";
import {
  assumptions,
  type FinancialDigitalTwin,
} from "@/lib/engines/simulation/financial-simulator";
import {
  scenario,
  type Scenario,
  type Action,
} from "@/lib/engines/simulation/events";
import { analyze, workspaceRequest } from "@/lib/engines/simulation/analysis";
import { goal, type Goal } from "@/lib/engines/goals/goal-planner";
import { rupeesToPaise } from "@/lib/domain/money";
type Props = {
  reports?: { id: string; bureau: string; report_date: string | null }[];
  history?: {
    id: string;
    report_id: string;
    revision: number;
    created_at: string;
  }[];
};
type Output = ReturnType<typeof analyze>;
type Version = {
  id: string;
  parent: string | null;
  plans: Scenario[];
  output: Output;
  time: string;
  target?: Goal;
  terms: Settings["terms"];
};
export function Simulator(props: Props) {
  const [open, toggle] = useState(false),
    [visited, visit] = useState(false);
  return (
    <section id="financial-workspace" className="mx-auto max-w-6xl p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-teal-950 p-5 text-white">
        <div>
          <p className="text-xs uppercase tracking-widest text-teal-200">
            {props.reports ? "Reported records" : "Demo · Synthetic accounts"} ·
            FinCreds
          </p>
          <h2 className="text-2xl font-semibold">Financial simulator</h2>
          <p>Compare debt, interest and cash flow before making a change.</p>
        </div>
        <Button
          variant="secondary"
          aria-expanded={open}
          id="open-financial-workspace"
          onClick={() => {
            visit(true);
            toggle(!open);
          }}
        >
          {open ? "Hide workspace" : "Explore financial scenarios"}
        </Button>
      </div>
      <div hidden={!open}>{visited && <Workspace {...props} />}</div>
      <p className="mt-3 text-xs text-slate-600">
        The educational score simulator below uses a separate hypothetical
        model.
      </p>
    </section>
  );
}
const empty = () => scenario.parse({ horizon: 12, actions: [] });
function Workspace({ reports, history = [] }: Props) {
  const [index, profile] = useState(6),
    [reportId, report] = useState(reports?.[0]?.id ?? ""),
    [actual, load] = useState<FinancialDigitalTwin | null>(() =>
      reports ? null : demoTwin(),
    ),
    [terms, change] = useState<Settings["terms"]>({});
  const [plans, update] = useState<Scenario[]>(() =>
      actual ? templates(actual, 1) : [empty()],
    ),
    [selected, pick] = useState(0),
    [editing, edit] = useState<Action>(),
    [result, show] = useState<Output>(),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const [versions, store] = useState<Version[]>([]),
    [parent, branch] = useState<string | null>(null),
    [target, setGoal] = useState<Goal>(),
    [view, choose] = useState(1);
  const p = plans[selected] ?? plans[0],
    rows = actual?.data.report.accounts ?? [];
  function replace(list: Scenario[], next = 0) {
    update(list);
    pick(next);
    edit(undefined);
    show(undefined);
    fail("");
  }
  function modify(patch: Partial<Scenario>) {
    replace(
      plans.map((x, i) => (i === selected ? { ...x, ...patch } : x)),
      selected,
    );
  }
  function restore(v: Version) {
    replace(structuredClone(v.plans));
    setGoal(v.target);
    branch(v.id);
    change(v.terms);
    show(v.output);
  }
  async function run(save = false, loadId?: string) {
    wait(true);
    fail("");
    show(undefined);
    try {
      const checked = loadId ? [empty()] : plans.map((x) => scenario.parse(x));
      let output: Output,
        id = crypto.randomUUID() as string;
      if (reports) {
        const settings = {
          ...defaults(),
          proposed: undefined,
          asOf: indianCalendarDate(new Date().toISOString()),
          terms: loadId ? {} : terms,
        };
        const body = workspaceRequest.parse({
          reportId,
          settings,
          plans: checked,
          parent,
          persist: save,
          load: loadId,
          goal: loadId ? undefined : target,
        });
        const response = await fetch("/api/finance/simulate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!response.ok) throw Error();
        const { data } = await response.json();
        if (loadId) {
          const job = workspaceRequest.parse(data.inputs);
          change(job.settings.terms);
          restore({
            plans: job.plans,
            id: data.id,
            parent: job.parent,
            time: data.created_at,
            output: data.outcome,
            target: job.goal,
            terms: job.settings.terms,
          });
          return;
        }
        load(data.actual);
        output = data.projection;
        id = data.id;
      } else if (actual) output = analyze(actual, checked, target);
      else return;
      show(output);
      if (save) {
        store([
          ...versions.slice(-19),
          {
            id,
            parent,
            plans: structuredClone(plans),
            output,
            time: new Date().toISOString(),
            terms: structuredClone(terms),
            target,
          },
        ]);
        branch(id);
      }
    } catch {
      fail(
        "Check your inputs and permissions. Use up to 100 actions, 120 months and 6,000 account-months including baseline. Saved records also require the staging schema.",
      );
    } finally {
      wait(false);
    }
  }
  const g = target ?? {
    type: "utilization",
    budget: 1000000,
    target: 30,
    horizon: p.horizon,
  };
  return (
    <fieldset
      disabled={busy}
      className="min-w-0 space-y-4 break-words rounded-2xl border bg-white p-4 text-sm text-slate-900 [&_label]:block [&_label]:font-medium [&_input:not([type=checkbox])]:w-full [&_select]:w-full [&_input]:rounded-md [&_select]:rounded-md [&_input]:border [&_select]:border [&_input]:p-2 [&_select]:p-2 [&_button]:rounded-lg [&_button]:border [&_button]:px-3 [&_button]:py-2 [&_button:hover]:bg-teal-100 [&_td]:p-2 [&_th]:p-2 [&_tr]:border-b"
    >
      {reports ? (
        <label>
          Source report
          <select
            value={reportId}
            onChange={(e) => {
              report(e.target.value);
              load(null);
              replace([empty()]);
              change({});
              store([]);
              branch(null);
              setGoal(undefined);
            }}
          >
            {reports.map((r) => (
              <option key={r.id} value={r.id}>
                {r.bureau} · {r.report_date}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <label>
          Demo household
          <select
            value={index}
            onChange={(e) => {
              profile(+e.target.value);
              load(demoTwin(+e.target.value));
              replace([empty()]);
              store([]);
              branch(null);
              setGoal(undefined);
            }}
          >
            {cases.map((n, i) => (
              <option key={n} value={i}>
                {n}
              </option>
            ))}
          </select>
        </label>
      )}
      {!actual ? (
        <button onClick={() => run()}>Load reported snapshot</button>
      ) : (
        <>
          <div className="rounded-xl bg-teal-50 p-4">
            <b>
              {actual.source} · {actual.asOf} · {actual.data.report.bureau} ·{" "}
              {actual.data.report.source} · reported score{" "}
              {actual.data.report.scoreRecord?.reportedScore ?? "unavailable"}
            </b>
            <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
              {[
                ["Debt", cash(actual.initialDebt)],
                [
                  "Revolving use",
                  actual.usage.combined == null
                    ? "—"
                    : actual.usage.combined + "%",
                ],
                ["Monthly dues", cash(actual.cash.mandatoryPaise)],
                ["Extra capacity", cash(actual.cash.capacityPaise)],
              ].map(([k, v]) => (
                <p key={k}>
                  {k}
                  <br />
                  <b className="text-lg">{v}</b>
                </p>
              ))}
            </div>
            {actual.missing.map((s, i) => (
              <p key={i}>{s}</p>
            ))}
          </div>
          <details>
            <summary>Accounts and assumptions</summary>
            {rows.map((a, i) => (
              <div className="my-2 grid gap-2 sm:grid-cols-3" key={a.id}>
                <p>
                  {i + 1} · {a.accountType} {a.maskedAccountReference} ·{" "}
                  {cash(a.outstandingBalancePaise)} · limit{" "}
                  {cash(a.creditLimitPaise)} · rate{" "}
                  {a.interestRate ?? "unknown"}% · tenure{" "}
                  {a.remainingTenureMonths ?? "unknown"}
                </p>
                {reports ? (
                  <>
                    <label>
                      Extra payments
                      <select
                        value={terms[a.id]?.prepayment ?? "unknown"}
                        onChange={(e) => {
                          change({
                            ...terms,
                            [a.id]: {
                              ...terms[a.id],
                              prepayment: e.target.value as "allowed",
                            },
                          });
                          show(undefined);
                        }}
                      >
                        {["unknown", "allowed", "restricted"].map((n) => (
                          <option key={n}>{n}</option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Monthly fee ₹
                      <input
                        type="number"
                        min={0}
                        step=".01"
                        value={
                          terms[a.id]?.monthlyFeePaise == null
                            ? ""
                            : terms[a.id].monthlyFeePaise! / 100
                        }
                        onChange={(e) => {
                          change({
                            ...terms,
                            [a.id]: {
                              ...terms[a.id],
                              prepayment: terms[a.id]?.prepayment ?? "unknown",
                              monthlyFeePaise:
                                e.target.value &&
                                Number.isFinite(e.target.valueAsNumber) &&
                                e.target.valueAsNumber >= 0 &&
                                e.target.valueAsNumber <= 1e10
                                  ? rupeesToPaise(e.target.valueAsNumber)
                                  : null,
                            },
                          });
                          show(undefined);
                        }}
                      />
                    </label>
                  </>
                ) : (
                  <p>
                    {actual.data.terms[a.id]?.prepayment} · monthly fee{" "}
                    {cash(actual.data.terms[a.id]?.monthlyFeePaise)} · minimum{" "}
                    {actual.data.terms[a.id]?.minimumPercent ?? "contract"}%
                  </p>
                )}
              </div>
            ))}
            <p>
              Card minimums use the supplied percentage or the initial recurring
              minimum share. New loans start payments next month. Contract fees
              for additional payments must be included as prepayment actions.
              Confirm permissions and loan terms.
            </p>
            {assumptions.map((s) => (
              <p key={s}>{s}</p>
            ))}
          </details>
          {!reports && (
            <div className="flex flex-wrap items-end gap-2">
              <label className="min-w-0 flex-1">
                Scenario template
                <select value={view} onChange={(e) => choose(+e.target.value)}>
                  {names.map((n, i) => (
                    <option key={n} value={i}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <button
                onClick={() => {
                  try {
                    replace(templates(actual, view, p.horizon));
                    setGoal(
                      view === 10
                        ? {
                            type: "utilization",
                            budget: 1000000,
                            target: 30,
                            horizon: p.horizon,
                          }
                        : undefined,
                    );
                  } catch {
                    fail(
                      "This example needs compatible accounts. Try Recovery example.",
                    );
                  }
                }}
              >
                Apply template
              </button>
            </div>
          )}
          <p>
            Every run includes a baseline with scheduled dues. Duplicate a
            proposal to change one assumption, or start with no actions.
          </p>
          <button onClick={() => replace([{ ...empty(), horizon: p.horizon }])}>
            Start blank proposal
          </button>
          <div className="flex flex-wrap gap-2">
            {plans.map((x, i) => (
              <button
                key={i}
                aria-pressed={selected === i}
                className="aria-pressed:bg-teal-100"
                onClick={() => {
                  pick(i);
                  edit(undefined);
                }}
              >
                {i + 1} · {x.name}
              </button>
            ))}
            {plans.length < 4 && (
              <button
                onClick={() => replace([...plans, duplicate(p)], plans.length)}
              >
                Duplicate proposal
              </button>
            )}
            {plans.length > 1 && (
              <button
                onClick={() => replace(plans.filter((_, i) => i !== selected))}
              >
                Remove proposal
              </button>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <label>
              Proposal name
              <input
                value={p.name}
                maxLength={60}
                onChange={(e) => modify({ name: e.target.value })}
              />
            </label>
            <label>
              Months for all proposals
              <input
                type="number"
                min="1"
                max="120"
                value={p.horizon || ""}
                onChange={(e) => {
                  replace(
                    plans.map((x) => ({ ...x, horizon: +e.target.value })),
                    selected,
                  );
                  if (target) setGoal({ ...target, horizon: +e.target.value });
                }}
              />
            </label>
            <label>
              Allocation order
              <select
                value={p.strategy}
                onChange={(e) =>
                  modify({ strategy: e.target.value as Scenario["strategy"] })
                }
              >
                {strategies.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            <input
              type="checkbox"
              checked={p.risk}
              onChange={(e) => modify({ risk: e.target.checked })}
            />{" "}
            Risk exploration · allow simulated payment delays
          </label>
          {p.actions.map((a) => (
            <div className="flex flex-wrap items-center gap-2" key={a.id}>
              <label>
                <input
                  type="checkbox"
                  checked={a.enabled}
                  onChange={() =>
                    modify({
                      actions: p.actions.map((x) =>
                        x === a ? { ...x, enabled: !a.enabled } : x,
                      ),
                    })
                  }
                />{" "}
                {a.date} · {a.type} · {a.frequency}{" "}
                {"amount" in a && cash(a.amount)} {a.end && " through " + a.end}
              </label>
              <button onClick={() => edit(a)}>Edit action</button>
              <button
                onClick={() =>
                  modify({ actions: p.actions.filter((x) => x !== a) })
                }
              >
                Remove action
              </button>
            </div>
          ))}
          <FinancialActionBuilder
            key={[selected, editing?.id ?? "new", index, p.actions.length].join(
              "-",
            )}
            initial={editing}
            t={actual}
            save={(a) =>
              modify({
                actions: editing
                  ? p.actions.map((x) => (x.id === a.id ? a : x))
                  : [...p.actions, a],
              })
            }
          />
          {editing && (
            <button onClick={() => edit(undefined)}>Cancel edit</button>
          )}
          <label>
            <input
              type="checkbox"
              checked={!!target}
              onChange={(e) => {
                setGoal(e.target.checked ? g : undefined);
                show(undefined);
              }}
            />{" "}
            Solve a financial goal from the starting snapshot
          </label>
          {target && (
            <div
              className="grid gap-2 sm:grid-cols-3"
              onChange={() => show(undefined)}
            >
              <select
                aria-label="Goal type"
                value={target.type}
                onChange={(e) =>
                  setGoal({
                    ...target,
                    type: e.target.value as Goal["type"],
                    account: rows[0]?.id,
                    target: 30,
                  })
                }
              >
                {goal.shape.type.options.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
              {target.type === "payoff" ? (
                <select
                  aria-label="Goal account"
                  value={target.account}
                  onChange={(e) =>
                    setGoal({ ...target, account: e.target.value })
                  }
                >
                  {rows.map((a) => (
                    <option value={a.id} key={a.id}>
                      {a.accountType} {a.maskedAccountReference}
                    </option>
                  ))}
                </select>
              ) : (
                target.type !== "free" && (
                  <label>
                    Target {target.type === "utilization" ? "%" : "₹"}
                    <input
                      type="number"
                      min="0"
                      value={
                        target.target /
                        (target.type === "utilization" ? 1 : 100)
                      }
                      onChange={(e) =>
                        setGoal({
                          ...target,
                          target:
                            +e.target.value *
                            (target.type === "utilization" ? 1 : 100),
                        })
                      }
                    />
                  </label>
                )
              )}
              <label>
                Monthly budget ₹
                <input
                  type="number"
                  min="0"
                  value={target.budget / 100}
                  onChange={(e) =>
                    setGoal({ ...target, budget: +e.target.value * 100 })
                  }
                />
              </label>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              className="bg-teal-800 text-white hover:text-teal-950"
              onClick={() => run()}
            >
              Run simulation
            </button>
            <button onClick={() => run(true)}>
              Save version {reports ? "" : "in this session"}
            </button>
          </div>
          {parent && (
            <p>
              Version reference {parent}. Recalculation uses the current
              snapshot.
            </p>
          )}
          {versions.map((v, i) => (
            <button key={v.id} onClick={() => restore(v)}>
              Restore {i + 1} · {v.plans[0].name} · {v.time.slice(11, 19)}
            </button>
          ))}
          {history
            .filter((v) => v.report_id === reportId)
            .map((v) => (
              <button key={v.id} onClick={() => run(false, v.id)}>
                Load revision {v.revision} · {v.created_at.slice(0, 16)}
              </button>
            ))}
          {result && (
            <>
              <p>Engine {result.baseline.engine} · hypothetical outputs</p>
              <Outcomes data={result} />
            </>
          )}
        </>
      )}
      {busy && <p role="status">Calculating…</p>}
      {error && <p role="alert">{error}</p>}
    </fieldset>
  );
}

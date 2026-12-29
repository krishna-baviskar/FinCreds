"use client";
import Advice from "./Advice";
import {
  blank,
  days,
  limit,
  cash,
  type Profile,
} from "@/lib/engagement";
import { FinnyOnboarding } from "./finny/FinnyOnboarding";
import { saveEngagement } from "@/app/dashboard/engagement";
import { CoachLink } from "./CoachLink";
import { useState, useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowUpRight,
  ArrowRight,
  CheckCircle2,
  Circle,
  Wallet,
  ChartNoAxesCombined,
  House,
  Goal,
  MessagesSquare,
} from "lucide-react";
import {
  activate,
  priority,
  profiles,
  preview,
  syntheticContext,
  type BudgetEdit,
  type View,
} from "./companion-model";
import type { Overview } from "./overview";
import { formatINR, paiseToRupees, rupeesToPaise } from "../lib/domain/money";
import { calendar } from "../lib/guardian/payments";
import { reduce } from "../lib/guardian/state";
import { apply } from "../lib/engines/planning/state-machine";
import { dayPlus } from "../lib/engines/planning/model";
import { Board } from "./PlanningBoard";
import { FinancialCoach } from "./FinancialCoach";
import { Guardian } from "./Guardian";

import "@fontsource-variable/bricolage-grotesque";
import "./companion.css";

export const destinations = [
  ["dashboard", "Home"],
  ["credit", "My Credit"],
  ["improve", "Improve My Score"],
  ["money", "My Money"],
  ["coach", "AI Credit Coach"],
  ["protect", "Protect My Credit"],
  ["advanced", "Advanced Tools"],
  ["settings", "Settings"],
  ["journey", "Milestones"],
  ["alerts", "Notifications"],
  ["setup", "Get started"],
  ["repay", "Repayment preview"],
  ["track", "Payment tracker"],
  ["history", "Score history"],
  ["calendar", "Payment Guardian"],
];
const money = (n?: number | null) =>
  n == null ? "Unavailable" : formatINR(n).replace(/\.00$/, "");
const pct = (n?: number | null) =>
  n == null ? "Unavailable" : Number(n.toFixed(2)) + "%";
const icons = [House, ChartNoAxesCombined, Goal, Wallet, MessagesSquare];
type Go = (s: string) => void;
export function Dock({ go, screen }: { go: Go; screen: string }) {
  return (
    <nav className="cpDock" aria-label="Main destinations">
      {icons.map((Icon, i) => (
        <button
          key={i}
          aria-current={screen === destinations[i][0] ? "page" : undefined}
          onClick={() => go(destinations[i][0])}
        >
          <Icon size={19} />
          {["Home", "My Credit", "Improve", "My Money", "Coach"][i]}
        </button>
      ))}
    </nav>
  );
}
const wishes = [
  "Improve my credit score",
  "Recover from missed payments",
  "Reduce my debt",
  "Prepare for a home loan",
  "Prepare for a personal loan",
  "Build my credit history",
  "Fix errors in my credit report",
  "Maintain healthy credit",
];
function Score({ v, target, go }: { v: View | null; target: string; go: Go }) {
  const score = v?.score,
    low = v?.low,
    high = v?.high;
  const ratio =
    score != null && low != null && high != null && high > low
      ? (score - low) / (high - low)
      : null;
  return (
    <article className="cpScore">
      <div className="cpRow">
        <strong>Reported score</strong>
        <span>{v?.bureau}</span>
      </div>
      {score == null ? (
        <h2>Add your credit score to get started.</h2>
      ) : (
        <div className="cpDial">
          {ratio !== null && (
            <svg viewBox="0 0 220 120" aria-hidden="true">
              <path d="M12 110A98 98 0 0 1 208 110" pathLength="100" />
              <path
                d="M12 110A98 98 0 0 1 208 110"
                pathLength="100"
                strokeDasharray={ratio * 100 + " 100"}
              />
            </svg>
          )}
          <b>{score}</b>
          {ratio !== null && (
            <div className="cpRow">
              <span>{low}</span>
              <span>{high}</span>
            </div>
          )}
        </div>
      )}
      <div className="cpRow">
        <span>{v?.date ?? "No dated report"}</span>
        {target && <span>Goal {target}</span>}
      </div>
      {v?.previous && score != null && (
        <p>
          Previous {v.previous.score} · Change {score - v.previous.score}
        </p>
      )}
      <button onClick={() => go(v ? "credit" : "reports")}>
        {v ? "View credit report" : "Enter credit information"}{" "}
        <ArrowUpRight size={17} />
      </button>
    </article>
  );
}
export function Companion({
  initial,
  owner,
  edit,
  onBudget,
  view,
  go,
  screen,
  index,
  select,
  dark,
  theme,
}: {
  initial?: Profile;
  owner?: string;
  edit?: BudgetEdit;
  onBudget: (data: BudgetEdit) => void;
  view: Overview;
  go: Go;
  screen: string;
  index?: number;
  select: (n: number) => void;
  dark: boolean;
  theme: (b: boolean) => void;
}) {
  const v = view && typeof view !== "string" ? view : null;
  const demo = index !== undefined;
  const [ctx, update] = useState<ReturnType<typeof syntheticContext>>();
  const [coachUsed, setCoachUsed] = useState(false);
  useEffect(() => {
    if (screen !== "coach") return;
    const id = requestAnimationFrame(() => setCoachUsed(true));
    return () => cancelAnimationFrame(id);
  }, [screen]);
  const [issue, say] = useState("");

  const today =
    v?.asOf ??
    new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Kolkata" }).format(
      new Date(),
    );
  const [stored, store] = useState(initial ?? blank()),
    [draft, draftSet] = useState(stored),
    [setting, setSetting] = useState(stored.target),
    [read, mark] = useState<string[]>([]);
  const p = screen === "setup" ? draft : stored;
  function change(part: Partial<Profile>) {
    draftSet({ ...draft, ...part });
  }
  const target = screen === "settings" ? setting : p.target;
  function setTarget(x: string) {
    if (screen === "settings") setSetting(x);
    else change({ target: x });
  }
  const wish = wishes[p.goals[0]],
    ready = !!p.start,
    reviewed = !!v && p.review === v.reportKey,
    muted = p.muted;
  const [sync, syncSet] = useState("");
  const queue = useRef(Promise.resolve());
  function persist(part: Partial<Profile>) {
    const data = { ...stored, ...part };
    store(data);
    draftSet(data);
    setSetting(data.target);
    if (demo || !owner) return;
    syncSet("Saving…");
    queue.current = queue.current.then(async () => {
      const ok = await saveEngagement(owner, data).catch(() => false);
      syncSet(
        ok
          ? ""
          : "Couldn’t save to your account. Changes are only available in this tab.",
      );
    });
  }
  function review(x: boolean) {
    persist({ review: x && v ? v.reportKey : "" });
  }
  function mute(x: boolean) {
    persist({ muted: x });
  }
  const restored =
    !demo &&
    v &&
    initial?.payment &&
    initial.payment.report === v.reportKey &&
    v.accounts.some((a) => a.id === initial.payment?.id)
      ? initial.payment
      : undefined;
  const [account, pick] = useState(""),
    [raw, input] = useState(""),
    [saved, save] = useState(""),
    [planned, plan] = useState<{ id: string; amount: number } | undefined>(
      restored,
    );
  const [entry, setRecord] = useState<
    | undefined
    | {
        payment?: string;
        obligation?: string;
        day: string;
        ref: string;
        balance?: number;
        lender?: boolean;
        observed?: boolean;
        reviewed?: boolean;
      }
  >(
    restored?.day
      ? { day: restored.day, ref: "", balance: restored.balance }
      : undefined,
  );
  const payment = ctx?.ledger?.payments.find((x) => x.id === entry?.payment);
  const invalid =
    !!entry?.payment &&
    (!payment ||
      !!payment.reversal ||
      !payment.allocations.some(
        (x) => x.id === entry.obligation && x.amount === planned?.amount,
      ));
  const record = invalid ? undefined : entry;

  const week = !!p.weekly && days(p.weekly, today) < 7,
    month = !!p.monthly && days(p.monthly, today) < 30;
  const day = days(p.start, today) + 1;
  const reduceMotion = useReducedMotion();
  const root = useRef<HTMLDivElement>(null);
  const pendingQuestion = useRef<import("./CoachLink").Topic | null>(null);
  useEffect(() => {
    const el = root.current;
    function send(e: Event) {
      pendingQuestion.current = (e as CustomEvent).detail;
      go("coach");
    }
    el?.addEventListener("companion-question", send);
    if (screen === "coach" && pendingQuestion.current && ctx) {
      document
        .getElementById("companion-coach")
        ?.dispatchEvent(
          new CustomEvent("coach-topic", { detail: pendingQuestion.current }),
        );
      pendingQuestion.current = null;
    }
    return () => el?.removeEventListener("companion-question", send);
  }, [go, screen, ctx]);

  useEffect(() => {
    if (index === undefined) return;
    const id = requestAnimationFrame(() => {
      try {
        update(syntheticContext(index, edit));
      } catch {
        say("Could not prepare this example. Choose another profile.");
      }
    });
    return () => cancelAnimationFrame(id);
  }, [index, edit]);
  const a = v && priority(v),
    card =
      v?.accounts.find((x) => x.id === account) ??
      v?.accounts.find((x) => x.limit && x.status === "active") ??
      a;
  const net = v?.budget?.net,
    unsafe = !v || v.attention === "check" || v.coverage !== "complete";
  const available = unsafe ? null : limit(net, p.cap);
  const amount = /^\d{1,10}(\.\d{1,2})?$/.test(raw)
    ? rupeesToPaise(raw)
    : raw === ""
      ? 0
      : -1;
  const result = v && card ? preview(card, amount, v) : null;
  const recommended =
    card?.status === "active" ? Math.min(available ?? 0, card.balance ?? 0) : 0;
  const debt = a?.overdue,
    over = debt != null && debt > 0;
  const short = net != null && net < 0;
  const wantsReport = wish === wishes[6] || wish === wishes[5];

  const near = v?.accounts
    .filter(
      (x) =>
        x.status === "active" && x.required && x.due && days(today, x.due) <= 7,
    )
    .sort((a, b) => a.due!.localeCompare(b.due!))[0];
  const loan = [3, 4].includes(p.goals[0]);
  const custom =
    !v || unsafe || over || short || planned
      ? null
      : near && !week && !demo
        ? ["Check payment readiness", "calendar"]
        : v.previous && !reviewed
          ? ["Compare your reports", "history"]
          : loan && !month
            ? ["Review your EMI budget", "money"]
            : p.goals[0] === 7 && !week
              ? ["Review upcoming payments", "calendar"]
              : null;
  const next =
    custom?.[1] ??
    (!v
      ? "reports"
      : unsafe
        ? "credit"
        : over || short || net == null
          ? "money"
          : wantsReport && !reviewed
            ? "credit"
            : planned
              ? "track"
              : recommended
                ? "repay"
                : "credit");
  const manualTitle = p.debts.some((d) => +d.late > 0)
    ? "Verify overdue amounts with your lender"
    : (cash(p) ?? 0) < 0
      ? "Review essentials and request lender support"
      : p.debts.some((d) => d.due && days(today, d.due) <= 7)
        ? "Confirm upcoming payments"
        : wish === wishes[5]
          ? "Learn what a credit report includes"
          : "Start with your report";
  const nextTitle =
    custom?.[0] ??
    (!v
      ? view === "unavailable"
        ? "Check your saved reports"
        : manualTitle
      : unsafe
        ? "Review missing or conflicting details"
        : over
          ? "Check " + money(debt) + " overdue"
          : short
            ? "Review your monthly shortfall"
            : net == null
              ? "Check your budget"
              : wantsReport && !reviewed
                ? "Check your credit history"
                : planned
                  ? "Review your payment record"
                  : recommended
                    ? "Try a " + money(recommended) + " payment"
                    : "Check account details");
  const openDues = ctx?.ledger
    ? calendar(ctx.ledger, ctx.d.asOf)
        .filter((x) => x.state === "open" && x.remaining && x.due)
        .map((x) => [
          x.title + " · " + money(x.remaining) + " due " + x.due,
          "calendar",
        ])
    : undefined;
  const notices = [
    ...(!v
      ? p.debts
          .filter((d) => d.due)
          .map((d) => [
            d.kind +
              " · " +
              (d.minimum ? "₹" + d.minimum : "Amount unknown") +
              " due " +
              d.due,
            "calendar",
          ])
      : []),
    ...(!muted && ready && day >= 30 && !month
      ? [["Review your monthly progress", "journey"]]
      : []),
    ...(over ? [["Overdue · " + money(debt), "credit"]] : []),
    ...(short ? [["Monthly shortfall · " + money(-net), "money"]] : []),
    ...(openDues ??
      v?.accounts
        .filter((x) => x.due && x.status === "active" && x.required)
        .map((x) => [
          x.name + " · " + money(x.required) + " due " + x.due,
          "calendar",
        ]) ??
      []),
    ...(!muted && !week && (!ready || day >= 7)
      ? [["Review this week’s finances", "journey"]]
      : []),
  ];
  const cta = (title: string, id: string) => (
    <button className="cpAction" onClick={() => go(id)}>
      {title}
      <ArrowRight size={16} />
    </button>
  );
  const focus = next === "calendar" ? near : next === "repay" ? card : a;
  const summary = (
    <div className="cpGrid">
      <Score
        v={v}
        target={
          target && +target >= (v?.low ?? 1) && +target <= (v?.high ?? 9999)
            ? target
            : ""
        }
        go={go}
      />
      <article className="cpMove">
        <span className="cpKicker">
          <Goal size={17} />
          Your next move
        </span>
        <h2>{nextTitle}</h2>
        <p>
          {custom
            ? next === "calendar"
              ? "Check the due amount against your statement and available funds."
              : next === "history"
                ? "A newer report is available. Compare observed changes."
                : "Review current obligations before considering another EMI."
            : !v
              ? "Enter the accounts from a report you have. You can review everything before saving."
              : unsafe
                ? "Confirm balances and dates before making a plan."
                : short
                  ? "Your expenses, reserves and required payments exceed income by " +
                    money(-net) +
                    ". Review essentials and ask your lender about assistance before committing more."
                  : over
                    ? "Compare the overdue amount with your latest statement before making plans."
                    : net == null
                      ? "Add income and expenses before estimating an extra payment."
                      : wantsReport && !reviewed
                        ? "Review account history and compare payment dates with your statements."
                        : planned
                          ? "Only a new report can show whether the reported balance changed."
                          : "Preview credit usage after paying down principal. No money moves."}
        </p>
        {focus && (
          <p className="cpEvidence">
            {focus.name} · {focus.due ? "Due " + focus.due : "Date unavailable"}{" "}
            · Required {money(focus.required)}
          </p>
        )}
        {cta(
          next === "reports"
            ? "Open reports"
            : next === "money"
              ? "Review my money"
              : next === "repay"
                ? "Preview repayment"
                : next === "track"
                  ? "Open tracker"
                  : "Review details",
          next,
        )}
      </article>
    </div>
  );
  const metrics = v && (
    <div className="cpMetrics">
      {v.metrics.map((m, i) => (
        <button
          key={m.name}
          onClick={() => go(["credit", "protect", "repay", "money"][i])}
        >
          <span>{i === 2 ? "Card usage" : m.name}</span>
          <strong>{m.value.replace(/\.00$/, "")}</strong>
          {m.status === "partial" && <small>Partial</small>}
        </button>
      ))}
    </div>
  );
  const factors = v && (
    <article>
      <h2>What’s affecting my credit?</h2>
      <p>
        These are observations from your report. Only the bureau determines your
        score.
      </p>
      {[
        [
          "Payment history",
          v.historyCount + " entries · Overdue " + v.metrics[1].value,
          "Check dates against your statements.",
        ],
        [
          "Credit usage",
          v.metrics[2].value,
          "Compare balances and limits. Paying down principal can reduce usage.",
        ],
        [
          "Recent enquiries",
          v.enquiries + " listed",
          "Check that you recognise each application.",
        ],
        [
          "Report accuracy",
          v.coverage,
          "Review unfamiliar accounts and incorrect dates.",
        ],
      ].map(([name, value, help]) => (
        <details key={name}>
          <summary>
            {name} · {value}
          </summary>
          <p>{help}</p>
          {cta("Review evidence", "credit")}
        </details>
      ))}
    </article>
  );
  const timeline = (
    <article>
      <h2>Your improvement journey</h2>
      {[
        ["Check your report", reviewed, "credit"],
        ...(over
          ? [["Review the overdue balance", false, "money"] as const]
          : []),
        ["Review upcoming payments", week, "calendar"],
        ...(recommended
          ? [
              ["Plan a repayment", !!planned, "repay"] as const,
              ["Compare a later report", !!record?.reviewed, "track"] as const,
            ]
          : []),
        ["Complete a monthly review", month, "journey"],
      ].map(([title, done, id]) => (
        <button
          key={String(title)}
          className="cpLine"
          onClick={() => go(String(id))}
        >
          {done ? <CheckCircle2 size={19} /> : <Circle size={19} />}
          {String(title)}
          <small>{done ? "Reviewed" : "Open"}</small>
        </button>
      ))}
    </article>
  );
  const accountList = v && (
    <article>
      <h2>Credit accounts</h2>
      <p>
        {v.bureau} · {v.date} · {v.source} · {v.verification}
      </p>
      {v.accounts.map((x, i) => (
        <details key={x.id}>
          <summary>
            {i + 1}. {x.name} · {money(x.balance)}
          </summary>
          <p>
            {x.status} · Limit {money(x.limit)} · Overdue {money(x.overdue)} ·
            Required {money(x.required)} · Due {x.due ?? "unknown"}
          </p>
          <button
            onClick={() => {
              pick(x.id);
              input("");
              save("");
              go("repay");
            }}
          >
            Explore this account
          </button>
        </details>
      ))}
      {!v.accounts.length && <p>No accounts available.</p>}
      <button aria-pressed={reviewed} onClick={() => review(!reviewed)}>
        {reviewed ? "Reopen review" : "I reviewed these details"}
      </button>
      {cta("Fix credit report errors", "protect")}
    </article>
  );
  const history = (
    <article>
      <h2>Credit score history</h2>
      {v?.score != null &&
        v.high != null &&
        v.low != null &&
        v.high > v.low && (
          <figure>
            <figcaption>
              Reported range {v.low} to {v.high}
            </figcaption>
            {[
              ...(v.previous ? [v.previous] : []),
              { score: v.score, date: v.date },
              ...(record?.observed
                ? [{ score: 652, date: "2027-01-31 sample" }]
                : []),
            ].map((o) => (
              <div key={o.date}>
                <small>
                  {o.date} ? {o.score}
                </small>
                <progress
                  aria-label={"Score on " + o.date}
                  max={v.high! - v.low!}
                  value={o.score - v.low!}
                />
              </div>
            ))}
          </figure>
        )}
      {v?.previous && (
        <p>
          {v.previous.date} · {v.previous.score}
        </p>
      )}
      <p>
        {v?.date} · {v?.bureau} · {v?.score ?? "Score unavailable"}
      </p>
      {v?.progress && <p>{v.progress}</p>}
      {!v?.previous && !record?.observed && (
        <p>
          Add another dated report from the same bureau to compare observations.
        </p>
      )}
      {record?.observed && (
        <p>
          Later synthetic report · 31 Jan 2027 · 652 · No observed score change
        </p>
      )}
      {cta("Update credit information", "reports")}
    </article>
  );
  const tracker = (
    <article>
      <h2>Payment verification</h2>
      {invalid && (
        <p role="alert">
          {payment?.reversal
            ? "Payment reversed in Guardian."
            : "Allocation changed in Guardian."}{" "}
          Check the ledger before making another entry.
        </p>
      )}
      <p>
        {demo
          ? "Records stay in this tab until you reload or switch profiles."
          : "Your account saves one plan for the current report. The reference suffix stays in this tab. A new report starts a fresh tracker."}{" "}
        No money moves. Payment remains unverified.
      </p>
      {!planned ? (
        cta("Plan a payment", "repay")
      ) : (
        <>
          <h3>
            {v?.accounts.find((x) => x.id === planned.id)?.name} ·{" "}
            {money(planned.amount)} planned
          </h3>
          {!demo && (
            <button
              onClick={() => {
                plan(undefined);
                setRecord(undefined);
                persist({ payment: undefined });
              }}
            >
              Clear this tracking entry
            </button>
          )}
          {!record ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                let paymentId: string | undefined,
                  obligation: string | undefined;
                if (ctx?.ledger) {
                  const o = ctx.ledger.obligations.find(
                    (x) => x.account === planned.id && x.type === "card",
                  );
                  if (o)
                    try {
                      paymentId = crypto.randomUUID();
                      obligation = o.id;
                      const ledger = reduce(
                        ctx.ledger,
                        {
                          kind: "pay",
                          amount: planned.amount,
                          day: String(f.get("day")),
                          allocations: [{ id: o.id, amount: planned.amount }],
                        },
                        paymentId,
                        ctx.now,
                        ctx.d.report,
                        undefined,
                        ctx.plan,
                      );
                      update({ ...ctx, ledger });
                      say("");
                    } catch {
                      say(
                        "Check this payment against previous entries in Payment Guardian.",
                      );
                      return;
                    }
                }
                if (!demo && v)
                  persist({
                    payment: {
                      report: v.reportKey,
                      id: planned.id,
                      amount: planned.amount,
                      day: String(f.get("day")),
                    },
                  });
                setRecord({
                  payment: paymentId,
                  obligation,
                  day: String(f.get("day")),
                  ref: String(f.get("reference")),
                });
              }}
            >
              <label>
                Payment date
                <input
                  type="date"
                  required
                  name="day"
                  max={v?.asOf}
                  defaultValue={v?.asOf}
                />
              </label>
              <label>
                Reference suffix only (optional)
                <input
                  name="reference"
                  maxLength={4}
                  pattern="[A-Za-z0-9]{1,4}"
                />
              </label>
              <label>
                <input required type="checkbox" /> I confirm this{" "}
                {demo ? "simulated" : "user-reported"} payment
              </label>
              <button>Record payment</button>
            </form>
          ) : (
            <>
              <p>
                User reported · {record.day} {record.ref && "••••" + record.ref}{" "}
                · Awaiting independent confirmation
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!demo && v)
                    persist({
                      payment: {
                        report: v.reportKey,
                        id: planned.id,
                        amount: planned.amount,
                        day: record.day,
                        balance: rupeesToPaise(
                          String(new FormData(e.currentTarget).get("balance")),
                        ),
                      },
                    });
                  setRecord({
                    ...record,
                    lender: false,
                    observed: false,
                    reviewed: false,
                    balance: rupeesToPaise(
                      String(new FormData(e.currentTarget).get("balance")),
                    ),
                  });
                }}
              >
                <label>
                  Balance shown by lender (₹)
                  <input
                    name="balance"
                    type="number"
                    step=".01"
                    min="0"
                    max="1000000000"
                    required
                  />
                </label>
                <button>Record lender balance</button>
              </form>
              {record.balance != null && (
                <p>
                  {record.lender
                    ? "Synthetic lender observation"
                    : "User-entered lender balance"}{" "}
                  {money(record.balance)} · Unverified
                </p>
              )}
              {index === 6 &&
              planned.amount === 200000 &&
              record.day === v?.asOf ? (
                <>
                  <button
                    onClick={() =>
                      setRecord({ ...record, lender: true, balance: 0 })
                    }
                  >
                    View synthetic lender update
                  </button>
                  {record.lender && record.balance === 0 && (
                    <button
                      onClick={() => setRecord({ ...record, observed: true })}
                    >
                      Load later synthetic report
                    </button>
                  )}
                  {record.observed && (
                    <>
                      <p>
                        31 Jan 2027 sample · Balance ₹2,000 → ₹0 · Usage 40% →
                        0% · Score 652 → 652. Independent payment confirmation
                        remains unavailable.
                      </p>
                      <button
                        onClick={() => setRecord({ ...record, reviewed: true })}
                      >
                        {record.reviewed
                          ? "Comparison reviewed"
                          : "Confirm comparison review"}
                      </button>
                    </>
                  )}
                </>
              ) : (
                cta("Compare saved reports", "reports")
              )}
              <p>
                Lender updates can appear later on a bureau report. A balance
                change alone does not prove a payment.
              </p>
            </>
          )}
        </>
      )}
    </article>
  );
  const simulator = (
    <article>
      <h2>What if I repay more?</h2>
      <label>
        Account
        <select
          value={card?.id ?? ""}
          onChange={(e) => {
            pick(e.target.value);
            input("");
            save("");
          }}
        >
          {v?.accounts.map((x, i) => (
            <option key={x.id} value={x.id}>
              {i + 1}. {x.name}
            </option>
          ))}
        </select>
      </label>
      {card?.balance == null ? (
        <p>Add a known balance to preview a payment.</p>
      ) : (
        <>
          <label>
            Additional principal (₹)
            <input
              type="number"
              step=".01"
              min="0"
              max={paiseToRupees(card.balance)}
              placeholder={recommended ? paiseToRupees(recommended) : "0"}
              value={raw}
              onChange={(e) => input(e.target.value)}
            />
          </label>
          <input
            type="range"
            aria-label="Principal payment"
            min={0}
            max={card.balance}
            step={1}
            value={Math.max(0, amount)}
            onChange={(e) => input(paiseToRupees(+e.target.value))}
          />
          <div className="cpRow">
            {[...new Set([0, 50000, 100000, recommended])]
              .filter((n) => n <= card.balance!)
              .map((n) => (
                <button key={n} onClick={() => input(paiseToRupees(n))}>
                  {n ? money(n) : "Reset"}
                </button>
              ))}
          </div>
          {result ? (
            <div aria-live="polite">
              <h3>
                {money(card.balance)} → {money(result.left)}
              </h3>
              <p>
                Card usage {pct(result.before)} → {pct(result.after)} ·
                Reduction {money(amount)}
              </p>
              <p>
                {available === null
                  ? "Affordability unknown"
                  : amount > available
                    ? "Exceeds available budget"
                    : "Remaining extra budget " +
                      money(available - amount)}{" "}
                · Principal only, excluding fees, interest and future purchases.
                No score prediction.
              </p>
            </div>
          ) : (
            <p role="alert">
              Choose an amount from zero to the balance, with up to two decimal
              places.
            </p>
          )}
          <button
            disabled={!result || amount === 0}
            onClick={() => save(raw || "0")}
          >
            Save scenario in this tab
          </button>
          {saved && (
            <button onClick={() => input(saved)}>Restore ₹{saved}</button>
          )}
          {result?.fits &&
          available !== null &&
          amount <= available &&
          !record ? (
            <button
              className="cpAction"
              onClick={() => {
                plan({ id: card.id, amount });
                if (!demo && v)
                  persist({
                    payment: { report: v.reportKey, id: card.id, amount },
                  });
                go("track");
              }}
            >
              Add to improvement plan
            </button>
          ) : (
            <p>
              {record
                ? "Review the existing record before planning again."
                : "Enter a positive payment within the monthly budget for an active account."}
            </p>
          )}
          {cta("Open payment tracker", "track")}
        </>
      )}
    </article>
  );
  const guardian = ctx ? (
    <Guardian
      key={screen}
      initialClock={ctx.now}
      initialTab={screen === "protect" ? "Disputes" : "Calendar"}
      r={ctx.d.report}
      profile={ctx.d.profile}
      day={ctx.d.asOf}
      demo
      state={ctx.ledger}
      plan={ctx.plan}
      set={(ledger) => update({ ...ctx, ledger })}
    />
  ) : (
    <p>
      {demo
        ? "Preparing example…"
        : "Open your saved report to use Payment Guardian and disputes."}
    </p>
  );
  const targetForm = (
    <label>
      Personal score target (optional)
      <input
        type="number"
        value={target}
        min={v?.low ?? 1}
        max={v?.high ?? 9999}
        onChange={(e) => setTarget(e.target.value)}
      />
      A goal, never a predicted result.
    </label>
  );
  const editor =
    demo && ctx ? (
      <details>
        <summary>Edit example finances</summary>
        <form
          key={ctx.version}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const changes: BudgetEdit = {};
            for (const k of [
              "monthlyNetIncomePaise",
              "essentialExpensesPaise",
              "discretionaryExpensesPaise",
              "emergencyReserveContributionPaise",
            ] as const) {
              const value = String(f.get(k));
              changes[k] = value ? rupeesToPaise(value) : null;
            }
            onBudget(changes);
            say("Example budget updated. Recheck your repayment preview.");
          }}
        >
          <p>
            Use fictional amounts in rupees. Leave unknown values blank.
            Required payments come from your accounts.
          </p>
          {(
            [
              "monthlyNetIncomePaise",
              "essentialExpensesPaise",
              "discretionaryExpensesPaise",
              "emergencyReserveContributionPaise",
            ] as const
          ).map((k, i) => {
            const n = ctx.d.profile[k];
            return (
              <label key={k}>
                {
                  [
                    "Monthly income",
                    "Essential expenses",
                    "Other spending",
                    "Reserve contribution",
                  ][i]
                }
                <input
                  type="number"
                  name={k}
                  min="0"
                  max="100000000"
                  step=".01"
                  defaultValue={n != null ? paiseToRupees(n) : ""}
                />
              </label>
            );
          })}
          {planned ||
          ctx.plan ||
          ctx.ledger?.revision !== ctx.ledger?.obligations.length ? (
            <p>
              Switch to a fresh sample to edit inputs without losing existing
              records.
            </p>
          ) : (
            <button>Apply example budget</button>
          )}
        </form>
      </details>
    ) : null;
  const sketch = (
    <>
      <p>Self-entered estimate · separate from credit reports</p>
      <div className="cpRow">
        <b>Score {p.score || "unknown"}</b>
        <span>
          {p.bureau} {p.date}
        </span>
      </div>
      {p.debts.map((d, i) => (
        <p key={i}>
          {d.kind} {i + 1} · Balance {d.balance ? "₹" + d.balance : "unknown"}{" "}
          {d.kind === "Card" && +d.limit > 0 && d.balance
            ? " · " + pct((100 * +d.balance) / +d.limit) + " used"
            : ""}{" "}
          · Due {d.due || "unknown"} · Overdue{" "}
          {d.late ? "₹" + d.late : "unknown"}
        </p>
      ))}
      <p>
        Monthly remainder {money(cash(p))} · Extra budget{" "}
        {money(limit(cash(p), p.cap))}
      </p>
    </>
  );
  const setup = (
    <FinnyOnboarding
      draft={draft}
      wishes={wishes}
      today={today}
      demo={demo}
      view={v}
      nextTitle={nextTitle}
      editor={editor}
      onChange={change}
      onComplete={(finalProfile) => {
        persist(finalProfile);
        go("dashboard");
      }}
      onExit={() => go("dashboard")}
    />
  );
  const tasks: [string, boolean, string][] = [];
  if (
    (!v && p.debts.some((d) => d.due)) ||
    (v && !unsafe && v.accounts.some((x) => x.due))
  )
    tasks.push(["Check payment dates · 15 sec", week, "journey"]);
  if (v) tasks.push(["Review account details · 30 sec", reviewed, "credit"]);
  if (v?.budget || (!v && cash(p) != null))
    tasks.push(["Review monthly budget · 1 min", month, "journey"]);
  const done = tasks.filter((t) => t[1]).length;
  const missions = tasks.length > 0 && (
    <article>
      <div className="cpRow">
        <h2>Today</h2>
        <span>
          {done} of {tasks.length} reviewed
        </span>
      </div>
      <progress
        value={done}
        max={tasks.length}
        aria-label="Reviews completed"
      />
      {tasks.map(([label, checked, id]) => (
        <button key={label} className="cpLine" onClick={() => go(id)}>
          {label}
          {checked ? <CheckCircle2 /> : <ArrowRight />}
        </button>
      ))}
    </article>
  );
  const actions = (
    <article>
      <h2>Today’s actions</h2>
      <p>{nextTitle}</p>
      {cta("Start next move", next)}
      {planned && (
        <button onClick={() => go("track")}>
          Planned · {money(planned.amount)}
        </button>
      )}
      {ctx && available !== null && !ctx.plan && (
        <button
          onClick={() => {
            try {
              update({ ...ctx, plan: activate(ctx, available) });
              say("");
            } catch {
              say("Plan unavailable. Check account terms in Advanced Tools.");
            }
          }}
        >
          Activate 90-day sample plan · extra budget {money(available)}
        </button>
      )}
      {ctx?.plan && (
        <Board
          b={ctx.plan}
          day={ctx.d.asOf}
          send={(cmd) => {
            try {
              update({
                ...ctx,
                plan: apply(ctx.plan!, cmd, crypto.randomUUID(), ctx.now),
              });
              say("");
            } catch {
              say("Check the action date, amount and required evidence.");
            }
          }}
        />
      )}
      {!demo && cta("Manage saved plans", "reports")}
    </article>
  );
  const advanced = (
    <article>
      <h2>Choose an analysis</h2>
      <p>
        Independent examples here use separate inputs. Educational points are
        unrelated to bureau scores.
      </p>
      {[
        ["Credit reports", "reports"],
        ...(demo || v
          ? [
              ["Payment simulator", "financial-workspace"],
              ["Repayment plans", "repayment"],
            ]
          : []),
        ["Points exercise", "model"],
        ["Point trends", "trends"],
        ["Coach questions", "insights"],
        ...(demo
          ? [
              ["Monthly finances", "profiles"],
              ["Practice coach", "practice-coach"],
            ]
          : []),
      ].map(([title, id]) => (
        <button className="cpLine" key={id} onClick={() => go(id)}>
          <span>
            {title}
            <small>
              {
                (
                  {
                    reports:
                      "Review entries, supporting evidence and saved reports.",
                    "financial-workspace":
                      "Compare prepayment, balance transfers and consolidation scenarios.",
                    repayment:
                      "Compare payoff strategies, check loan readiness and stress-test a budget.",
                    model:
                      "Try hypothetical point changes without affecting a real score.",
                    trends:
                      "Inspect the timeline from your educational exercise.",
                    insights: "Draft a question for the independent example.",
                    profiles:
                      "Choose a sample household or estimate an instalment.",
                    "practice-coach":
                      "Explore an independent dispute and plan example.",
                  } as Record<string, string>
                )[id]
              }
            </small>
          </span>
          <ArrowUpRight size={16} />
        </button>
      ))}
    </article>
  );
  const pages: Record<string, React.ReactNode> = {
    dashboard: (
      <>
        {summary}
        {metrics}
        {!v && ready && <article>{sketch}</article>}
        {missions}
        <div className="cpSteps">
          <button onClick={() => go("calendar")}>Upcoming payments</button>
          <button onClick={() => go("history")}>Score history</button>
          <button onClick={() => go("journey")}>Weekly review</button>
          <button onClick={() => go("coach")}>Ask about my credit</button>
        </div>
        <div className="cpGrid">
          {factors}
          {timeline}
        </div>
      </>
    ),
    credit: (
      <>
        {summary}
        {accountList}
        {history}
        {factors}
      </>
    ),
    history,
    improve: (
      <>
        {summary}
        {actions}
        {timeline}
        {cta("Try a payment amount", "repay")}
        {cta("Set a target", "settings")}
      </>
    ),
    money: (
      <>
        {metrics}
        <article>
          <h2>Monthly budget</h2>
          {!v && ready && (
            <>
              {sketch}
              {cta("Update my figures", "setup")}
            </>
          )}
          {v?.budget && v.budget.income > 0 && (
            <>
              <p>
                Expenses, reserve and required payments compared with monthly
                income
              </p>
              <progress
                aria-label="Committed income"
                value={v.budget.income - v.budget.net}
                max={Math.max(v.budget.income, v.budget.income - v.budget.net)}
              />
            </>
          )}
          {[
            ["Income", v?.budget?.income],
            ["Essentials", v?.essential],
            ["Other spending", v?.discretionary],
            ["Reserve", v?.reserve],
            ["Required debt payments", v?.budget?.required],
            ["Extra repayment budget", available],
          ].map(([k, n]) => (
            <div className="cpLine" key={k}>
              {k}
              <strong>{money(n as number | null)}</strong>
            </div>
          ))}
          {short && (
            <p>Shortfall {money(-net)}. No extra payment fits this budget.</p>
          )}
          {demo ? editor : cta("Update inputs", "reports")}
          {cta("Payment Guardian", "calendar")}
          {cta("Payment records", "track")}
        </article>
        {accountList}
        {simulator}
      </>
    ),
    repay: simulator,
    track: tracker,
    calendar: (
      <article>
        <h2>Upcoming payments</h2>
        <p>
          Report dates and amounts are a snapshot. Review the Guardian calendar
          for later payment records.
        </p>
        {!notices.some((n) => n[1] === "calendar") && (
          <p>No scheduled payments found. Check account dates.</p>
        )}
        {notices
          .filter((n) => n[1] === "calendar")
          .map(([t], i) => (
            <p key={i}>{t}</p>
          ))}
        {guardian}
        {!demo && cta("Open saved report", "reports")}
      </article>
    ),
    protect: (
      <article>
        <h2>Fix credit report errors</h2>
        <p>
          Compare account statements before opening a case. Only challenge
          incorrect entries. Review the draft and submit it yourself through an
          official channel.
        </p>
        {guardian}
        {!demo && cta("Open saved report", "reports")}
      </article>
    ),
    alerts: (
      <article>
        {!demo && <Advice />}
        <h2>In-app reminders</h2>
        <p>
          Based on reported amounts. Confirm outstanding dues with your lender
          before acting.
        </p>
        {!notices.length && <p>No reminders due.</p>}
        {notices.map(([t, id], i) => (
          <div className="cpRow" key={i}>
            <button onClick={() => go(id)}>{t}</button>
            <button
              onClick={() =>
                mark(
                  read.includes(t) ? read.filter((x) => x !== t) : [...read, t],
                )
              }
            >
              {read.includes(t) ? "Mark unread" : "Mark read"}
            </button>
          </div>
        ))}
        <button onClick={() => mark(notices.map((n) => n[0]))}>
          Mark all as read
        </button>
        {cta("Preferences", "settings")}
      </article>
    ),
    journey: (
      <>
        {timeline}
        <article>
          <h2>Milestones</h2>
          {[
            ready && "First Step",
            v?.comparison?.lower && "Lower reported balance",
            p.checks >= 2 && "Consistent Planner",
            v?.budget && "Budget Builder",
            v?.previous &&
              v.score != null &&
              v.previous.score < v.score &&
              "Credit Milestone",
            target &&
              v?.score != null &&
              v.score >= +target &&
              "Personal target reached",
            reviewed && "Report reviewed",
            planned && "Payment budget created",
            record?.reviewed && "Synthetic report comparison complete",
          ]
            .filter(Boolean)
            .join(" · ") || "Review a report to earn your first milestone."}
          <p>Progress here never changes your bureau score.</p>
        </article>
        <article>
          <h2>Weekly and monthly reviews</h2>
          {notices
            .filter((n) => n[1] === "calendar")
            .map(([name], i) => (
              <p key={i}>{name}</p>
            ))}
          {v?.budget && (
            <p>
              Income {money(v.budget.income)} · Expenses and reserve{" "}
              {money(v.budget.costs)} · Required {money(v.budget.required)}
            </p>
          )}
          <p>
            {done} of {tasks.length} reviews complete ·{" "}
            {openDues?.length ??
              v?.accounts.filter((a) => a.due && a.due >= today).length ??
              "Unknown"}{" "}
            upcoming obligations
          </p>
          {v ? (
            <>
              {metrics}
              {v.comparison && (
                <table className="cpCompare">
                  <caption>
                    Same bureau · {v.comparison.date} to {v.date}
                  </caption>
                  <thead>
                    <tr>
                      <th>Metric</th>
                      <th>Earlier</th>
                      <th>Latest</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th>Score</th>
                      <td>{v.previous?.score ?? "—"}</td>
                      <td>{v.score ?? "—"}</td>
                    </tr>
                    {v.metrics.slice(0, 3).map((m, i) => (
                      <tr key={m.name}>
                        <th>{m.name}</th>
                        <td>{v.comparison?.values[i]}</td>
                        <td>{m.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          ) : (
            sketch
          )}
          {ready && (
            <details>
              <summary>Your first 30 days · Day {day}</summary>
              {[
                [1, "Personal plan", "setup"],
                [2, "Credit factors", "credit"],
                [3, "Budget", "money"],
                [5, "Compare repayments", "repay"],
                [7, "Weekly check", "journey"],
                [10, "Payment dates", "calendar"],
                [14, "Review actions", "improve"],
                [21, "Reassess budget", "money"],
                [30, "Compare reports", "history"],
              ].map(([n, title, id]) =>
                id === "repay" && !recommended ? null : (
                  <button
                    className="cpLine"
                    key={n}
                    onClick={() => go(String(id))}
                  >
                    Day {n} · {title}
                  </button>
                ),
              )}
            </details>
          )}
          <p>
            {nextTitle} ·{" "}
            {v?.progress ?? "No earlier comparable usage observation."}
          </p>
          <p>
            Next weekly check{" "}
            {today
              ? dayPlus(p.weekly || p.start || today, p.weekly ? 7 : 6)
              : "after adding a report"}
          </p>
          <button
            disabled={!week && !notices.some((n) => n[1] === "calendar")}
            aria-pressed={week}
            onClick={() =>
              persist({
                weekly: week ? "" : today,
                checks: Math.max(0, p.checks + (week ? -1 : 1)),
              })
            }
          >
            {week ? "Reopen weekly review" : "I reviewed upcoming payments"}
          </button>
          <button
            disabled={!month && !(v ? v.budget : cash(p) != null)}
            aria-pressed={month}
            onClick={() => persist({ monthly: month ? "" : today })}
          >
            {month ? "Reopen monthly review" : "I reviewed my monthly budget"}
          </button>
        </article>
      </>
    ),
    settings: (
      <article>
        <h2>Profile and preferences</h2>
        {cta("Edit onboarding", "setup")}
        {targetForm}
        <button
          onClick={() => {
            if (!root.current?.querySelector("input:invalid"))
              persist({ target });
          }}
        >
          Save target
        </button>
        <button onClick={() => theme(!dark)}>
          {dark ? "Use light theme" : "Use dark theme"}
        </button>
        <label>
          <input
            type="checkbox"
            checked={!muted}
            onChange={() => mute(!muted)}
          />{" "}
          Weekly reminders in this tab
        </label>
        <p>
          Profile previews and notes reset on reload or profile change. Manage
          saved records through Credit reports. AI assistance requires consent
          in supported chats.
        </p>
        {cta("Manage reports", "reports")}
      </article>
    ),
    setup,
    advanced,
    coach: (
      <article>
        <h2>
          Ask about{" "}
          {over ? "overdue payments" : short ? "the shortfall" : "your credit"}
        </h2>
        <p>
          {nextTitle}. Try “
          {short
            ? "Review cash flow shortfall"
            : over
              ? "Show upcoming payments"
              : "Explain utilization"}
          ”.
        </p>
        {!demo && cta("Ask about a saved report", "reports")}
      </article>
    ),
  };
  return (
    <div ref={root} className="cp" hidden={!Object.hasOwn(pages, screen)}>
      <div className="cpRow cpSource">
        {demo ? (
          <label>
            Synthetic profile{" "}
            <select
              aria-label="Active sample profile"
              value={index}
              onChange={(e) => select(+e.target.value)}
            >
              {profiles.map((x, i) => (
                <option key={x} value={i}>
                  {x}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <span>{v?.source ?? "No report loaded"}</span>
        )}
        <span>
          {demo ? "Sample date " : "As of "}
          {today ?? "unknown"} {wish && " · " + wish}
        </span>
        {screen === "dashboard" && (
          <button onClick={() => go("setup")}>
            {ready ? "Edit setup" : "Get started"}
          </button>
        )}
      </div>
      {sync && <p role="status">{sync}</p>}
      {issue && <p role="alert">{issue}</p>}
      <motion.div
        className="cpStack"
        key={screen}
        initial={!ctx || reduceMotion ? false : { y: 5 }}
        animate={{ y: 0 }}
        transition={{ duration: 0.16 }}
      >
        {pages[screen]}
        {ctx &&
          [
            "dashboard",
            "credit",
            "money",
            "repay",
            "improve",
            "calendar",
          ].includes(screen) && (
            <CoachLink
              label="Ask the coach about this"
              topic={{
                message:
                  (
                    {
                      credit: "Explain my credit report",
                      money: "Can I afford another EMI?",
                      repay: "Compare repayment options",
                      calendar: "Which payment should I prioritize?",
                    } as Record<string, string>
                  )[screen] ?? "What should I focus on this month?",
              }}
            />
          )}
      </motion.div>
      {ctx && (coachUsed || screen === "coach") && (
        <div hidden={screen !== "coach"}>
          <FinancialCoach
            key={JSON.stringify(edit)}
            companion
            local={ctx}
            onChange={update}
          />
        </div>
      )}
    </div>
  );
}

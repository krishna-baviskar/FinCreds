import { useState, useSyncExternalStore, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  TrendingUp,
  Wallet,
  Landmark,
  LifeBuoy,
  Layers,
  ChevronRight,
} from "lucide-react";
import { BudgetCheck } from "./BudgetCheck";
import type { Overview } from "./overview";
import {
  ArrowRight,
  FileText,
  Calculator,
  MessagesSquare,
  ChartNoAxesCombined,
} from "lucide-react";

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}
const goals = [
  {
    key: "credit",
    title: "Improve my credit score",
    icon: TrendingUp,
    metric: 2,
    step: "Check credit use and account history",
    hint: "Compare reported limits and balances with your statements. Look for missing or incorrect payments.",
    cta: "Check accounts",
    tool: 0,
  },
  {
    key: "debt",
    title: "Become debt-free",
    icon: Layers,
    metric: 0,
    step: "Compare two repayment plans",
    hint: "Start with the required payments. Compare payoff dates and total interest before changing the amount.",
    cta: "Compare payoff dates",
    tool: 2,
  },
  {
    key: "budget",
    title: "Manage monthly expenses",
    icon: Wallet,
    metric: 3,
    step: "See what remains after bills",
    hint: "Check income against expenses and required payments. Try the slider to see how an extra payment changes the balance.",
    cta: "Check my budget",
    tool: 1,
  },
  {
    key: "loan",
    title: "Prepare for a loan",
    icon: Landmark,
    metric: 3,
    step: "Test a new monthly payment",
    hint: "Try a possible instalment in the budget below. This estimates monthly cash flow only, not loan eligibility.",
    cta: "Test an instalment",
    tool: 1,
  },
  {
    key: "recover",
    title: "Recover from financial difficulties",
    icon: LifeBuoy,
    metric: 1,
    step: "Identify overdue accounts",
    hint: "Check which payments are still outstanding against your statements. Then review the monthly shortfall or remainder.",
    cta: "Review balances",
    tool: 0,
  },
];
export function DashboardGuide({
  accountId,
  overview,
  profile,
  navigate,
}: {
  accountId?: string;
  overview: Overview;
  profile?: string;
  navigate: (title: string, id: string) => void;
}) {
  const demo = !!profile;
  const data = overview && overview !== "unavailable" ? overview : null;

  const storageKey = "fincreds:focus:" + (demo ? "demo" : accountId);
  const [override, setChoice] = useState<string>();
  const [editing, setEditing] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const reduced = useReducedMotion();
  const stored = useSyncExternalStore(
    subscribe,
    () => {
      try {
        return localStorage.getItem(storageKey) ?? "";
      } catch {
        return "";
      }
    },
    () => null,
  );
  const choice = override ?? stored;
  const goal = goals.find((g) => g.key === choice);
  const picking = (!goal && choice !== "overview") || editing;
  function choose(key: string) {
    setChoice(key);
    setEditing(false);
    try {
      localStorage.setItem(storageKey, key);
    } catch {}
    requestAnimationFrame(() => heading.current?.focus());
  }
  const reports = () => navigate("Credit reports", "reports");
  const review = () => (demo ? navigate("Profiles", "profiles") : reports());
  const next = data?.attention === "compare";
  const action =
    overview === "unavailable"
      ? [
          "Check your saved reports",
          "We could not load your latest figures. Open report history to check your records before adding another report.",
          "Open report history",
        ]
      : !data
        ? [
            "Start with your credit report",
            "Enter the accounts from your latest report. You can review each entry before saving. Add monthly income and expenses to see what remains after bills.",
            "Add my first report",
          ]
        : data.attention === "check"
          ? [
              "Check the report details",
              "Some of the information needs review. Check the dates and account details before using these numbers.",
              "Review details",
            ]
          : data.attention === "overdue"
            ? [
                "Check the overdue balance",
                "The report lists an overdue amount. Compare it with the latest statement to see if it is still outstanding.",
                "See the breakdown",
              ]
            : data.attention === "incomplete"
              ? [
                  "Complete the monthly picture",
                  "Check for missing account terms, income or expenses. A monthly remainder needs complete inputs.",
                  "Review missing details",
                ]
              : data.attention === "shortfall"
                ? [
                    "Review the monthly shortfall",
                    "Recorded expenses, reserves and debt payments exceed the monthly income entered. Check what is included.",
                    "See the breakdown",
                  ]
                : [
                    "Compare repayment options",
                    "See how payment amounts change the time and interest needed to repay debt. No money moves here.",
                    "Compare plans",
                  ];
  const paths = [
    {
      icon: FileText,
      title: demo ? "Explore a report" : "Review my report",
      hint: demo
        ? "Practice checking account entries."
        : "Check balances or compare past reports.",
      go: reports,
    },
    {
      icon: Calculator,
      title: "Try a payment",
      hint: "See what changes before committing.",
      go: () => navigate("Simulator", "financial-workspace"),
    },
    {
      icon: ChartNoAxesCombined,
      title: "Compare plans",
      hint: "Compare payoff dates and interest.",
      go: () => navigate("Repayment", "repayment"),
    },
    {
      icon: MessagesSquare,
      title: "Ask a question",
      hint: demo
        ? "Try the sample financial coach."
        : "Ask about a points exercise.",
      go: () =>
        navigate(
          demo ? "Financial coach" : "Insights",
          demo ? "practice-coach" : "insights",
        ),
    },
  ];

  const ready =
    goal &&
    data &&
    data.attention !== "check" &&
    (goal.tool !== 1 || data.budget);
  const start = () => {
    if (!ready) return next ? paths[2].go() : review();
    if (goal.tool === 1) {
      document.getElementById("extraPayment")?.focus();
      return;
    }
    if (goal.tool === 0) return review();
    paths[goal.tool].go();
  };
  const metrics = data?.metrics.slice() ?? [];
  if (goal && data) metrics.unshift(...metrics.splice(goal.metric, 1));
  return (
    <details
      inert={stored === null}
      className="guide"
      aria-label="Your financial overview"
    >
      <summary>Budget check and advanced shortcuts</summary>
      {picking && (
        <div className="focusPicker">
          <div className="focusArt">
            <h2 ref={heading} tabIndex={-1}>
              Choose a shortcut
            </h2>
            <p>Pick a goal to see where to start. You can change it anytime.</p>
          </div>
          <div className="focusOptions">
            {goals.map(({ key, title, icon: Icon }) => (
              <button
                key={key}
                aria-pressed={key === choice}
                onClick={() => choose(key)}
              >
                <Icon size={21} />
                {title}
                <ChevronRight size={18} />
              </button>
            ))}
            <button className="focusSkip" onClick={() => choose("overview")}>
              {goal ? "Clear goal" : "Just show my overview"}
            </button>
          </div>
        </div>
      )}
      {!picking && (
        <div className="focusBar">
          <button
            onClick={() => {
              setEditing(true);
              requestAnimationFrame(() => heading.current?.focus());
            }}
          >
            Change goal
          </button>
        </div>
      )}
      <div className="guideHero">
        <motion.div
          key={choice}
          initial={stored === null || reduced ? false : { opacity: 0.6, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <span className="guideLabel">
            {goal?.title ?? "Report checklist"}
          </span>
          <h2 tabIndex={-1} ref={picking ? undefined : heading}>
            {ready ? goal.step : action[0]}
          </h2>
          <p>{ready ? goal.hint : action[1]}</p>
          {goal && !data && <p>Then you can {goal.step.toLowerCase()}.</p>}
          {ready && data.attention === "overdue" && (
            <p className="focusAlert">
              Overdue balance reported.{" "}
              <button onClick={review}>See the breakdown</button>
            </p>
          )}
          {data?.progress && <p className="guideProgress">{data.progress}</p>}
          <button className="guideStart" onClick={start}>
            {ready
              ? goal.cta
              : data && !demo && !next
                ? "Review saved reports"
                : action[2]}
            <ArrowRight size={17} />
          </button>
        </motion.div>
        {data ? (
          <div className="guideFacts">
            <div className="guideLine">
              <strong>{demo ? "Sample / " + profile : data.bureau}</strong>{" "}
              <span>{data.date ?? "Undated report"}</span>
            </div>
            <dl>
              {metrics.map((m) => (
                <div key={m.name}>
                  <dt>{m.name}</dt>
                  <dd>
                    {m.value}
                    {m.name === "Credit used" && m.value !== "Unavailable" && (
                      <small> of limit</small>
                    )}
                  </dd>
                  {m.status === "partial" && <small>Partial data</small>}
                </div>
              ))}
            </dl>
            <p>
              Monthly figures include entered expenses, reserve contributions
              and required payments.{" "}
              {demo
                ? "Advanced labs use separate examples."
                : "Figures reflect saved inputs, not live balances."}
            </p>
          </div>
        ) : (
          <ol>
            {[
              "Enter account balances and due dates",
              "Review and confirm your report",
              "Add monthly finances to compare plans",
            ].map((v, i) => (
              <li key={v}>
                <b>{i + 1}</b>
                {v}
              </li>
            ))}
          </ol>
        )}
      </div>
      <h2 className="guideTitle">Advanced shortcuts</h2>
      <div className="guidePaths">
        {paths.map(({ title, icon: Icon, hint, go }, i) => {
          const locked = !demo && !data && (i === 1 || i === 2);
          return (
            <button key={title} onClick={locked ? reports : go}>
              <Icon size={21} />
              <strong>{title}</strong>
              <span>{locked ? "Open reports to get started." : hint}</span>
              <ArrowRight size={16} />
            </button>
          );
        })}
      </div>
      {!data && (
        <p className="guideTip">
          Prefer to explore first?{" "}
          <button onClick={() => navigate("Scenario lab", "model")}>
            Try a hypothetical credit scenario
          </button>
        </p>
      )}
      {data && <BudgetCheck data={data} key={profile ?? data.date} />}{" "}
    </details>
  );
}

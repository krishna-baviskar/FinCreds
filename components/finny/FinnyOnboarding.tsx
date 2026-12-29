"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { motion } from "motion/react";
import { useFinnyReducedMotion } from "./useFinnyReducedMotion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  CreditCard,
  Home,
  Info,
  Landmark,
  ShieldCheck,
  Sprout,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { cash, emptyDebt, limit, type Profile } from "@/lib/engagement";
import { formatINR, paiseToRupees, rupeesToPaise } from "@/lib/domain/money";
import type { View } from "../companion-model";
import { FinnyMascot } from "./FinnyMascot";
import { FINNY_GOAL_REACTIONS, greetName, type FinnyMood } from "./finny-types";
import "./finny.css";

export const TOTAL_ONBOARDING_STEPS = 9;

const GOAL_ICONS = [
  TrendingUp,
  AlertCircle,
  Wallet,
  Home,
  Landmark,
  Sprout,
  ShieldCheck,
  CheckCircle2,
];

const HELP_TIPS: Record<string, { label: string; text: string }> = {
  usage: {
    label: "What is credit used?",
    text: "Credit used compares your card balance with its total credit limit. For example, ₹2,000 used on a ₹5,000 limit is 40%.",
  },
  overdue: {
    label: "What is overdue?",
    text: "Overdue is an amount that is already past its due date. Checking it against your latest statement helps confirm whether it is still unpaid.",
  },
  minimum: {
    label: "What is minimum due?",
    text: "The minimum due or EMI is the required amount to keep an account current. Paying only the minimum on a card still accrues interest on the remaining balance.",
  },
};

const formatRupees = (paise?: number | null) =>
  paise == null ? "Unavailable" : formatINR(paise).replace(/\.00$/, "");

const parseRupeesOrNull = (raw: string): number | null => {
  const clean = raw.trim();
  if (!clean || !/^\d{1,10}(\.\d{1,2})?$/.test(clean)) return null;
  return rupeesToPaise(clean);
};

interface FinnyOnboardingProps {
  downloadFlow?: boolean;
  readOnly?: boolean;
  draft: Profile;
  wishes: readonly string[];
  today: string;
  demo: boolean;
  view: View | null;
  nextTitle: string;
  editor?: React.ReactNode;
  onChange: (part: Partial<Profile>) => void;
  onComplete: (finalProfile: Profile) => void;
  onExit: () => void;
}

export function FinnyOnboarding({
  draft,
  wishes,
  today,
  demo,
  view,
  downloadFlow = false,
  readOnly = false,
  nextTitle,
  editor,
  onChange,
  onComplete,
  onExit,
}: FinnyOnboardingProps) {
  const [step, setStep] = useState(0);
  const [helpTopic, setHelpTopic] = useState<string | null>(null);
  const [goalReacting, setGoalReacting] = useState(false);
  const [error, setError] = useState("");
  const headingRef = useRef<HTMLHeadingElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const goalTimerRef = useRef<number | null>(null);
  const systemReduced = useFinnyReducedMotion();

  const companionPrefs = draft.companion ?? {};
  const reduceAnimations = Boolean(
    systemReduced || companionPrefs.reduceAnimations,
  );
  const textOnly = Boolean(companionPrefs.textOnly);
  const accessory = companionPrefs.accessory ?? "scarf-lavender";
  const backdrop = companionPrefs.backdrop ?? "none";

  const userName = greetName(draft.preferredName);
  const nameSuffix = userName ? `, ${userName}` : "";

  useEffect(() => {
    return () => {
      if (goalTimerRef.current) window.clearTimeout(goalTimerRef.current);
    };
  }, []);

  const prevStepRef = useRef(step);
  useEffect(() => {
    const main = document.getElementById("dashboard");
    main?.scrollTo({ top: 0 });
    if (prevStepRef.current === step) return;
    prevStepRef.current = step;
    const frame = requestAnimationFrame(() => {
      headingRef.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [step]);

  function goToStep(nextStep: number) {
    setError("");
    setStep(nextStep);
  }

  function patchCompanion(part: Partial<NonNullable<Profile["companion"]>>) {
    onChange({
      companion: {
        ...companionPrefs,
        ...part,
      },
    });
  }

  function toggleGoal(goalIdx: number) {
    const exists = draft.goals.includes(goalIdx);
    const nextGoals = exists
      ? draft.goals.filter((g) => g !== goalIdx)
      : [...draft.goals, goalIdx];
    onChange({ goals: nextGoals });
    if (!exists && !reduceAnimations) {
      setGoalReacting(true);
      if (goalTimerRef.current) window.clearTimeout(goalTimerRef.current);
      goalTimerRef.current = window.setTimeout(
        () => setGoalReacting(false),
        780,
      );
    }
  }

  // Real derived values — never fabricated.
  const currentScoreValue = view
    ? view.score
    : draft.scoreUnknown || !draft.score
      ? null
      : Number(draft.score);

  const sliderMin = view?.low ?? 300;
  const sliderMax = view?.high ?? 900;
  const scoreSliderValue =
    currentScoreValue != null &&
    currentScoreValue >= sliderMin &&
    currentScoreValue <= sliderMax
      ? currentScoreValue
      : 650;

  // Live credit card preview derived from verified report or first card entry
  const previewCard = useMemo(() => {
    if (view) {
      const card =
        view.accounts.find((a) => a.limit != null && a.limit > 0) ??
        view.accounts[0];
      if (!card) return null;
      const usage =
        card.balance != null && card.limit != null && card.limit > 0
          ? Number(((card.balance / card.limit) * 100).toFixed(1))
          : null;
      return {
        label: card.name || "Credit card",
        balance: card.balance,
        limit: card.limit,
        usage,
        source: "From report",
      };
    }
    const card = draft.debts.find((d) => d.kind === "Card");
    if (!card) return null;
    const balance = parseRupeesOrNull(card.balance);
    const cardLimit = parseRupeesOrNull(card.limit);
    const usage =
      balance != null && cardLimit != null && cardLimit > 0
        ? Number(((balance / cardLimit) * 100).toFixed(1))
        : null;
    return {
      label: "Credit card",
      balance,
      limit: cardLimit,
      usage,
      source: "Self-entered",
    };
  }, [view, draft.debts]);

  // Overall credit usage for Screen 9 summary
  const overallUsage = useMemo(() => {
    if (view) {
      const cardMetric = view.metrics[2]?.value;
      return cardMetric ? cardMetric.replace(/\.00$/, "") : "Unavailable";
    }
    const cards = draft.debts.filter((d) => d.kind === "Card");
    let totalBal = 0;
    let totalLim = 0;
    let hasPair = false;
    for (const c of cards) {
      const b = parseRupeesOrNull(c.balance);
      const l = parseRupeesOrNull(c.limit);
      if (b != null && l != null && l > 0) {
        totalBal += b;
        totalLim += l;
        hasPair = true;
      }
    }
    if (!hasPair || totalLim <= 0) return "Unavailable";
    return `${Number(((totalBal / totalLim) * 100).toFixed(1))}%`;
  }, [view, draft.debts]);

  // Affordability derived directly from existing engines
  const rawNetPaise = view ? (view.budget?.net ?? null) : cash(draft);
  const unsafeReport = Boolean(
    view && (view.attention === "check" || view.coverage !== "complete"),
  );
  const effectiveAvailablePaise = unsafeReport
    ? null
    : limit(rawNetPaise, draft.cap);
  const isShortfall = rawNetPaise != null && rawNetPaise < 0;
  const maxSliderBudget =
    rawNetPaise != null && rawNetPaise > 0 ? rawNetPaise : 0;
  const sliderCapPaise =
    effectiveAvailablePaise != null
      ? Math.min(effectiveAvailablePaise, maxSliderBudget)
      : maxSliderBudget;
  const setAsidePaise = Math.max(0, maxSliderBudget - sliderCapPaise);

  // Real analysis checklist for Screen 8 (zero artificial delays)
  const analysisItems = useMemo(() => {
    const accountCount = view ? view.accounts.length : draft.debts.length;
    const overdueCount = view
      ? view.accounts.filter((a) => (a.overdue ?? 0) > 0).length
      : draft.debts.filter((d) => (parseRupeesOrNull(d.late) ?? 0) > 0).length;
    const primaryGoal =
      draft.goals.length > 0 ? wishes[draft.goals[0]] : "Review credit health";

    return [
      {
        label: "Reviewing credit accounts",
        state: accountCount > 0 ? ("done" as const) : ("info" as const),
        detail:
          accountCount > 0
            ? `${accountCount} account${accountCount === 1 ? "" : "s"} included.`
            : "No accounts added yet — you can add them anytime.",
      },
      {
        label: "Checking overdue balances",
        state: overdueCount > 0 ? ("attention" as const) : ("done" as const),
        detail:
          overdueCount > 0
            ? `${overdueCount} account${overdueCount === 1 ? "" : "s"} show an overdue amount.`
            : "No overdue amounts entered or reported.",
      },
      {
        label: "Calculating affordability",
        state: isShortfall
          ? ("attention" as const)
          : rawNetPaise != null
            ? ("done" as const)
            : ("info" as const),
        detail: isShortfall
          ? `Monthly shortfall of ${formatRupees(-rawNetPaise!)}. Essentials come first.`
          : rawNetPaise != null
            ? `${formatRupees(effectiveAvailablePaise)} set as your extra budget.`
            : "Add income and expenses later to calculate repayment capacity.",
      },
      {
        label: "Identifying priorities",
        state: "done" as const,
        detail: `Primary focus: ${primaryGoal}.`,
      },
      {
        label: "Preparing your next steps",
        state: "done" as const,
        detail: nextTitle,
      },
    ];
  }, [
    view,
    draft.debts,
    draft.goals,
    wishes,
    isShortfall,
    rawNetPaise,
    effectiveAvailablePaise,
    nextTitle,
  ]);

  // Mood selection based on screen and user state
  let finnyMood: FinnyMood = "idle";
  if (step === 0) finnyMood = "wave";
  else if (step === 1) finnyMood = "tilt";
  else if (step === 2) finnyMood = goalReacting ? "jump" : "idle";
  else if (step === 3) finnyMood = draft.scoreUnknown ? "supportive" : "tilt";
  else if (step === 4) finnyMood = helpTopic ? "tilt" : "idle";
  else if (step === 5) finnyMood = isShortfall ? "supportive" : "thinking";
  else if (step === 6) finnyMood = "tilt";
  else if (step === 7) finnyMood = "notebook";
  else if (step === 8) finnyMood = "celebrate";

  const targetNum = draft.target ? Number(draft.target) : null;
  const targetRatio =
    targetNum != null && sliderMax > sliderMin
      ? Math.max(
          0,
          Math.min(
            100,
            ((targetNum - sliderMin) / (sliderMax - sliderMin)) * 100,
          ),
        )
      : 0;

  function validateAndAdvance() {
    const invalidInput =
      stageRef.current?.querySelector<HTMLInputElement>("input:invalid");
    if (invalidInput) {
      invalidInput.reportValidity();
      return;
    }

    if (!view && step === 5 && draft.required) {
      const debtMinimums = draft.debts.reduce(
        (sum, d) => sum + (parseRupeesOrNull(d.minimum) ?? 0),
        0,
      );
      const enteredRequired = parseRupeesOrNull(draft.required) ?? 0;
      if (debtMinimums > enteredRequired) {
        setError(
          "Required payments must include the minimums entered in your accounts.",
        );
        return;
      }
    }

    if (step < TOTAL_ONBOARDING_STEPS - 1) {
      goToStep(step + 1);
    } else {
      onComplete({
        ...draft,
        preferredName: draft.preferredName?.trim() ?? "",
        start: draft.start || today,
      });
    }
  }

  function addDebt(kind: "Card" | "Loan" | "Other") {
    if (draft.debts.length >= 20) return;
    onChange({
      debts: [...draft.debts, { ...emptyDebt, kind }],
    });
  }

  const progressPct = ((step + 1) / TOTAL_ONBOARDING_STEPS) * 100;
  const primaryLabel =
    downloadFlow && step === TOTAL_ONBOARDING_STEPS - 1
      ? readOnly
        ? "Continue to download"
        : "Save and continue to download"
      : step === 0
        ? "Let's get started"
        : step === 6
          ? "Set my goal"
          : step === 7
            ? "See my personal plan"
            : step === 8
              ? demo
                ? "Start my journey"
                : "Save and start my journey"
              : "Continue";

  const activeGoalLine =
    draft.goals.length > 0
      ? FINNY_GOAL_REACTIONS[draft.goals[draft.goals.length - 1]]
      : "Pick any that apply. You can prioritize one and change it later.";

  return (
    <div
      className="foShell"
      data-testid="finny-onboarding"
      data-step={step + 1}
    >
      <header className="foTopbar">
        <div className="foBrand">
          <Image unoptimized src="/icon.svg" alt="" width={28} height={28} />
          <span>FinCreds</span>
        </div>

        {step > 0 ? (
          <div className="foProgressWrap">
            <div
              className="foProgressTrack"
              role="progressbar"
              aria-label="Onboarding progress"
              aria-valuemin={1}
              aria-valuemax={TOTAL_ONBOARDING_STEPS}
              aria-valuenow={step + 1}
            >
              <motion.div
                className="foProgressFill"
                initial={false}
                animate={{ width: `${progressPct}%` }}
                transition={{
                  duration: reduceAnimations ? 0 : 0.28,
                  ease: "easeOut",
                }}
              />
            </div>
            <span className="foStepCount">
              {step + 1} / {TOTAL_ONBOARDING_STEPS}
            </span>
          </div>
        ) : (
          <div />
        )}

        <div className="foTopActions">
          <button
            type="button"
            className="foGhostBtn"
            aria-pressed={Boolean(companionPrefs.reduceAnimations)}
            onClick={() =>
              patchCompanion({
                reduceAnimations: !companionPrefs.reduceAnimations,
              })
            }
          >
            {companionPrefs.reduceAnimations ? "Animations off" : "Calm mode"}
          </button>
          <button
            type="button"
            className="foGhostBtn"
            aria-pressed={textOnly}
            onClick={() => patchCompanion({ textOnly: !textOnly })}
          >
            {textOnly ? "Show Finny" : "Text only"}
          </button>
          <button
            type="button"
            className="foGhostBtn"
            onClick={onExit}
            aria-label="Exit onboarding"
          >
            <X size={16} aria-hidden="true" />
            Exit
          </button>
        </div>
      </header>

      <div ref={stageRef} className="foStage">
        <motion.div
          key={step}
          className={`foScreen ${step === 0 || step === 8 ? "foHeroStage" : ""}`}
          initial={reduceAnimations ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: reduceAnimations ? 0 : 0.22,
            ease: "easeOut",
          }}
        >
          {/* Screen 1 — Meet your buddy */}
          {step === 0 && (
            <>
              <div className="foBuddyRow">
                <FinnyMascot
                  mood={finnyMood}
                  size="hero"
                  accessory={accessory}
                  backdrop={backdrop}
                  reduceAnimations={reduceAnimations}
                  textOnly={textOnly}
                  introSequence
                  label="Finny, your FinCreds credit buddy"
                />
                <div className="finnySpeech">
                  Hey, I&apos;m Finny. I&apos;ll help you understand your
                  credit, make a plan and track your progress.
                </div>
              </div>
              <h1 ref={headingRef} tabIndex={-1} className="foTitle">
                A calmer path to better credit
              </h1>
              <p className="foSubtitle">
                {downloadFlow
                  ? readOnly
                    ? "Saving is unavailable. You can skip to download or try the questions without saving."
                    : "Answer a few optional questions before downloading FinCreds. Never enter account numbers or passwords."
                  : demo
                    ? "Practice with fictional figures. Changes reset when you refresh."
                    : "Answer a few quick questions to build your personal plan. Never enter account numbers or passwords."}
              </p>
              <div className="foHeroCtas">
                <button
                  type="button"
                  className="foPrimaryBtn"
                  onClick={validateAndAdvance}
                >
                  {primaryLabel}
                  <ArrowRight size={17} aria-hidden="true" />
                </button>
                {downloadFlow ? (
                  <button
                    type="button"
                    className="foSampleLink"
                    onClick={onExit}
                  >
                    Skip to app download
                  </button>
                ) : demo ? (
                  <button
                    type="button"
                    className="foSampleLink"
                    onClick={onExit}
                  >
                    Explore the sample dashboard
                  </button>
                ) : (
                  <a
                    href="/demo"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="foSampleLink"
                  >
                    Explore a sample
                  </a>
                )}
              </div>
            </>
          )}

          {/* Screen 2 — Personal introduction */}
          {step === 1 && (
            <>
              <div className="foBuddyRow">
                <FinnyMascot
                  mood={finnyMood}
                  size="md"
                  accessory={accessory}
                  backdrop={backdrop}
                  reduceAnimations={reduceAnimations}
                  textOnly={textOnly}
                />
                <div className="finnySpeech">
                  First things first — I&apos;ll remember this while we build
                  your plan.
                </div>
              </div>
              <h1 ref={headingRef} tabIndex={-1} className="foTitle">
                What should I call you?
              </h1>
              <p className="foSubtitle">
                A first name or nickname is plenty. You can also leave this
                blank.
              </p>
              <label>
                Preferred name (optional)
                <input
                  type="text"
                  className="foNameInput"
                  maxLength={40}
                  autoComplete="given-name"
                  placeholder="e.g. Krishna"
                  value={draft.preferredName ?? ""}
                  onChange={(e) => onChange({ preferredName: e.target.value })}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      validateAndAdvance();
                    }
                  }}
                />
              </label>
            </>
          )}

          {/* Screen 3 — Understand the user's goal */}
          {step === 2 && (
            <>
              <div className="foBuddyRow">
                <FinnyMascot
                  mood={finnyMood}
                  size="md"
                  accessory={accessory}
                  backdrop={backdrop}
                  reduceAnimations={reduceAnimations}
                  textOnly={textOnly}
                />
                <div className="finnySpeech" aria-live="polite">
                  {activeGoalLine}
                </div>
              </div>
              <h1 ref={headingRef} tabIndex={-1} className="foTitle">
                {userName
                  ? `Nice to meet you, ${userName}. What would you like to achieve?`
                  : "What would you like to achieve?"}
              </h1>
              <div
                className="foGoalGrid"
                role="group"
                aria-label="Credit goals"
              >
                {wishes.map((wishLabel, idx) => {
                  const Icon = GOAL_ICONS[idx] ?? TrendingUp;
                  const selected = draft.goals.includes(idx);
                  return (
                    <motion.button
                      type="button"
                      key={wishLabel}
                      className="foGoalCard"
                      aria-pressed={selected}
                      whileTap={reduceAnimations ? undefined : { scale: 0.985 }}
                      onClick={() => toggleGoal(idx)}
                    >
                      <span className="foGoalIcon" aria-hidden="true">
                        <Icon size={18} strokeWidth={1.75} />
                      </span>
                      <span>{wishLabel}</span>
                      {selected && (
                        <Check
                          size={18}
                          className="foGoalCheck"
                          aria-hidden="true"
                        />
                      )}
                    </motion.button>
                  );
                })}
              </div>
              {draft.goals.length > 1 && (
                <div className="foPanel">
                  <label>
                    Primary goal (leads your plan)
                    <select
                      value={draft.goals[0]}
                      onChange={(e) => {
                        const chosen = Number(e.target.value);
                        onChange({
                          goals: [
                            chosen,
                            ...draft.goals.filter((g) => g !== chosen),
                          ],
                        });
                      }}
                    >
                      {draft.goals.map((idx) => (
                        <option key={idx} value={idx}>
                          {wishes[idx]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
            </>
          )}

          {/* Screen 4 — Current credit score */}
          {step === 3 && (
            <>
              <div className="foBuddyRow">
                <FinnyMascot
                  mood={finnyMood}
                  size="md"
                  accessory={accessory}
                  backdrop={backdrop}
                  reduceAnimations={reduceAnimations}
                  textOnly={textOnly}
                />
                <div
                  className="finnySpeech"
                  data-tone={draft.scoreUnknown ? "supportive" : undefined}
                  aria-live="polite"
                >
                  {view
                    ? `I loaded this score directly from your ${view.bureau} report dated ${view.date ?? "unknown"}.`
                    : draft.scoreUnknown
                      ? "That is completely fine. Many people start without knowing their score — we will focus on habits and report clarity first."
                      : "Enter the score from your latest report, or skip this if you do not know it yet."}
                </div>
              </div>
              <h1 ref={headingRef} tabIndex={-1} className="foTitle">
                Do you know your current credit score?
              </h1>
              {view ? (
                <div className="foPanel">
                  <div className="foScoreReadout">
                    <div className="foScoreNumber">
                      {view.score ?? "Unknown"}
                    </div>
                  </div>
                  <div className="foBudgetLine">
                    <span>Bureau</span>
                    <strong>{view.bureau}</strong>
                  </div>
                  <div className="foBudgetLine">
                    <span>Report date</span>
                    <strong>{view.date ?? "Not dated"}</strong>
                  </div>
                  <div className="foBudgetLine">
                    <span>Source</span>
                    <strong>{view.source}</strong>
                  </div>
                </div>
              ) : (
                <div className="foPanel">
                  {!draft.scoreUnknown && (
                    <>
                      <div className="foScoreReadout">
                        <div className="foScoreNumber">
                          {draft.score || "—"}
                        </div>
                      </div>
                      <label>
                        Slide to your score (300–900)
                        <input
                          type="range"
                          min={300}
                          max={900}
                          step={1}
                          value={scoreSliderValue}
                          onChange={(e) =>
                            onChange({
                              score: e.target.value,
                              scoreUnknown: false,
                            })
                          }
                        />
                      </label>
                      <div className="foRangeLabels">
                        <span>300</span>
                        <span>900</span>
                      </div>
                      <label>
                        Score from your report (optional)
                        <input
                          type="number"
                          min={1}
                          max={9999}
                          value={draft.score}
                          onChange={(e) =>
                            onChange({
                              score: e.target.value,
                              scoreUnknown: false,
                            })
                          }
                        />
                      </label>
                      <div className="foFieldRow">
                        <label>
                          Credit bureau
                          <select
                            value={draft.bureau}
                            onChange={(e) =>
                              onChange({
                                bureau: e.target.value as Profile["bureau"],
                              })
                            }
                          >
                            {[
                              "Unknown",
                              "CIBIL",
                              "Experian",
                              "Equifax",
                              "CRIF High Mark",
                            ].map((b) => (
                              <option key={b} value={b}>
                                {b}
                              </option>
                            ))}
                          </select>
                        </label>
                        <label>
                          Report date
                          <input
                            type="date"
                            max={today}
                            value={draft.date}
                            onChange={(e) => onChange({ date: e.target.value })}
                          />
                        </label>
                      </div>
                    </>
                  )}
                  <button
                    type="button"
                    className="foSecondaryBtn"
                    onClick={() => {
                      if (draft.scoreUnknown) {
                        onChange({ scoreUnknown: false });
                      } else {
                        onChange({ score: "", scoreUnknown: true });
                        goToStep(4);
                      }
                    }}
                  >
                    {draft.scoreUnknown
                      ? "I have a score to enter"
                      : "I don't know my score"}
                  </button>
                </div>
              )}
            </>
          )}

          {/* Screen 5 — Credit accounts */}
          {step === 4 && (
            <>
              <div className="foBuddyRow">
                <FinnyMascot
                  mood={finnyMood}
                  size="md"
                  accessory={accessory}
                  backdrop={backdrop}
                  reduceAnimations={reduceAnimations}
                  textOnly={textOnly}
                />
                <div className="finnySpeech" aria-live="polite">
                  {helpTopic
                    ? HELP_TIPS[helpTopic].text
                    : view
                      ? view.accounts.length === 1
                        ? "Here is the 1 account from your report. Tap any term below if you want a simple explanation."
                        : `Here are the ${view.accounts.length} accounts from your report. Tap any term below if you want a simple explanation.`
                      : "Add statement balances only — leave any unknown field blank. Tap a term below if you want me to explain it."}
                </div>
              </div>
              <h1 ref={headingRef} tabIndex={-1} className="foTitle">
                Let&apos;s understand what you&apos;re currently paying
              </h1>

              {/* Live credit card illustration */}
              <div className="foCardPreview" aria-label="Credit card preview">
                <div className="foCardTop">
                  <span>FinCreds · {previewCard?.label ?? "Credit card"}</span>
                  <span>{previewCard?.source ?? "No card yet"}</span>
                </div>
                <div className="foCardMetrics">
                  <div>
                    <span>Outstanding</span>
                    <strong>
                      {previewCard?.balance != null
                        ? formatRupees(previewCard.balance)
                        : "—"}
                    </strong>
                  </div>
                  <div>
                    <span>Credit limit</span>
                    <strong>
                      {previewCard?.limit != null
                        ? formatRupees(previewCard.limit)
                        : "—"}
                    </strong>
                  </div>
                </div>
                <div>
                  <div className="foCardTop" style={{ marginBottom: 6 }}>
                    <span>Credit used</span>
                    <span>
                      {previewCard?.usage != null
                        ? `${previewCard.usage}%`
                        : "—"}
                    </span>
                  </div>
                  <div className="foUsageBar">
                    <motion.div
                      className="foUsageFill"
                      data-high={
                        previewCard?.usage != null && previewCard.usage > 30
                      }
                      initial={false}
                      animate={{
                        width: `${Math.min(100, Math.max(0, previewCard?.usage ?? 0))}%`,
                      }}
                      transition={{
                        duration: reduceAnimations ? 0 : 0.25,
                        ease: "easeOut",
                      }}
                    />
                  </div>
                </div>
              </div>

              <div
                className="foHelpChips"
                role="group"
                aria-label="Explain terms"
              >
                {Object.entries(HELP_TIPS).map(([key, item]) => (
                  <button
                    type="button"
                    key={key}
                    className="foChipBtn"
                    aria-pressed={helpTopic === key}
                    onClick={() => setHelpTopic(helpTopic === key ? null : key)}
                  >
                    <Info size={14} aria-hidden="true" />
                    {item.label}
                  </button>
                ))}
              </div>

              {view ? (
                <div className="foPanel">
                  {view.accounts.length === 0 ? (
                    <p className="foSubtitle">
                      No accounts listed in this report.
                    </p>
                  ) : (
                    view.accounts.map((acc) => (
                      <div key={acc.id} className="foAccountCard">
                        <div className="foAccountHeader">
                          <strong>{acc.name}</strong>
                          <span>{formatRupees(acc.balance)}</span>
                        </div>
                        <div className="foBudgetLine">
                          <span>Required</span>
                          <span>{formatRupees(acc.required)}</span>
                        </div>
                        <div className="foBudgetLine">
                          <span>Due date</span>
                          <span>{acc.due ?? "Unavailable"}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <div className="foPanel">
                  {draft.debts.map((debt, i) => {
                    const patchDebt = (key: string, value: string) => {
                      onChange({
                        debts: draft.debts.map((row, j) =>
                          j === i ? { ...row, [key]: value } : row,
                        ),
                      });
                    };
                    return (
                      <fieldset key={i} className="foAccountCard">
                        <legend className="sr-only">Account {i + 1}</legend>
                        <div className="foAccountHeader">
                          <strong>
                            {debt.kind} {i + 1}
                          </strong>
                          <button
                            type="button"
                            className="foGhostBtn"
                            onClick={() =>
                              onChange({
                                debts: draft.debts.filter((_, j) => j !== i),
                              })
                            }
                          >
                            Remove
                          </button>
                        </div>
                        <div className="foFieldRow">
                          <label>
                            Type
                            <select
                              value={debt.kind}
                              onChange={(e) =>
                                patchDebt("kind", e.target.value)
                              }
                            >
                              <option value="Card">Card</option>
                              <option value="Loan">Loan</option>
                              <option value="Other">Other</option>
                            </select>
                          </label>
                          <label>
                            Outstanding (₹)
                            <input
                              type="number"
                              min={0}
                              max={9999999999}
                              step={0.01}
                              value={debt.balance}
                              onChange={(e) =>
                                patchDebt("balance", e.target.value)
                              }
                            />
                          </label>
                          {debt.kind === "Card" && (
                            <label>
                              Credit limit (₹)
                              <input
                                type="number"
                                min={0}
                                max={9999999999}
                                step={0.01}
                                value={debt.limit}
                                onChange={(e) =>
                                  patchDebt("limit", e.target.value)
                                }
                              />
                            </label>
                          )}
                          <label>
                            Minimum / EMI (₹)
                            <input
                              type="number"
                              min={0}
                              max={9999999999}
                              step={0.01}
                              value={debt.minimum}
                              onChange={(e) =>
                                patchDebt("minimum", e.target.value)
                              }
                            />
                          </label>
                          <label>
                            Overdue (₹)
                            <input
                              type="number"
                              min={0}
                              max={9999999999}
                              step={0.01}
                              value={debt.late}
                              onChange={(e) =>
                                patchDebt("late", e.target.value)
                              }
                            />
                          </label>
                          <label>
                            Due date
                            <input
                              type="date"
                              value={debt.due}
                              onChange={(e) => patchDebt("due", e.target.value)}
                            />
                          </label>
                        </div>
                      </fieldset>
                    );
                  })}
                  <div className="foAddButtons">
                    <button
                      type="button"
                      className="foSecondaryBtn"
                      disabled={draft.debts.length >= 20}
                      onClick={() => addDebt("Card")}
                    >
                      <CreditCard size={16} aria-hidden="true" />+ Add credit
                      card
                    </button>
                    <button
                      type="button"
                      className="foSecondaryBtn"
                      disabled={draft.debts.length >= 20}
                      onClick={() => addDebt("Loan")}
                    >
                      <Landmark size={16} aria-hidden="true" />+ Add loan
                    </button>
                    <button
                      type="button"
                      className="foSecondaryBtn"
                      disabled={draft.debts.length >= 20}
                      onClick={() => addDebt("Other")}
                    >
                      <Wallet size={16} aria-hidden="true" />+ Add other debt
                    </button>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Screen 6 — Monthly affordability */}
          {step === 5 && (
            <>
              <div className="foBuddyRow">
                <FinnyMascot
                  mood={finnyMood}
                  size="md"
                  accessory={accessory}
                  backdrop={backdrop}
                  reduceAnimations={reduceAnimations}
                  textOnly={textOnly}
                />
                <div
                  className="finnySpeech"
                  data-tone={isShortfall ? "supportive" : undefined}
                  aria-live="polite"
                >
                  {isShortfall
                    ? `Your expenses, reserve and required payments exceed income by ${formatRupees(-rawNetPaise!)}. Let's protect essentials first before committing anything extra.`
                    : rawNetPaise != null && rawNetPaise > 0
                      ? `Based on the figures you entered, you have ${formatRupees(rawNetPaise)} remaining. Would you prefer to keep some of that aside?`
                      : "Include all monthly costs and minimum payments once. Enter 0 where none apply."}
                </div>
              </div>
              <h1 ref={headingRef} tabIndex={-1} className="foTitle">
                Let&apos;s find out how much you can comfortably afford
              </h1>
              <div className="foPanel">
                {view ? (
                  <>
                    <div className="foBudgetSummary">
                      <div className="foBudgetLine">
                        <span>Monthly income</span>
                        <strong>{formatRupees(view.budget?.income)}</strong>
                      </div>
                      <div className="foBudgetLine">
                        <span>Expenses and reserve</span>
                        <strong>{formatRupees(view.budget?.costs)}</strong>
                      </div>
                      <div className="foBudgetLine">
                        <span>Required payments</span>
                        <strong>{formatRupees(view.budget?.required)}</strong>
                      </div>
                      <div className="foBudgetLine foBudgetLineTotal">
                        <span>Available remaining</span>
                        <strong>{formatRupees(rawNetPaise)}</strong>
                      </div>
                    </div>
                    {editor}
                  </>
                ) : (
                  <div className="foFieldRow">
                    {(
                      [
                        ["income", "Monthly income (₹)"],
                        ["essential", "Essential expenses (₹)"],
                        ["other", "Other expenses (₹)"],
                        ["required", "Required payments (₹)"],
                        ["reserve", "Emergency reserve (₹)"],
                      ] as const
                    ).map(([fieldKey, label]) => (
                      <label key={fieldKey}>
                        {label}
                        <input
                          type="number"
                          min={0}
                          max={9999999999}
                          step={0.01}
                          value={draft[fieldKey]}
                          onChange={(e) =>
                            onChange({ [fieldKey]: e.target.value })
                          }
                        />
                      </label>
                    ))}
                  </div>
                )}

                {maxSliderBudget > 0 && !unsafeReport && (
                  <div className="foBudgetSummary">
                    <label>
                      Choose your comfortable extra budget
                      <input
                        type="range"
                        aria-label="Comfortable extra budget slider"
                        min={0}
                        max={maxSliderBudget}
                        step={100}
                        value={sliderCapPaise}
                        onChange={(e) =>
                          onChange({
                            cap: paiseToRupees(Number(e.target.value)),
                          })
                        }
                      />
                    </label>
                    <div className="foBudgetLine">
                      <span>Keep aside as buffer</span>
                      <strong>{formatRupees(setAsidePaise)}</strong>
                    </div>
                    <div className="foBudgetLine foBudgetLineTotal">
                      <span>Available extra budget</span>
                      <strong>{formatRupees(effectiveAvailablePaise)}</strong>
                    </div>
                  </div>
                )}

                <label>
                  Comfortable extra payment limit (optional, ₹)
                  <input
                    type="number"
                    min={0}
                    max={9999999999}
                    step={0.01}
                    value={draft.cap}
                    onChange={(e) => onChange({ cap: e.target.value })}
                  />
                </label>

                <output className="foBudgetLine">
                  <span>Monthly remainder</span>
                  <strong>
                    {formatRupees(rawNetPaise)} · Extra{" "}
                    {formatRupees(effectiveAvailablePaise)}
                  </strong>
                </output>
              </div>
            </>
          )}

          {/* Screen 7 — Personal target */}
          {step === 6 && (
            <>
              <div className="foBuddyRow">
                <FinnyMascot
                  mood={finnyMood}
                  size="md"
                  accessory={accessory}
                  backdrop={backdrop}
                  reduceAnimations={reduceAnimations}
                  textOnly={textOnly}
                />
                <div className="finnySpeech">
                  A target gives us direction, though FinCreds never guarantees
                  a specific score increase or completion date.
                </div>
              </div>
              <h1 ref={headingRef} tabIndex={-1} className="foTitle">
                Where would you like your credit score to be?
              </h1>
              <div className="foPanel">
                <div className="foTargetTrack">
                  <div className="foTargetPoint">
                    <span>Current</span>
                    <strong>{currentScoreValue ?? "—"}</strong>
                  </div>
                  <div className="foTargetLine" aria-hidden="true">
                    <motion.div
                      className="foTargetFill"
                      initial={false}
                      animate={{ width: `${targetRatio}%` }}
                      transition={{
                        duration: reduceAnimations ? 0 : 0.25,
                        ease: "easeOut",
                      }}
                    />
                  </div>
                  <div className="foTargetPoint">
                    <span>Goal</span>
                    <strong>{draft.target || "—"}</strong>
                  </div>
                </div>
                <label>
                  Personal score target (optional)
                  <input
                    type="number"
                    min={view?.low ?? 1}
                    max={view?.high ?? 9999}
                    value={draft.target}
                    onChange={(e) => onChange({ target: e.target.value })}
                  />
                </label>
                <p className="foSubtitle">
                  Only credit bureaus calculate official scores. This is a
                  personal tracking milestone.
                </p>
              </div>
            </>
          )}

          {/* Screen 8 — Personalized analysis */}
          {step === 7 && (
            <>
              <div className="foBuddyRow">
                <FinnyMascot
                  mood={finnyMood}
                  size="md"
                  accessory={accessory}
                  backdrop={backdrop}
                  reduceAnimations={reduceAnimations}
                  textOnly={textOnly}
                />
                <div className="finnySpeech">
                  I reviewed the exact figures you provided — here is what I
                  found{nameSuffix}.
                </div>
              </div>
              <h1 ref={headingRef} tabIndex={-1} className="foTitle">
                Preparing your personal plan
              </h1>
              <ul className="foChecklist" aria-label="Plan preparation summary">
                {analysisItems.map((item, idx) => (
                  <motion.li
                    key={item.label}
                    className="foChecklistItem"
                    data-state={item.state}
                    initial={reduceAnimations ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: reduceAnimations ? 0 : 0.2,
                      delay: reduceAnimations ? 0 : idx * 0.05,
                    }}
                  >
                    {item.state === "done" ? (
                      <CheckCircle2 size={20} aria-hidden="true" />
                    ) : item.state === "attention" ? (
                      <AlertCircle size={20} aria-hidden="true" />
                    ) : (
                      <Circle size={20} aria-hidden="true" />
                    )}
                    <div>
                      <strong>{item.label}</strong>
                      <small>{item.detail}</small>
                    </div>
                  </motion.li>
                ))}
              </ul>
            </>
          )}

          {/* Screen 9 — Reveal the plan */}
          {step === 8 && (
            <>
              <FinnyMascot
                mood={finnyMood}
                size="lg"
                accessory={accessory}
                backdrop={backdrop}
                reduceAnimations={reduceAnimations}
                textOnly={textOnly}
                label="Finny celebrating your finished setup"
              />
              <h1 ref={headingRef} tabIndex={-1} className="foTitle">
                {userName
                  ? `${userName}, your plan is ready`
                  : "Your plan is ready"}
              </h1>
              <div className="foSummaryGrid">
                <div className="foSummaryTile">
                  <span>Current score</span>
                  <strong>{currentScoreValue ?? "Unknown"}</strong>
                </div>
                <div className="foSummaryTile">
                  <span>Personal target</span>
                  <strong>{draft.target || "Not set"}</strong>
                </div>
                <div className="foSummaryTile">
                  <span>Credit usage</span>
                  <strong>{overallUsage}</strong>
                </div>
                <div className="foSummaryTile">
                  <span>Extra budget</span>
                  <strong>{formatRupees(effectiveAvailablePaise)}</strong>
                </div>
              </div>
              <div className="foFirstAction">
                <span>Your first recommended action</span>
                <strong>{nextTitle}</strong>
                <p>
                  {demo
                    ? "Sample data stays in memory and resets when you refresh."
                    : "Your plan preferences save privately to your FinCreds account."}
                </p>
              </div>
            </>
          )}

          {error && (
            <p role="alert" className="foAlert">
              {error}
            </p>
          )}
        </motion.div>
      </div>

      {step > 0 && (
        <footer className="foFooter">
          <div className="foFooterInner">
            <button
              type="button"
              className="foSecondaryBtn"
              onClick={() => goToStep(step - 1)}
            >
              <ArrowLeft size={16} aria-hidden="true" />
              Back
            </button>
            <button
              type="button"
              className="foPrimaryBtn"
              onClick={validateAndAdvance}
            >
              {primaryLabel}
              <ArrowRight size={17} aria-hidden="true" />
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}

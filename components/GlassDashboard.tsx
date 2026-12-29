"use client";
import { DashboardGuide } from "./DashboardGuide";
import { Companion, Dock, destinations } from "./Companion";
import { sample, profiles, type BudgetEdit } from "./companion-model";
import { type Overview } from "./overview";
import { FinancialPreview } from "./FinancialPreview";
import { useMemo } from "react";
import { estimate } from "./demo-loan";
import Image from "next/image";
import type { simulate } from "@/lib/engines/simulation";
import { UserNav } from "./UserNav";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import "@fontsource-variable/inter";
import "./glass.css";
import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

const art = {
  backdrop: "638c815c98d953f0.svg",

  avatar: "2ec4116f17315974.png",
  dashboard: "30ae354e467cc68a.svg",
  revenue: "f0f75ebc714bc57a.svg",
  clients: "26a8369bfde66093.svg",
  product: "422409f12ac2beb8.svg",
  sales: "eb273c6d7382178f.svg",
  settings: "def35dff67f66704.svg",
  integrations: "c5efca2e56ba0eaa.svg",
  integrationMask: "9e154bac841174d1.svg",
  support: "a7c38eeaed2c24e1.svg",
  divider: "367073a249240f55.svg",
  compactDivider: "0a58ca3e2ffcd31f.svg",
  search: "aa620c4434c5a26c.svg",
  sun: "850546fc19223c5e.svg",
  moon: "1509f2d9d158be54.svg",
  bell: "1c5ae20283ff6764.svg",
  bot: "e98fe268d049c4da.svg",
  chevron: "613e4f073a8ce24b.svg",
  down: "60d93aa5fcdd3fe2.svg",
  send: "4275a36abff65cc0.svg",
  upTrend: "1875700bd15905a4.svg",
  downTrend: "ac9a343c5b1d2a77.svg",
  check: "fd2bb41a5d0a2935.svg",
  revenueKey: "d276a3912b7b867f.svg",
  forecastKey: "204959838b311d9d.svg",
  grid: "91a4b3c0bc905d5e.svg",
  compactGrid: "000e730033001f29.svg",
  revenueLine: "181617024b994b3d.svg",
  forecastLine: "ec224d0d1177817d.svg",
  cursor: "47865f3e10bb7ed5.svg",
  pie: "400b95d904bc8c41.svg",
  free: "d7dd5205557ee876.svg",
  pro: "c86a1b8c1b9b3339.svg",
  enterprise: "7e28f2c503275c18.svg",
  dash: "15f39c7dda659e06.svg",
  enterpriseDash: "75af2d5178e7eb72.svg",
  promotersDash: "6aff844dea76496b.svg",
  passivesDash: "f78548d5ac2c2578.svg",
  noDash: "666a85aef24d0897.svg",
  funnel: "53c24b8bf2b72aa4.svg",
  visitorDash: "65b34d228d8e4ca9.svg",
  signupDash: "ed6e87badd1a27a6.svg",
  trialDash: "34109c0d4738178d.svg",
  paidDash: "c36d1b2991ea1dcc.svg",
  spark: "664632bed1d5ad39.svg",
} as const;

type Art = keyof typeof art;
type Detail = { title: string; body: ReactNode };
const path = (name: Art) => `/assets/flowly/${art[name]}`;
const glass =
  "rounded-[1.25rem] bg-white/24 shadow-[inset_2px_2px_3px_#ffffffd6,inset_0_0_1px_1px_#ffffff70] group-data-[theme=dark]/app:bg-slate-900/80 group-data-[theme=dark]/app:shadow-[inset_0_0_0_1px_#ffffff30]";
const inner =
  "rounded-[1rem] bg-white/44 shadow-[inset_2px_2px_3px_#ffffffd6,inset_0_0_1px_1px_#ffffff70] group-data-[theme=dark]/app:bg-white/10 group-data-[theme=dark]/app:shadow-[inset_0_0_0_1px_#ffffff28]";
const glow =
  "bg-[#6531f7] text-white shadow-[0_0_8px_#6531f770,0_0_4px_#6531f770] hover:bg-[#5021df] hover:shadow-[0_0_20px_#6531f770]";
const muted = "text-black/65 group-data-[theme=dark]/app:text-slate-300";
const transition =
  "transition-[background-color,color,box-shadow] duration-300 ease-out";
const heading = "text-base leading-[1.1]";

function ArtImage({ name, className = "" }: { name: Art; className?: string }) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    <span
      className={`inline-flex items-center justify-center ${className}`}
      aria-hidden="true"
    >
      {name === "avatar" ? "F" : "·"}
    </span>
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={path(name)}
      alt=""
      draggable={false}
      onError={() => setFailed(true)}
      className={`block select-none ${className}`}
    />
  );
}

function Chevron({
  direction = "right",
}: {
  direction?: "right" | "down" | "left";
}) {
  return (
    <ArtImage
      name={direction === "down" ? "down" : "chevron"}
      className={`w-[.625rem] ${direction === "down" ? "-rotate-90 -scale-x-100" : direction === "right" ? "rotate-180 -scale-y-100" : ""}`}
    />
  );
}

function Tip({
  children,
  danger = false,
  className = "",
}: {
  children: ReactNode;
  danger?: boolean;
  className?: string;
}) {
  return (
    <p
      className={`border-l py-[.1875rem] pl-[.5rem] font-flow-italic italic leading-[1.1] ${danger ? "border-[#ff3b30] bg-linear-to-r from-[#ff3b300f] to-transparent" : "border-[#6531f7] bg-linear-to-r from-[#6531f70f] to-transparent"} ${className}`}
    >
      {children}
    </p>
  );
}

function Badge({
  children,
  down = false,
}: {
  children: ReactNode;
  down?: boolean;
}) {
  return (
    <span
      className={`inline-flex min-w-[2.5rem] items-center justify-center whitespace-nowrap rounded-full px-[.5rem] py-[.18rem] font-flow-semibold text-[.625rem] leading-[1.1] font-semibold text-white ${down ? "bg-[#ff3b30]" : "bg-[#34c759]"}`}
    >
      {children}
    </span>
  );
}

function MetricCard({
  metric,
  open,
}: {
  metric: { name: string; value: string; change: string; note: string };
  open: (detail: Detail) => void;
}) {
  const down = metric.change.startsWith("-");
  return (
    <article
      className={`group/metric flex min-w-0 flex-col gap-[.75rem] p-[.25rem] pb-[1rem] ${glass}`}
    >
      <div
        className={`${inner} ${transition} grid gap-[.75rem] px-[1rem] py-[1rem] group-hover/metric:bg-white/85 group-focus-within/metric:bg-white/85 group-data-[theme=dark]/app:group-hover/metric:bg-white/15`}
      >
        <h2 className={`flex items-center gap-[.375rem] ${heading}`}>
          <ArtImage
            name={down ? "downTrend" : "upTrend"}
            className={`h-[.9375rem] w-auto ${down ? "rotate-180 -scale-x-100" : ""}`}
          />
          {metric.name}
        </h2>
        <div className="flex flex-wrap items-center gap-x-[.5rem] gap-y-1">
          <strong className="font-flow-semibold text-[1.25rem] leading-none font-semibold whitespace-nowrap">
            {metric.value}
          </strong>
          <Badge down={down}>{metric.change}</Badge>
        </div>
      </div>
      <div className="flex items-center gap-[.5rem] px-[.5rem]">
        <Tip className="min-w-0 flex-1 text-[.75rem]">
          <span className="line-clamp-2">{metric.note}</span>
        </Tip>
        <button
          type="button"
          aria-label={`View ${metric.name} insight`}
          onClick={() =>
            open({
              title: metric.name,
              body: (
                <>
                  <p className="text-2xl font-semibold">
                    {metric.value} <Badge down={down}>{metric.change}</Badge>
                  </p>
                  <p className="mt-3">{metric.note}</p>
                </>
              ),
            })
          }
          className="flex size-[1.5rem] shrink-0 cursor-pointer items-center justify-center rounded-[.5rem] bg-white text-black hover:bg-violet-100"
        >
          <Chevron />
        </button>
      </div>
    </article>
  );
}

export function GlassDashboard({
  overview,
  children,
  base,
  timeline,
  demo,
  engagement,
  accountId,
  email,
  count,
  saved,
  hasReports,
  warning,
}: {
  children: ReactNode;
  overview: Overview;
  base: number;
  timeline: ReturnType<typeof simulate>;
  demo: boolean;
  engagement?: import("@/lib/engagement").Profile;
  accountId?: string;
  email: string;
  count: number;
  saved: number;
  hasReports: boolean;
  warning: string;
}) {
  const [selected, switchProfile] = useState(6);
  const [edit, setEdit] = useState<BudgetEdit>();
  function setProfile(index: number) {
    if (index !== selected) {
      setEdit(undefined);
      switchProfile(index);
    }
  }
  const snapshot = useMemo(() => {
    if (!demo) return overview;
    return sample(selected, edit).view;
  }, [demo, overview, selected, edit]);
  const [compact, setCompact] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [preview, setPreview] = useState(false);
  const [compactArmed, setCompactArmed] = useState(true);
  const first = !demo && !overview && !engagement?.start;
  const [screen, setScreen] = useState(first ? "setup" : "dashboard");
  const [dark, setDark] = useState(false);
  function theme(value: boolean) {
    setDark(value);
    try {
      localStorage.setItem("fc-theme", value ? "dark" : "light");
    } catch {}
  }
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        setDark(
          (localStorage.getItem("fc-theme") ??
            (matchMedia("(prefers-color-scheme:dark)").matches
              ? "dark"
              : "light")) === "dark",
        );
      } catch {}
    });
    function shortcut(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        document.querySelector<HTMLInputElement>(".flowBar input")?.focus();
      }
      if (e.key === "Escape") setMobileExpanded(false);
    }
    window.addEventListener("keydown", shortcut);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("keydown", shortcut);
    };
  }, []);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [detail, setDetail] = useState<Detail | null>(null);
  const slim = compact && !preview;
  const dialog = useRef<HTMLDialogElement>(null),
    input = useRef<HTMLInputElement>(null);
  const [period, setPeriod] = useState(24),
    [point, select] = useState<number | null>(null);
  const [exampleMode, showExample] = useState(demo);
  const loan = exampleMode && count === 0;
  const [series, setSeries] = useState([true, true]);
  const end = timeline.at(-1)!.score,
    delta = end - base,
    scores = timeline.map((p) => p.score),
    peak = Math.max(...scores),
    low = Math.min(...scores),
    months = timeline.filter((p) => p.events.length).length;
  const signed = (n: number) => (n > 0 ? "+" + n : String(n));
  const kpis = [
    {
      name: "Starting points",
      value: base + " pts",
      change: "Base",
      note: "Hypothetical input · " + timeline[0].label,
    },
    {
      name: "Final points",
      value: end + " pts",
      change: signed(delta),
      note: "Not a bureau score · " + timeline.at(-1)!.label,
    },
    {
      name: "Point range",
      value: peak - low + " pts",
      change: "24 mo",
      note: "High " + peak + " · Low " + low,
    },
    {
      name: "Saved models",
      value: saved + " saved",
      change: demo ? "Demo" : "History",
      note: demo
        ? "Practice only · resets on refresh"
        : "Loaded from your saved history",
    },
    {
      name: "Actions",
      value: String(count),
      change: months + " mo",
      note: months + " of 24 months with scheduled events",
    },
  ];
  const instructions: Record<string, string> = {
    "financial-workspace": demo
      ? "This tool has its own sample accounts. Edit a proposal, run it, then compare the monthly results."
      : "Choose a saved report, check its loan terms, then run your proposal to see the monthly impact.",
    repayment: demo
      ? "Choose a practice case and compare the cost and duration of each repayment strategy."
      : "Load your accounts and confirm their terms to compare repayment strategies.",
    reports: demo
      ? "Choose a sample report and check its extracted fields before confirming. No real documents are needed."
      : "Open a saved report or enter one manually. Review each account before saving.",
    profiles:
      "Choose a fictional household to see its debts and monthly cash flow. This also changes the overview.",
    model:
      "Add an action to see how hypothetical points change over time. These are practice points, not a bureau score.",
    trends:
      "Explore the timeline, then add an action in the points exercise to see how the result changes.",
    insights: demo
      ? "Draft a question and review it in the practice coach before submitting."
      : "Draft a question about your points exercise and review it before sending.",
    "practice-coach":
      "Choose a suggested question or write your own. This coach uses a separate practice record.",
  };
  const groups: {
    title: string;
    links: { label: string; section: string; icon: Art }[];
  }[] = [
    {
      title: "Your finances",
      links: destinations.slice(0, 9).map(([labelId, label], i) => ({
        label,
        section: labelId,
        icon: (
          [
            "dashboard",
            "clients",
            "revenue",
            "sales",
            "bot",
            "support",
            "product",
            "settings",
            "integrations",
          ] as const
        )[i],
      })),
    },
    {
      title: "More tools",
      links: [
        { label: "Point trends", section: "trends", icon: "revenue" },
        { label: "Credit reports", section: "reports", icon: "clients" },
        { label: "Points exercise", section: "model", icon: "product" },
      ],
    },
    {
      title: "Independent labs",
      links: [
        ...(hasReports
          ? [
              {
                label: "Payment simulator",
                section: "financial-workspace",
                icon: "sales" as const,
              },
              {
                label: "Repayment plans",
                section: "repayment",
                icon: "integrations" as const,
              },
            ]
          : []),
        ...(demo
          ? [
              {
                label: "Monthly finances",
                section: "profiles",
                icon: "settings" as const,
              },
              {
                label: "Practice coach",
                section: "practice-coach",
                icon: "support" as const,
              },
            ]
          : []),
        { label: "Coach questions", section: "insights", icon: "bot" },
      ],
    },
  ];
  const available = groups.flatMap((g) => g.links);
  const active =
    available.find((link) => link.section === screen)?.label ??
    destinations.find(([s]) => s === screen)?.[1] ??
    "Home";
  useEffect(() => {
    function restore() {
      const key = location.hash.slice(1);
      const standard = [
        ...destinations.map(([s]) => s),
        "reports",
        "model",
        "trends",
        "insights",
      ];
      if (demo) standard.push("profiles", "practice-coach");
      if (hasReports) standard.push("repayment", "financial-workspace");
      setScreen(standard.includes(key) ? key : "dashboard");
    }
    if (!first || location.hash) restore();
    window.addEventListener("popstate", restore);
    window.addEventListener("hashchange", restore);
    return () => {
      window.removeEventListener("popstate", restore);
      window.removeEventListener("hashchange", restore);
    };
  }, [demo, hasReports, first]);
  useEffect(() => {
    const node = document.getElementById(screen);
    if (screen === "profiles")
      node?.querySelector("details")?.setAttribute("open", "");
    if (["reports", "repayment", "financial-workspace"].includes(screen)) {
      const control = node?.querySelector<HTMLButtonElement>(
        "button[aria-expanded]",
      );
      if (control?.getAttribute("aria-expanded") === "false") control.click();
    }
    if (screen === "practice-coach" && !node?.querySelector("textarea"))
      node?.querySelector<HTMLButtonElement>("button")?.click();
    const main = document.getElementById("dashboard");
    main?.scrollTo({ top: 0 });
    if (screen === "insights") input.current?.focus({ preventScroll: true });
    else if (!node?.contains(document.activeElement))
      document.getElementById("screenTitle")?.focus({ preventScroll: true });
  }, [screen]);
  function navigate(_label: string, id: string) {
    setMobileExpanded(false);
    setSearchOpen(false);
    setQuery("");
    if (id === "trends") showExample(false);
    if (screen !== id)
      window.history.pushState(
        null,
        "",
        location.pathname +
          location.search +
          (id === "dashboard" ? "" : "#" + id),
      );
    setScreen(id);
    document.getElementById("dashboard")?.scrollTo({ top: 0 });
  }
  const filtered = [
    ...groups,
    {
      title: "More",
      links: [
        ...destinations
          .slice(9)
          .map(([section, label]) => ({ label, section })),
        ...(snapshot && snapshot !== "unavailable"
          ? snapshot.accounts.map((a, i) => ({
              label: String(i + 1) + ". " + a.name,
              section: "credit",
            }))
          : []),
      ],
    },
  ]
    .flatMap((g) =>
      g.links.map((l) => ({
        title: l.label,
        type: g.title,
        action: () => navigate(l.label, l.section),
      })),
    )
    .filter((r) => r.title.toLowerCase().includes(query.trim().toLowerCase()));
  useEffect(() => {
    if (detail) dialog.current?.showModal();
    else dialog.current?.close();
  }, [detail]);
  function openHub() {
    navigate("Coach", "coach");
  }
  function sendChat() {
    if (!draft.trim()) return;
    const coach = document.getElementById(
      demo ? "practice-coach" : "score-coach",
    );
    coach?.dispatchEvent(
      new CustomEvent("coach-topic", { detail: { message: draft.trim() } }),
    );
    navigate("", demo ? "practice-coach" : "model");
    setDraft("");
  }
  const cards = [
    {
      icon: "💡",
      title: "Model check",
      text: count
        ? "Net change of " + signed(delta) + " points over the full simulation."
        : "Add a scenario to compare its effect with your starting points.",
      action: "Review scenarios",
      run: () => navigate("Scenario lab", "model"),
    },
    {
      icon: "📊",
      title: "Credit report",
      text: "Use your report to check balances and due dates. Model points are not a bureau score.",
      action: "Review reports",
      run: () => navigate("Credit reports", "reports"),
    },
  ];
  const visible = loan
      ? estimate.rows.slice(0, period).map((row) => ({
          label: new Date(row.paymentDate + "T00:00:00Z").toLocaleDateString(
            "en-US",
            { month: "short", year: "numeric", timeZone: "UTC" },
          ),
          score: row.closingBalancePaise / 100,
          base: row.cumulativePrincipalPaise / 100,
        }))
      : timeline.slice(0, period).map((p) => ({ ...p, base })),
    focus = visible[point ?? period - 1] ?? visible[period - 1];
  const distribution = [
    {
      label: "Above",
      value: scores.filter((v) => v > base).length,
      color: "#299868",
    },
    {
      label: "At start",
      value: scores.filter((v) => v === base).length,
      color: "#ffb542",
    },
    {
      label: "Below",
      value: scores.filter((v) => v < base).length,
      color: "#ec5252",
    },
  ];
  const links = [
    ["Schedule", "Months with events", months, 24, "Scenario lab", "model"],
    [
      "Point range",
      "Spread across 24 months",
      peak - low,
      550,
      "Point trends",
      "trends",
    ],
    [
      "Monthly position",
      "Months compared with the starting level",
      saved,
      Math.max(saved, count, 1),
      "Scenario lab",
      "model",
    ],
    [
      "Monthly activity",
      "Scheduled actions",
      timeline.reduce((n, p) => n + p.events.length, 0),
      24,
      "Scenario lab",
      "model",
    ],
    [
      "Model movement",
      "Change from start",
      delta,
      550,
      "Point trends",
      "trends",
    ],
    ["Review", "Credit report tools", 0, 1, "Credit reports", "reports"],
  ] as const;

  return (
    <div
      data-theme={dark ? "dark" : "light"}
      data-onboarding={screen === "setup" ? "true" : undefined}
      className="fcGlass group/app relative flex h-dvh min-h-0 w-full gap-[1rem] overflow-hidden bg-[#e4effa] p-[.75rem] font-flow text-base text-black group-data-[theme=dark]/app:text-white [&[data-theme=dark]]:bg-slate-950 [&[data-theme=dark]]:text-slate-100"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-cover bg-center group-data-[theme=dark]/app:opacity-20"
        style={{ backgroundImage: `url(${path("backdrop")})` }}
      />
      <aside
        data-compact={slim}
        data-expanded={mobileExpanded}
        onMouseEnter={() => {
          if (
            compact &&
            compactArmed &&
            matchMedia("(min-width: 940px)").matches
          )
            setPreview(true);
        }}
        onMouseLeave={() => {
          setPreview(false);
          setCompactArmed(true);
        }}
        className={`group/side relative z-20 flex h-full w-[4.125rem] shrink-0 flex-col overflow-hidden pt-[1.5rem] transition-[width] duration-300 ease-out ${slim ? "" : "min-[940px]:w-[13.9375rem]"} ${mobileExpanded ? "max-[939px]:absolute max-[939px]:inset-y-[.75rem] max-[939px]:z-40 max-[939px]:h-auto max-[939px]:w-[14rem] max-[939px]:backdrop-blur-xl" : ""} ${glass}`}
        aria-label="Workspace sidebar"
      >
        <button
          type="button"
          aria-label="Toggle sidebar"
          onClick={() => {
            if (matchMedia("(max-width: 939px)").matches) {
              setMobileExpanded(!mobileExpanded);
              return;
            }
            setCompact(!compact);
            setPreview(false);
            setCompactArmed(compact);
          }}
          className={`flex min-h-[3.125rem] w-full cursor-pointer items-center justify-center gap-[.5rem] px-[.5rem] hover:bg-white/80 group-data-[theme=dark]/app:hover:bg-white/15 min-[940px]:group-data-[compact=false]/side:justify-start min-[940px]:group-data-[compact=false]/side:px-[1.5rem] ${transition}`}
        >
          <Image
            unoptimized
            src="/icon.svg"
            alt=""
            width={34}
            height={34}
            className="size-[2.125rem] shrink-0"
          />
          <span
            className={`min-w-0 flex-1 text-left font-flow-medium leading-[1.1] font-medium min-[940px]:group-data-[compact=false]/side:block ${mobileExpanded ? "max-[939px]:block" : ""} hidden`}
          >
            <span className="block text-[.875rem]">FinCreds</span>
            <span
              className={`mt-[.125rem] block truncate text-[.75rem] ${muted}`}
            >
              Workspace
            </span>
          </span>
          <span className="hidden size-[1.5rem] shrink-0 items-center justify-center rounded-[.5rem] bg-white min-[940px]:group-data-[compact=false]/side:flex">
            <Chevron />
          </span>
        </button>
        <nav
          className="mt-[1.5rem] min-h-0 flex-1 overflow-x-hidden overflow-y-auto [scrollbar-width:thin]"
          aria-label="Dashboard navigation"
        >
          {groups.map((group, i) => (
            <div key={group.title} className="mb-[1.5rem]">
              <ArtImage
                name={slim ? "compactDivider" : "divider"}
                className={`${i ? "opacity-65" : ""} h-px w-full`}
              />
              <p
                title={group.title}
                className="mx-auto mt-[1.5rem] mb-[.5rem] w-[2.05rem] truncate font-flow-medium text-[.75rem] leading-[1.1] font-medium text-black/35 group-data-[theme=dark]/app:text-slate-300 min-[940px]:group-data-[compact=false]/side:mx-[1.5rem] min-[940px]:group-data-[compact=false]/side:w-auto"
              >
                {group.title}
              </p>
              <div className="grid gap-[.5rem]">
                {group.links.map((link) => (
                  <button
                    type="button"
                    key={link.label}
                    title={link.label}
                    aria-label={link.label}
                    aria-current={
                      active === link.label ? "location" : undefined
                    }
                    onClick={() => navigate(link.label, link.section)}
                    className={`relative flex h-[2.125rem] w-full cursor-pointer items-center justify-center gap-[.5rem] text-left hover:bg-white/80 hover:text-black group-data-[theme=dark]/app:hover:bg-white/15 group-data-[theme=dark]/app:hover:text-white min-[940px]:group-data-[compact=false]/side:justify-start min-[940px]:group-data-[compact=false]/side:px-[1.5rem] ${transition} ${active === link.label ? "" : muted}`}
                  >
                    {active === link.label && (
                      <span className="absolute inset-y-0 left-0 w-[.25rem] rounded-r-full bg-[#6531f7] shadow-[0_0_8px_#6531f7aa]" />
                    )}
                    <span
                      className="grid size-[1.125rem] shrink-0 place-items-center group-data-[theme=dark]/app:brightness-0 group-data-[theme=dark]/app:invert"
                      style={
                        link.icon === "integrations"
                          ? {
                              maskImage: `url(${path("integrationMask")})`,
                              maskPosition: "center",
                            }
                          : undefined
                      }
                    >
                      <ArtImage name={link.icon} className="w-full" />
                    </span>
                    <span
                      className={`hidden truncate min-[940px]:group-data-[compact=false]/side:block ${mobileExpanded ? "max-[939px]:block" : ""}`}
                    >
                      {link.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </nav>
        <button
          type="button"
          title="Ask the coach"
          aria-label="Ask the coach"
          onClick={() => openHub()}
          className={`mx-auto mb-[.75rem] flex min-h-[2.625rem] w-[2.625rem] shrink-0 cursor-pointer items-center justify-center gap-[.75rem] rounded-full min-[940px]:group-data-[compact=false]/side:w-[calc(100%-1.5rem)] min-[940px]:group-data-[compact=false]/side:justify-start min-[940px]:group-data-[compact=false]/side:px-[.875rem] ${glow} ${transition}`}
        >
          <ArtImage name="bot" className="w-[.9844rem]" />
          <span className="hidden flex-1 text-center min-[940px]:group-data-[compact=false]/side:block">
            Ask the coach
          </span>
        </button>
      </aside>
      <main
        id="dashboard"
        className={`relative z-10 min-w-0 flex-1 overflow-x-hidden overflow-y-auto [scrollbar-width:none] ${mobileExpanded ? "max-[939px]:ml-[5.125rem]" : ""}`}
      >
        <div className="flowBar sticky top-0 z-30 mb-[1rem] flex flex-wrap items-center justify-between gap-[.5rem]">
          <div
            role="search"
            className={`relative flex h-[2.625rem] min-w-[9rem] flex-[1_1_15rem] items-center gap-[.625rem] rounded-full px-[.875rem] backdrop-blur-md hover:bg-white/60 focus-within:bg-white/60 min-[940px]:max-w-[44.75rem] ${glass} ${transition}`}

            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget))
                setSearchOpen(false);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setSearchOpen(false);
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                const els = Array.from(
                  e.currentTarget.querySelectorAll<HTMLElement>("input,button"),
                );
                els[
                  (els.indexOf(document.activeElement as HTMLElement) +
                    (e.key === "ArrowDown" ? 1 : els.length - 1)) %
                    els.length
                ]?.focus();
              }
            }}
          >
            <ArtImage name="search" className="w-[.9375rem] shrink-0" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              onFocus={() => setSearchOpen(true)}
              aria-label="Search tools and reports"
              type="search"
              onKeyDown={(e) => {
                if (e.key === "Enter" && query.trim()) filtered[0]?.action();
              }}
              aria-controls="search-results"
              placeholder="Search…"
              className="w-full min-w-0 rounded-sm placeholder:text-black/30 focus-visible:outline-violet-500 group-data-[theme=dark]/app:placeholder:text-slate-300"
            />
            {searchOpen && query.trim() && (
              <div
                id="search-results"
                className="absolute inset-x-0 top-full mt-2 max-h-64 overflow-y-auto rounded-2xl bg-white p-2 text-sm text-black shadow-lg"
              >
                {filtered.length ? (
                  filtered.map((result, i) => (
                    <button
                      type="button"
                      className="flex min-h-11 w-full cursor-pointer flex-wrap items-center justify-between gap-1 rounded-xl px-3 text-left hover:bg-violet-100"
                      key={result.title + i}
                      onClick={() => {
                        setSearchOpen(false);
                        result.action();
                      }}
                    >
                      <span>{result.title}</span>
                      <span className="text-xs text-slate-600">
                        {result.type}
                      </span>
                    </button>
                  ))
                ) : (
                  <p className="p-3">No matches for “{query}”.</p>
                )}
              </div>
            )}
          </div>
          <div className="flex items-center gap-[.625rem]">
            <div
              className={`flex h-[2.625rem] items-center gap-[.25rem] rounded-full p-[.25rem] backdrop-blur-md ${glass}`}
              aria-label="Color scheme"
            >
              {(
                [
                  ["sun", false],
                  ["moon", true],
                ] as const
              ).map(([icon, value]) => (
                <button
                  type="button"
                  key={icon}
                  aria-label={value ? "Dark mode" : "Light mode"}
                  aria-pressed={dark === value}
                  onClick={() => theme(value)}
                  className={`grid size-[2.125rem] cursor-pointer place-items-center rounded-full hover:bg-white/80 ${dark === value ? "bg-white" : "opacity-55"}`}
                >
                  <ArtImage
                    name={icon}
                    className={value ? "w-[.694rem]" : "w-[1.1rem]"}
                  />
                </button>
              ))}
            </div>
            <button
              type="button"
              aria-label="Notifications"
              onClick={() => navigate("", "alerts")}
              className={`grid size-[2.625rem] cursor-pointer place-items-center rounded-full backdrop-blur-md hover:bg-white/80 ${glass} ${transition}`}
            >
              <ArtImage name="bell" className="w-[1.125rem]" />
            </button>
            <button
              type="button"
              aria-label="Open Ask the coach"
              onClick={() => openHub()}
              className={`grid size-[2.625rem] cursor-pointer place-items-center rounded-full ${glow} ${transition}`}
            >
              <ArtImage name="bot" className="w-[.9844rem]" />
            </button>
            {demo ? (
              <button
                type="button"
                aria-label="Practice account"
                onClick={() =>
                  setDetail({
                    title: "Practice workspace",
                    body: (
                      <a className="underline" href="/login">
                        Sign in to FinCreds
                      </a>
                    ),
                  })
                }
                className="size-[2.625rem] overflow-hidden rounded-full"
              >
                <ArtImage name="avatar" className="size-full object-cover" />
              </button>
            ) : (
              <UserNav email={email} />
            )}
          </div>
        </div>
        <div className="flowScreens" data-screen={screen}>
          <header className="screenHeader">
            {screen !== "dashboard" && (
              <button onClick={() => navigate("Dashboard", "dashboard")}>
                <Chevron /> Back to overview
              </button>
            )}
            <h1 id="screenTitle" tabIndex={-1}>
              {screen === "dashboard"
                ? demo
                  ? "Welcome to FinCreds"
                  : "Welcome back"
                : active}
            </h1>
            {screen !== "dashboard" && <p>{instructions[screen]}</p>}
          </header>
          {warning && <p role="status">{warning}</p>}
          <Companion
            initial={engagement}
            owner={accountId}
            edit={edit}
            onBudget={setEdit}
            key={demo ? selected : accountId}
            screen={screen}
            go={(s) => navigate("", s)}
            index={demo ? selected : undefined}
            select={setProfile}
            view={snapshot}
            dark={dark}
            theme={theme}
          />
          <DashboardGuide
            accountId={accountId}
            overview={snapshot}
            profile={demo ? profiles[selected] : undefined}
            navigate={navigate}
          />
          <div className="guideLab">
            <h2>Practice with numbers</h2>
            <p>
              Points below are hypothetical. They do not predict or change a
              bureau score.
            </p>
            <button onClick={() => navigate("Scenario lab", "model")}>
              Create a scenario <Chevron />
            </button>
          </div>
          <div className="flowKpis grid grid-cols-1 gap-[1rem] min-[420px]:grid-cols-2 min-[700px]:grid-cols-3 min-[940px]:grid-cols-5">
            {kpis.map((metric) => (
              <MetricCard key={metric.name} metric={metric} open={setDetail} />
            ))}
          </div>
          <div className="screenPanels">
            {screen === "trends" && (
              <section id="trends" className={glass + " min-w-0 p-3"}>
                <div className="flex flex-wrap gap-2 items-center justify-between mb-3">
                  <h2>
                    {loan ? "Sample loan · ₹5 lakh" : "Illustrative points"}
                  </h2>
                  {demo && !count && (
                    <button
                      className="text-xs underline underline-offset-4"
                      onClick={() => {
                        showExample(!loan);
                        setSeries([true, true]);
                        select(null);
                      }}
                    >
                      {loan ? "View points" : "View loan"}
                    </button>
                  )}
                  <button
                    type="button"
                    className="flex items-center gap-2 text-sm"
                    onClick={() => {
                      select(null);
                      setPeriod(period === 24 ? 12 : 24);
                    }}
                  >
                    {period} months <Chevron direction="down" />
                  </button>
                </div>
                <div className={inner + " px-2 py-3"}>
                  <div className="flex flex-wrap gap-4 text-xs px-3 mb-3">
                    {(loan
                      ? ["Balance", "Principal repaid"]
                      : ["Simulation", "Starting level"]
                    ).map((s, i) => (
                      <button
                        key={s}
                        aria-pressed={series[i]}
                        onClick={() =>
                          setSeries(
                            series.map((v, j) =>
                              j === i ? !v : v || series[i],
                            ),
                          )
                        }
                        className="flex items-center gap-2 aria-[pressed=false]:opacity-50"
                      >
                        <span
                          className={
                            "h-1 w-6 rounded " +
                            (i ? "bg-orange-400" : "bg-violet-600")
                          }
                        />
                        {s}
                      </button>
                    ))}
                  </div>
                  <ResponsiveContainer width="100%" height={204} minWidth={0}>
                    <LineChart
                      data={visible}
                      onMouseMove={(e) => {
                        if (e.activeTooltipIndex != null)
                          select(Number(e.activeTooltipIndex));
                      }}
                      margin={{ top: 12, right: 16, left: -16 }}
                    >
                      <CartesianGrid
                        vertical={false}
                        stroke="#8786a744"
                        strokeDasharray="4 4"
                      />
                      <XAxis
                        dataKey="label"
                        tickFormatter={(v) => v.slice(0, 3)}
                        fontSize={11}
                        tickLine={false}
                        axisLine={false}
                        minTickGap={18}
                        stroke="currentColor"
                      />
                      <YAxis
                        tickFormatter={(v) =>
                          loan ? "₹" + v / 100000 + "L" : String(v)
                        }
                        domain={
                          loan
                            ? [0, 500000]
                            : [
                                Math.max(300, low - 25),
                                Math.min(850, peak + 25),
                              ]
                        }
                        fontSize={11}
                        axisLine={false}
                        tickLine={false}
                        stroke="currentColor"
                      />
                      <Tooltip
                        contentStyle={{ borderRadius: 14, color: "#111" }}
                      />
                      <Line
                        type="monotone"
                        name={loan ? "Principal repaid (₹)" : "Starting level"}
                        hide={!series[1]}
                        dataKey="base"
                        stroke="#f89936"
                        strokeWidth={3}
                        dot={false}
                        strokeDasharray="6 5"
                        isAnimationActive={false}
                      />
                      <Line
                        type="monotone"
                        name={loan ? "Balance (₹)" : "Simulation"}
                        hide={!series[0]}
                        dataKey="score"
                        stroke="#6531f7"
                        dot={{ r: 2 }}
                        strokeWidth={2.5}
                        isAnimationActive={false}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                  <div className="flex flex-wrap items-center justify-between px-3 gap-2 text-xs">
                    <span>
                      {focus.label} ·{" "}
                      {loan
                        ? "₹" +
                          focus.score.toLocaleString("en-IN") +
                          " · 12% p.a. · 36 mo"
                        : focus.score + " pts"}
                    </span>
                    <input
                      aria-label="Inspect model month"
                      type="range"
                      min={0}
                      max={period - 1}
                      value={point ?? period - 1}
                      onChange={(e) => select(+e.target.value)}
                      className="accent-violet-600 max-w-full"
                    />
                  </div>
                </div>
              </section>
            )}
            <section
              id="insights"
              className={`flex min-h-[21.625rem] min-w-0 flex-col justify-between gap-[1rem] overflow-hidden p-[1rem] ${glass}`}
            >
              <h2 className="text-[1.125rem] leading-[1.1]">Ask the coach</h2>
              <div
                className="-mr-[1rem] flex snap-x gap-[.875rem] overflow-x-auto pr-[1rem] [scrollbar-width:none]"
                tabIndex={0}
                aria-label="AI insight cards"
              >
                {cards.map((insight, i) => (
                  <article
                    key={insight.title}
                    className={`flex min-h-[9.625rem] w-[17.5rem] shrink-0 snap-start flex-col gap-[.7rem] p-[1rem] ${inner}`}
                  >
                    <h3 className={heading}>
                      <span aria-hidden="true">{insight.icon}</span>{" "}
                      {insight.title}
                    </h3>
                    <Tip danger={i === 0} className="text-[.875rem]">
                      {insight.text}
                    </Tip>
                    <button
                      type="button"
                      onClick={insight.run}
                      className={`mt-auto flex min-h-[1.5rem] cursor-pointer items-center justify-between rounded-[.5rem] text-left text-[.75rem] hover:bg-white/80 hover:text-black ${muted} ${transition}`}
                    >
                      {insight.action}
                      <span className="flex size-[1.5rem] items-center justify-center rounded-[.5rem] bg-white/70">
                        <Chevron />
                      </span>
                    </button>
                  </article>
                ))}
              </div>
              <div
                role="group"
                aria-label="Coach draft"
                className="flex items-center gap-[.5rem]"
              >
                <input
                  ref={input}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.nativeEvent.isComposing)
                      sendChat();
                  }}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={500}
                  placeholder="Draft a coach question…"
                  aria-label="Chat with AI"
                  className={`h-[3.125rem] min-w-0 flex-1 px-[1rem] placeholder:text-black/45 hover:bg-white/65 focus:bg-white/65 group-data-[theme=dark]/app:placeholder:text-slate-300 ${inner} ${transition}`}
                />
                <button
                  type="button"
                  onClick={sendChat}
                  aria-label="Review in coach"
                  disabled={!draft.trim()}
                  className={`grid size-[3.125rem] shrink-0 cursor-pointer place-items-center rounded-[1rem] disabled:cursor-not-allowed disabled:bg-black/25 disabled:shadow-none ${glow} ${transition}`}
                >
                  <ArtImage name="send" className="w-[1.125rem] rotate-180" />
                </button>
              </div>
            </section>
          </div>
          <details className="flowMore">
            <summary>Show detailed simulation charts</summary>
            <div className="flowLower">
              {links.map(([title, caption, n, total, label, id], i) => (
                <section className={glass + " p-4 min-w-0"} key={title}>
                  <div className="flex justify-between gap-2 items-center mb-3">
                    <h2>{title}</h2>
                    <button
                      aria-label={"Explore " + title}
                      onClick={() => navigate(label, id)}
                      className="bg-white size-7 grid place-items-center rounded-lg"
                    >
                      <Chevron />
                    </button>
                  </div>
                  <div className={inner + " p-4 flowData"}>
                    {i === 0 ? (
                      <div
                        className="flowRing"
                        style={{
                          background:
                            "conic-gradient(#6531f7 " +
                            (n / total) * 100 +
                            "%,#c5b3fb 0)",
                        }}
                      >
                        <b>{n} / 24</b>
                      </div>
                    ) : i === 1 ? (
                      <div className="grid gap-2">
                        {[
                          ["High", peak],
                          ["Start", base],
                          ["Low", low],
                        ].map(([l, v]) => (
                          <div key={l}>
                            <div className="flex justify-between text-xs">
                              <span>{l}</span>
                              {v} pts
                            </div>
                            <div className="bg-violet-200 rounded-full">
                              <div
                                style={{
                                  width: ((Number(v) - 300) / 550) * 100 + "%",
                                }}
                                className="h-2 bg-violet-600 rounded-full"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : i === 2 ? (
                      <div className="grid gap-3">
                        <strong className="text-3xl text-center">
                          {end} pts
                        </strong>
                        <div className="flex rounded-full overflow-hidden h-3">
                          {distribution.map((d) => (
                            <span
                              key={d.label}
                              style={{ flex: d.value, background: d.color }}
                            />
                          ))}
                        </div>
                        <div className="flex justify-between gap-2">
                          {distribution.map((d) => (
                            <span key={d.label} className="grid gap-1 text-xs">
                              <span>
                                <i
                                  className="inline-block size-2 rounded-full"
                                  style={{ background: d.color }}
                                />{" "}
                                {d.label}
                              </span>
                              <b>{d.value} mo</b>
                            </span>
                          ))}
                        </div>
                      </div>
                    ) : i === 3 ? (
                      <div className="flex items-end h-20 gap-1">
                        {timeline.map((p) => (
                          <button
                            key={p.label}
                            title={
                              p.label + " · " + p.events.length + " events"
                            }
                            aria-label={"Inspect " + p.label}
                            onClick={() => {
                              setPeriod(24);
                              select(timeline.indexOf(p));
                              navigate("Point trends", "trends");
                            }}
                            style={{
                              height:
                                Math.max(
                                  6,
                                  (p.events.length / Math.max(count, 1)) * 100,
                                ) + "%",
                            }}
                            className="flex-1 rounded bg-violet-500"
                          />
                        ))}
                      </div>
                    ) : i === 4 ? (
                      <div>
                        <svg
                          aria-label="24 month point movement"
                          role="img"
                          className="w-full h-16"
                          viewBox="0 0 240 64"
                          preserveAspectRatio="none"
                        >
                          <polyline
                            points={scores
                              .map((v, j) =>
                                [
                                  (j * 240) / 23,
                                  32 -
                                    ((v - base) * 28) /
                                      Math.max(1, peak - base, base - low),
                                ].join(","),
                              )
                              .join(" ")}
                            stroke="#8351ff"
                            strokeWidth={3}
                            fill="none"
                          />
                        </svg>
                        <div className="flex justify-between items-center">
                          <strong className="text-3xl">{signed(n)} pts</strong>
                          <span>
                            {base} → {end}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-4 items-center">
                        <ArtImage name="funnel" className="w-1/3 max-w-32" />
                        <div className="grid gap-2 text-sm">
                          <span>
                            1.{" "}
                            {demo
                              ? "Practice with a sample"
                              : "Import your report"}
                          </span>
                          <span>2. Check account details</span>
                          <span>3. Review findings</span>
                          <button
                            className="underline text-left font-medium"
                            onClick={() => navigate(label, id)}
                          >
                            Open report center
                          </button>
                        </div>
                      </div>
                    )}
                    <Tip className="mt-3 text-xs">
                      {caption}
                      {i === 3 ? " · " + n : ""}
                    </Tip>
                  </div>
                </section>
              ))}
            </div>
          </details>
          <div className="flowWork">
            {demo && (
              <div id="profiles">
                <FinancialPreview
                  edit={edit}
                  selected={selected}
                  set={setProfile}
                />
                <button
                  className="guideBack"
                  onClick={() => navigate("Dashboard", "dashboard")}
                >
                  View this profile on the dashboard
                </button>
              </div>
            )}
            {children}
          </div>
        </div>
      </main>
      <Dock screen={screen} go={(s) => navigate("", s)} />
      <dialog
        ref={dialog}
        onClose={() => setDetail(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setDetail(null);
        }}
        aria-labelledby="detail-title"
        className="fixed inset-0 m-auto max-h-[85dvh] w-[min(32rem,calc(100%-2rem))] overflow-y-auto rounded-[1.25rem] bg-white p-6 text-base text-slate-950 shadow-2xl backdrop:bg-slate-950/35"
      >
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2
            id="detail-title"
            className="font-flow-semibold text-xl font-semibold"
          >
            {detail?.title}
          </h2>
          <button
            type="button"
            aria-label="Close dialog"
            onClick={() => setDetail(null)}
            className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-slate-100 text-2xl hover:bg-violet-100"
          >
            ×
          </button>
        </div>
        <div>{detail?.body}</div>
      </dialog>
    </div>
  );
}

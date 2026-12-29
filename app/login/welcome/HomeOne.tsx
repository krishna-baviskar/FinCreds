"use client";
import { useState, useRef, useLayoutEffect, type ReactNode } from "react";
import {
  X,
  ArrowRight,
  ArrowLeft,
  Check,
  Star,
  Zap,
  ChartNoAxesCombined,
  FileText,
  ShieldCheck,
  Bell,
  CalendarDays,
  MessagesSquare,
  Wallet,
  Plus,
  Percent,
  Scale,
  ScanLine,
} from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/inter";
import "./home-one.css";
import "./sections.css";
function Art({ name }: { name: string }) {
  return (
    <span
      className="xArt"
      aria-hidden="true"
      style={{ backgroundImage: "url(/home-one/" + name + ".webp)" }}
    />
  );
}

const tools = [
  {
    icon: FileText,
    name: "Credit report",
    title: "Review the source",
    body: "Review the bureau, score and report date before saving a score from a PDF.",
    url: "#report-guide",
  },
  {
    icon: ChartNoAxesCombined,
    name: "Card calculator",
    title: "Compare repayments",
    body: "Model an extra payment and see the effect on your outstanding balance and credit use.",
    url: "#lab",
  },
  {
    icon: CalendarDays,
    name: "My plan",
    title: "Plan the next step",
    body: "Start with mandatory dues, set a budget and review each action before activating your plan.",
    url: "#report-guide",
  },
  {
    icon: Bell,
    name: "Bill reminders",
    title: "See upcoming dues",
    body: "Compare cash on hand with scheduled obligations. A payment record never sends money.",
    url: "#tools",
  },
  {
    icon: MessagesSquare,
    name: "AI coach",
    title: "Ask a question",
    body: "Ask Finny to turn your bills and spending into a plan you can review.",
    url: "#coach",
  },
  {
    icon: ShieldCheck,
    name: "Report checks",
    title: "Check for errors",
    body: "Check unfamiliar accounts against your statements. Contact the lender or bureau directly to report errors.",
    url: "#report-guide",
  },
];
const cases = [
  ["01", "First report", "Which fields should I review?", 0],
  ["03", "Shared expenses", "What’s left after monthly bills?", 1],
  ["04", "New goal", "Can I fit a goal into my plan?", 2],
  ["05", "Changing income", "Which payments are due soon?", 3],
  ["06", "Credit questions", "What affects my credit use?", 4],
  ["07", "Account review", "What if a balance looks wrong?", 5],
  ["08", "Extra savings", "What changes if I pay more?", 1],
] as const;
const stepInfo = [
  [
    "Review your report",
    "Enter the score, bureau and date from your latest report in the app.",
  ],
  [
    "Compare your options",
    "List your bills and monthly expenses. Check what is left before planning extra payments.",
  ],
  [
    "Choose your next action",
    "Review a draft, confirm what you can afford and track progress against your next report.",
  ],
];
const stories = [
  [
    "Where does my score come from?",
    "Enter the score shown on your credit report or review a score imported from a PDF.",
    "Check the bureau and report date.",
  ],
  [
    "How do I track an EMI?",
    "Add the instalment amount and due date. Mark it paid once your lender confirms payment.",
    "Recording a payment does not move money.",
  ],
  [
    "Can I update my plan?",
    "Tell Finny what changed and review the proposed update before saving.",
    "You decide which changes to accept.",
  ],
];
function Preview({ light = false }: { light?: boolean }) {
  const [active, select] = useState(0);
  return (
    <div className={"fxBoard " + (light ? "light" : "")}>
      <aside>
        <b>FinCreds</b>
        {tools.map((t) => (
          <a key={t.name} href={t.url}>
            <t.icon size={17} />
            {t.name}
          </a>
        ))}
      </aside>
      <div>
        <div className="fxLine">
          <strong>FinCreds</strong>
          <small>Mobile app guide</small>
        </div>
        {!light && <div className="fxBoardTitle">Your credit plan</div>}
        <div className="fxMetrics">
          {[
            ["Score", "Track"],
            ["Bills", "Review"],
            ["Spending", "Check"],
            ["Plan", "Update"],
          ].map(([k, v]) => (
            <div key={k}>
              {k}
              <b>{v}</b>
            </div>
          ))}
        </div>
        <div className="fxPlot">
          <div>
            <b>Getting started</b>
            <p>Choose a step</p>
            {stepInfo.map(([label], i) => (
              <button
                key={label}
                aria-pressed={active === i}
                onClick={() => select(i)}
              >
                <span style={{ gridColumn: "1 / -1" }}>{label}</span>
              </button>
            ))}
          </div>
          <div aria-live="polite">
            <b>{stepInfo[active][0]}</b>
            <p>{stepInfo[active][1]}</p>
          </div>
        </div>
        <small>
          FinCreds uses the details you provide. It does not fetch a live credit
          score.
        </small>
      </div>
    </div>
  );
}

export function HomeOne({
  header,
  tour,
  deck,
  simulator,
  coach,
  answers,
  closing,
}: {
  header: ReactNode;
  tour: ReactNode;
  deck: ReactNode;
  simulator: ReactNode;
  coach: ReactNode;
  answers: ReactNode;
  closing: ReactNode;
}) {
  const el = useRef<HTMLDivElement>(null);
  const [step, pick] = useState(0),
    [active, change] = useState(0),
    [story, show] = useState(0),
    [mode, choose] = useState(0),
    [question, expand] = useState(-1);
  const tool = tools[active];
  const rail = useRef<HTMLDivElement>(null);
  const caseTrack = useRef<HTMLDivElement>(null);
  const dashboard = useRef<HTMLDialogElement>(null);
  const [live, setLive] = useState(false),
    [more, toggleMore] = useState(false);
  function move(dir: number) {
    const r = rail.current;
    if (!r) return;
    const end = r.scrollWidth - r.clientWidth;
    const x = r.scrollLeft;
    const left =
      dir < 0 && x <= 1
        ? end
        : dir > 0 && x >= end - 1
          ? 0
          : x + dir * ((r.firstElementChild?.clientWidth || 300) + 16);
    r.scrollTo({
      left,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const mm = gsap.matchMedia();
    mm.add(
      "(prefers-reduced-motion: no-preference)",
      () => {
        const scrollTrigger = {
          trigger: ".fxHero",
          start: "top top",
          end: "center top",
          scrub: 0.4,
          invalidateOnRefresh: true,
        };
        gsap.from(".fxPreview", {
          scale: () =>
            innerWidth >= 1200
              ? Math.max(0.5, Math.min(0.64, innerWidth / 2960))
              : 1,
          y: 0,
          ease: "none",
          scrollTrigger,
        });
        gsap.fromTo(
          ".fxPreview",
          {
            clipPath: () =>
              innerWidth >= 1200 ? "inset(0% 0% 55% 0%)" : "inset(0% 0% 0% 0%)",
          },
          { clipPath: "inset(0% 0% 0% 0%)", ease: "power2.out", scrollTrigger },
        );
        gsap.to(".fxHills", {
          scale: () => (innerWidth >= 1200 ? 2 : 1),
          yPercent: () => (innerWidth >= 1200 ? 110 : 0),
          opacity: 0,
          ease: "none",
          scrollTrigger,
        });
        ScrollTrigger.create({
          trigger: ".xCompare",
          start: "center 40%",
          onEnter: () => choose(1),
          onLeaveBack: () => choose(0),
        });
        gsap.from(".xStats a", {
          scale: 0.88,
          y: 45,
          opacity: 0,
          stagger: 0.075,
          duration: 0.55,
          scrollTrigger: { trigger: ".xStats", start: "top 83%", once: true },
        });
        gsap.from(".xOrbit button", {
          y: () => (innerWidth < 900 ? 8 : 42),
          scale: 0.7,
          opacity: 0,
          stagger: 0.06,
          scrollTrigger: { trigger: ".xOrbit", start: "top 86%", once: true },
        });
        gsap.utils.toArray<HTMLElement>(".fxSection").forEach((n) =>
          gsap.from(n, {
            y: 36,
            opacity: 0,
            duration: 0.65,
            scrollTrigger: { trigger: n, start: "top 96%", once: true },
          }),
        );
      },
      el.current!,
    );
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const row = rail.current!,
        track = caseTrack.current!,
        panel = row.parentElement!;
      const header = el.current!.querySelector("header")!;
      let top = 0,
        distance = 0,
        last = -1,
        written = 0,
        origin = 0,
        anchor = 0;
      function sync() {
        if (!distance) return;
        const progress = Math.min(
          1,
          Math.max(0, (top - track.getBoundingClientRect().top) / distance),
        );
        if (progress === last) return;
        const max = row.scrollWidth - row.clientWidth;
        // Keep native swipes, focus navigation and arrow clicks as the new starting point.
        if (last >= 0 && Math.abs(row.scrollLeft - written) > 1) {
          origin = last;
          anchor = row.scrollLeft;
        }
        const next =
          progress === 0
            ? 0
            : progress === 1
              ? max
              : progress < origin
                ? (anchor * progress) / origin
                : anchor +
                  ((max - anchor) * (progress - origin)) / (1 - origin);
        row.scrollLeft = next;
        written = row.scrollLeft;
        last = progress;
      }
      function measure() {
        const minTop = header.offsetTop + header.offsetHeight + 14;
        const room = window.innerHeight - panel.offsetHeight;
        top = Math.max(minTop, (room + minTop) / 2);
        distance =
          room >= minTop
            ? Math.ceil((row.scrollWidth - row.clientWidth) * 0.65)
            : 0;
        track.style.setProperty("--case-top", top + "px");
        track.style.setProperty("--case-distance", distance + "px");
        track.toggleAttribute("data-pinned", distance > 0);
        last = -1;
        origin = 0;
        anchor = 0;
        sync();
      }
      const observer = new ResizeObserver(measure);
      observer.observe(panel);
      observer.observe(header);
      observer.observe(row);
      measure();
      window.addEventListener("resize", measure);
      window.addEventListener("scroll", sync, { passive: true });
      return () => {
        observer.disconnect();
        window.removeEventListener("resize", measure);
        window.removeEventListener("scroll", sync);
        track.removeAttribute("data-pinned");
        track.style.removeProperty("--case-distance");
        track.style.removeProperty("--case-top");
      };
    });
    return () => mm.revert();
  }, []);
  return (
    <div className="homeOne" ref={el}>
      {header}
      <section className="fxHero">
        <div className="fxClouds" />
        <div className="fxLead">
          <h1>
            <b>Credit</b> <span aria-label="AI" role="img" /> <b>Coach</b>
          </h1>
          <p>
            Track bills, monthly instalments and spending in the FinCreds app.
            Ask Finny to help you plan what to pay next.
          </p>
          <div className="fxActions">
            <a className="fxPrimary" href="/signup">
              Get started <ArrowRight size={18} />
            </a>
            <a className="fxSecondary" href={"#tour"}>
              {"Take the tour"}
            </a>
          </div>
          <div className="fxTrust">
            <span>
              <Star />
              Report review
            </span>
            <span>
              <ShieldCheck />
              Optional setup
            </span>
            <span>
              <Zap />
              AI credit insights
            </span>
          </div>
        </div>
        <div className="fxLandscape" aria-hidden="true">
          <div className="fxHills" />
        </div>
        <div className="fxPreview">
          <Preview />
        </div>
      </section>
      <section className="xClients">
        <span className="xKicker">Inside the app</span>
        <div className="xTicker">
          <div>
            {[0, 1].map((j) => (
              <div key={j} aria-hidden="true">
                {tools.map((t) => (
                  <span
                    key={t.name}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      marginInline: 24,
                      whiteSpace: "nowrap",
                    }}
                  >
                    <t.icon />
                    {t.name}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>
      <section id="compare" className="fxSection xCompare">
        <h2>Smarter decisions start with clear data</h2>
        <div className="xDial">
          <button aria-pressed={!mode} onClick={() => choose(0)}>
            Before payment
          </button>
          <button
            className="knob"
            aria-label="Switch comparison"
            onClick={() => choose(1 - mode)}
          >
            <Art name={mode ? "after-icon" : "before-icon"} />
          </button>
          <button aria-pressed={!!mode} onClick={() => choose(1)}>
            After payment
          </button>
        </div>
        <div
          className={"fxRows xRows " + (mode ? "after" : "")}
          aria-live="polite"
        >
          <div>
            <h3>
              {mode ? "Keep your records up to date" : "Check what you owe"}
            </h3>
            {(mode
              ? [
                  "Confirm the payment with your lender",
                  "Mark the bill paid in the app",
                  "Check your next statement for fees",
                  "Update the balance and next due date",
                ]
              : [
                  "Open your latest statement",
                  "Check the amount and due date",
                  "Allow for other bills and essentials",
                  "Make the payment through your provider",
                ]
            ).map((x) => (
              <p key={x}>
                {mode ? <Check /> : <X />}
                {x}
              </p>
            ))}
          </div>
          <div>
            {[
              [mode ? "Paid" : "Due", "Bill status"],
              [mode ? "Update" : "Check", "Card balance"],
            ].map(([n, t]) => (
              <div key={t}>
                <strong>{n}</strong>
                {t}
              </div>
            ))}
          </div>
        </div>
        {simulator}
      </section>
      <section className="fxSection xFeatures" id="features">
        <div className="xSplit">
          <div>
            <span className="xKicker">Core features</span>
            <h2>Everything you need to manage credit</h2>
          </div>
          <div>
            <p>
              Practical tools for tracking your credit, comparing payments and
              planning ahead.
            </p>
            <a href="#workspace" className="xBlack">
              View all features <ArrowRight />
            </a>
          </div>
        </div>
        <div className="xGrid">
          <a href="#report-guide">
            <h3>Report checklist</h3>
            <Art name="vector-05" />
            <div>
              <small>Credit factors</small>
              <small>Account review</small>
            </div>
          </a>
          <a href="#lab">
            <h3>Card calculator</h3>
            <Art name="vector-03" />
          </a>
          <a href="#coach">
            <h3>Finny’s suggestions</h3>
            <strong>PLAN</strong>
            <p>Explore the assumptions behind each recommendation.</p>
          </a>
          <a href="#tools">
            <h3>Credit tracking</h3>
            <p>
              Explore score history <ArrowRight className="inline" size={16} />
            </p>
            <div>
              <Art name="vector-04" />
            </div>
          </a>
          <a href="#tools">
            <h3>Smart alerts</h3>
            <div>
              <Art name="vector-06" />
              <Bell />
              Review upcoming dues
            </div>
          </a>
        </div>
      </section>
      {tour}
      <section className="fxSection xOverview" id="platform">
        <div>
          <button
            className="xBlack"
            aria-haspopup="dialog"
            onClick={() => dashboard.current?.showModal()}
          >
            Open app guide <ArrowRight />
          </button>
          <dialog aria-label="App guide" ref={dashboard}>
            <button
              className="xClose"
              onClick={() => dashboard.current?.close()}
              aria-label="Close guide"
            >
              <X />
            </button>
            <button
              className="xDashboard"
              aria-label="Switch guide style"
              aria-pressed={live}
              onClick={() => setLive(!live)}
            >
              {live ? "Use dark guide" : "Use light guide"} <ArrowRight />
            </button>
            <Preview light={live} />
          </dialog>
          <div className="xNotes">
            {[
              [
                "Your report",
                "See accounts, limits and balances side by side.",
              ],
              ["Your budget", "Compare spending with your monthly budget."],
              [
                "Your next step",
                "Review your plan before confirming a change.",
              ],
            ].map(([n, t], i) => (
              <a href={tools[i].url} key={n}>
                <Art name={["icon-21", "icon-09", "icon-10"][i]} />
                <div>
                  <b>{n}</b>
                  <p>{t}</p>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>
      <section className="fxSection xPair" id="report-guide">
        <div>
          <span className="xKicker">How it works</span>
          <h2>Start with your credit report</h2>
          <p>
            Add a score from your report, record upcoming bills and ask Finny
            for a plan based on your spending.
          </p>
          <div className="xFacts">
            <span>
              <b>3 steps</b>From review to plan
            </span>
            <span>
              <b>In app</b>Review and save
            </span>
          </div>
        </div>
        <div className="xSteps">
          <div>
            {stepInfo.map(([title], i) => (
              <button
                key={title}
                aria-pressed={step === i}
                onClick={() => pick(i)}
              >
                Step 0{i + 1}
              </button>
            ))}
          </div>
          <div key={step} aria-live="polite">
            <Art name={"vector-0" + (step + 2)} />
            <h3>{stepInfo[step][0]}</h3>
            <p>{stepInfo[step][1]}</p>
          </div>
        </div>
      </section>
      <section className="fxSection xPair xSecurity" id="privacy">
        <div>
          <Art name="vector-01" />
          <small>Choose what to share with Finny</small>
        </div>
        <div>
          <span className="xKicker">Security &amp; privacy</span>
          <h2>You control your information</h2>
          <a className="xBlack" href="/signup">
            Get started now
            <ArrowRight />
          </a>
          {[
            "Choose which details to share",
            "Review changes before approval",
            "Keep drafts separate from active plans",
            "Record payments without moving funds",
          ].map((x) => (
            <p key={x}>
              <Check />
              {x}
            </p>
          ))}
        </div>
      </section>
      <div className="caseTrack" ref={caseTrack} id="cases">
        <section className="fxSection xCases">
          <span className="xKicker">Everyday questions</span>
          <h2>Who this platform is built for</h2>
          <div className="xRail" ref={rail}>
            {cases.map(([id, name, text, i]) => (
              <a key={id} href={tools[i].url}>
                <Art name={"use-case-" + id} />
                <div
                  style={{
                    backgroundImage: "url(/home-one/use-case-" + id + ".webp)",
                  }}
                >
                  <div>
                    <h3>{name}</h3>
                    <p>{tools[i].body}</p>
                    <b>{text}</b>
                    <span>{tools[i].name} ↗</span>
                  </div>
                </div>
              </a>
            ))}
          </div>
          <div className="xActions">
            <button aria-label="Previous use case" onClick={() => move(-1)}>
              <ArrowLeft />
            </button>
            <div className="xTags">
              <a href="#report-guide">Credit reports</a>
              <a href="#lab">Calculator</a>
              <a href="#coach">AI coach</a>
              <a href="#privacy">Privacy</a>
            </div>
            <button aria-label="Next use case" onClick={() => move(1)}>
              <ArrowRight />
            </button>
          </div>
        </section>
      </div>
      <p className="xQuote">
        Start with the next bill due. Then check what you need for the rest of
        the month.
      </p>
      <section className="fxSection xWorkspace" id="workspace">
        <span className="xKicker">App features</span>
        <h2>Find the right tool for your next step</h2>
        <p>Choose a FinCreds tool to see how it fits into your credit plan.</p>
        <a className="fxPrimary" href={tool.url}>
          Explore {tool.name}
          <ArrowRight />
        </a>
        <div className="xOrbit">
          {tools.map((t, i) => (
            <button
              key={t.name}
              aria-label={t.name}
              title={t.name}
              aria-pressed={active === i}
              onClick={() => change(i)}
            >
              <t.icon aria-hidden="true" />
            </button>
          ))}
          <div aria-live="polite">
            <span aria-hidden="true" className="xArt finCredsMark" />
            <h3>{tool.title}</h3>
            <p>{tool.body}</p>
          </div>
        </div>
      </section>
      <section className="fxSection xStats" id="sample-profile">
        <div>
          <span className="xKicker">Statement checklist</span>
          <h2>What to look for on your statement</h2>
          <p>Check these details before updating your credit plan.</p>
        </div>
        {deck}
        {[
          [ScanLine, "Date", "Report"],
          [Wallet, "Balance", "Card"],
          [Percent, "Limit", "Credit"],
          [Scale, "Dues", "Overdue"],
          [ChartNoAxesCombined, "Score", "Bureau"],
        ].map(([Icon, value, label], i) => {
          const Glyph = Icon as typeof Wallet;
          return (
            <a key={i} href={i === 0 ? "#report-guide" : "#compare"}>
              <span>
                {String(label)}
                <Glyph />
              </span>
              <b>{String(value)}</b>
              <small>Learn more ↗</small>
            </a>
          );
        })}
      </section>
      <section className="fxSection xReview" id="examples">
        <div className="xSplit">
          <div>
            <span className="xKicker">Finny help</span>
            <h2>Questions about your credit</h2>
            <p>
              Learn how to record bills, update a plan and follow your score.
            </p>
          </div>
          <a className="xBlack" href="#coach">
            About Finny <ArrowRight />
          </a>
        </div>
        <div className="conversation">
          {coach}
          <div className="xStories">
            <div key={story}>
              {[2, 0, 1].map((k, i) => {
                const s = stories[(story + k) % 3];
                return (
                  <div
                    key={i}
                    className={i === 1 ? "fxStories" : "xSide"}
                    aria-hidden={i !== 1}
                  >
                    <article>
                      <span>App guide</span>
                      <h3>{s[0]}</h3>
                      <p>{s[1]}</p>
                      <div>
                        <Art name={"avatar-0" + (k + 1)} />
                        <small>{s[2]}</small>
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>
            <div className="xActions">
              <button
                aria-label="Previous question"
                onClick={() => show((story + 2) % 3)}
              >
                <ArrowLeft />
              </button>
              <span aria-live="polite">{story + 1} / 3</span>
              <button
                aria-label="Next question"
                onClick={() => show((story + 1) % 3)}
              >
                <ArrowRight />
              </button>
            </div>
          </div>
        </div>
      </section>
      <section className="fxSection xPlans" id="plans">
        <span className="xKicker">Access options</span>
        <h2>Choose the right way to start</h2>
        <div className="xActions">
          <button aria-pressed={!more} onClick={() => toggleMore(false)}>
            Overview
          </button>
          <button
            className="xSwitch"
            role="switch"
            aria-label="Detailed comparison"
            aria-checked={more}
            onClick={() => toggleMore(!more)}
          />
          <button aria-pressed={more} onClick={() => toggleMore(true)}>
            Details
          </button>
        </div>
        <div className="xPricing">
          {[
            [
              "Website",
              "Learn how FinCreds works",
              "Tour",
              "No account required",
              "Review the app features",
              "Check a repayment",
              "Read common questions",
            ],
            [
              "Mobile app",
              "Build your personal plan",
              "App",
              "Sign-in required",
              "Record your score",
              "Track bills and spending",
              "Ask Finny for a plan",
            ],
          ].map(([name, txt, kind, ...rows], i) => (
            <article key={name}>
              {i === 1 && <span className="xBadge">Sign in</span>}
              <h3>{name}</h3>
              <p>{txt}</p>
              <b>{kind}</b>
              <a href={i ? "/signup" : "#tour"}>
                {i ? "Create account" : "Get started"}
              </a>
              {rows.map((v, j) => (
                <div key={v}>
                  <Check />
                  {v}
                  {more && (
                    <small>
                      {
                        [
                          [
                            "Start in your browser.",
                            "Use your own card figures.",
                            "Calculations stay in this page.",
                            "Sign in for download options.",
                          ],
                          [
                            "Sign in to see available downloads.",
                            "Add bills and due dates in the app.",
                            "Review changes before saving.",
                            "Recording a payment never transfers money.",
                          ],
                        ][i][j]
                      }
                    </small>
                  )}
                </div>
              ))}
            </article>
          ))}
        </div>
        <div className="xTerms">
          <a href="#privacy">Privacy</a>
          <span>•</span>
          <a href="#questions">Common questions</a>
          <span>•</span>
          <a href="#compare">Payment checklist</a>
        </div>
        <div className="xEnterprise">
          <div>
            <h3>Already have a plan?</h3>
            <p>Sign in to see app download options.</p>
          </div>
          <a className="xBlack" href="/login">
            Log in <ArrowRight />
          </a>
        </div>
      </section>
      <section className="fxSection xPair xQuestions" id="questions">
        <div>
          <h2>Frequently asked questions</h2>
          <p>Find quick answers about reports, simulations and the coach.</p>
          <div>
            <Art name="avatar-01" />
            <Art name="avatar-02" />
            <Art name="avatar-03" />
            <span className="xYou">
              + <b>You</b>
            </span>
            <h3>Still have questions?</h3>
            <p>Learn how Finny uses your information.</p>
            <a href="#coach" className="xBlack">
              Finny help
              <ArrowRight />
            </a>
          </div>
        </div>
        <div>
          {[
            [
              "How secure is my financial data?",
              "You choose what to enter. Read our Privacy Policy for details about account storage and what is shared when you use Finny.",
            ],
            [
              "Can I review multiple accounts?",
              "Yes. Add cards, loans and bills separately in the app so you can follow each due date.",
            ],
            [
              "How do the AI insights work?",
              "With your permission, Finny uses your chat and financial context to suggest next steps. Check the details before accepting a change.",
            ],
            [
              "Can I try it before signing up?",
              "You can explore the features and use the card calculator here. Sign in to see download options.",
            ],
            [
              "Will the calculator change my report?",
              "No. The calculator only shows how a payment would affect your balance. It does not update your report or send money.",
            ],
            [
              "Who approves changes?",
              "You review the exact proposal and decide whether to confirm or reject it.",
            ],
          ].map(([title, answer], i) => (
            <button
              className="fxStep"
              key={title}
              aria-expanded={question === i}
              onClick={() => expand(question === i ? -1 : i)}
            >
              <strong>{title}</strong>
              <Plus />
              {question === i && <span>{answer}</span>}
            </button>
          ))}
          {answers}
        </div>
      </section>
      <section className="xClosing">
        <h2>{closing}</h2>
        <p>
          Create an account, answer optional questions and check app
          availability.
        </p>
        <div className="xActions">
          <a className="fxTour fxPrimary" href="#tour">
            Take the tour <ArrowRight />
          </a>
          <a className="fxSecondary" href={"/signup"}>
            {"Get started"}
          </a>
        </div>
        <div className="xDirectory" role="contentinfo">
          <div>
            <a href="#top" className="xBrand">
              <span aria-hidden="true" className="xArt finCredsMark" />
              FinCreds
            </a>
            <p>Track your spending and plan your next payment.</p>
            <a className="xAccount" href="/login">
              Log in to FinCreds
            </a>
          </div>
          <div>
            <h3>Quick links</h3>
            <a href="#features">Features</a>
            <a href="#report-guide">How it works</a>
            <a href="#cases">Use cases</a>
            <a href="#workspace">Tools</a>
          </div>
          <div>
            <h3>Pages</h3>
            <a href="#top">Home</a>
            <a href="#tour">Tour</a>
            <a href="#platform">Overview</a>
            <a href="#plans">Plans</a>
            <a href="#examples">Help</a>
            <a href="#lab">Calculator</a>
            <a href="/signup">Sign up</a>
          </div>
          <div>
            <h3>Support</h3>
            <a href="#questions">FAQs</a>
            <a href="#coach">About Finny</a>
            <a href="#compare">Payments</a>
            <a href="/privacy">Privacy Policy</a>
            <a href="/terms">Terms and Conditions</a>
          </div>
          <div className="xCredits">
            <span>
              FinCreds · Design by{" "}
              <a href="https://fintechx-wbs.framer.website/">Webestica</a>
            </span>
            <a href="#top" aria-label="Back to top">
              ↑
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

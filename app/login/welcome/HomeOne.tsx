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
    body: "Check balances, dates and payment history. Correct extracted fields before confirming a report.",
    url: "#report-guide",
  },
  {
    icon: ChartNoAxesCombined,
    name: "Financial Lab",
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
    name: "Payment Guardian",
    title: "See upcoming dues",
    body: "Compare cash on hand with scheduled obligations. A payment record never sends money.",
    url: "#tools",
  },
  {
    icon: MessagesSquare,
    name: "AI coach",
    title: "Ask a question",
    body: "Explore a sample conversation and see the assumptions behind each answer.",
    url: "#coach",
  },
  {
    icon: ShieldCheck,
    name: "Disputes",
    title: "Prepare a dispute",
    body: "Review a possible error and organize evidence. You decide whether to file through an official channel.",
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
    "Use a sample or enter your own details when signed in. Check the source, report date and accounts before confirming.",
  ],
  [
    "Compare your options",
    "Use the same budget to compare repayment strategies. Review the assumptions and estimated costs.",
  ],
  [
    "Choose your next action",
    "Review a draft, confirm what you can afford and track progress against your next report.",
  ],
];
const stories = [
  [
    "How much of my limit am I using?",
    "₹85,000 outstanding on a ₹1,00,000 limit means 85% used.",
    "Check the balance and limit in the same report.",
  ],
  [
    "What if I pay ₹10,000?",
    "The balance becomes ₹75,000, or 75% of the same limit.",
    "This assumes no new spending, interest or fees.",
  ],
  [
    "What about a ₹25,000 payment?",
    "The balance becomes ₹60,000, or 60% of the same limit.",
    "This is a separate scenario, not a second payment.",
  ],
];
const fmt = (x: number) => "₹" + x.toLocaleString("en-IN");
function Preview({ light = false }: { light?: boolean }) {
  const [amount, setAmount] = useState(0);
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
          <strong>{light ? "Credit overview" : "Dashboard"}</strong>
          <small>Sample profile</small>
        </div>
        {!light && <div className="fxBoardTitle">Credit overview</div>}
        <div className="fxMetrics">
          {[
            ["Reported score", "652"],
            ["Card balance", fmt(85000 - amount)],
            ["Credit limit", "₹1,00,000"],
            ["Limit used", 85 - amount / 1000 + "%"],
          ].map(([k, v]) => (
            <div key={k}>
              {k}
              <b>{v}</b>
            </div>
          ))}
        </div>
        <div className="fxPlot">
          <div>
            <b>Repayment comparison</b>
            <p>Sample balance after a single payment</p>
            {[0, 10000, 25000].map((n) => (
              <button
                key={n}
                aria-pressed={amount === n}
                onClick={() => setAmount(n)}
              >
                <span>{n ? fmt(n) : "Baseline"}</span>
                <i style={{ width: 85 - n / 1000 + "%" }} />
                {85 - n / 1000}%
              </button>
            ))}
          </div>
          <div aria-live="polite">
            <b>{amount ? "Simulated" : "Current"} credit use</b>
            <div
              className="fxDonut"
              style={{
                background:
                  "conic-gradient(#456deb " +
                  (85 - amount / 1000) +
                  "%,#e7eef8 0)",
              }}
            >
              <b>{85 - amount / 1000}%</b>
            </div>
            Available {fmt(15000 + amount)}
          </div>
        </div>
        <small>
          Illustration only · No new charges, interest or changes to the limit.
        </small>
      </div>
    </div>
  );
}
export function HomeOne({
  demo,
  header,
  tour,
  deck,
  simulator,
  coach,
  answers,
  closing,
}: {
  demo: boolean;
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
            <b>Finance</b> <span aria-label="AI" role="img" /> <b>Platform</b>
          </h1>
          <p>
            Understand your credit, find a payment that fits your budget and
            track what changes on your next report.
          </p>
          <div className="fxActions">
            <a className="fxPrimary" href="/signup">
              Improve my credit <ArrowRight size={18} />
            </a>
            <a className="fxSecondary" href={demo ? "/demo" : "#tour"}>
              {demo ? "Explore demo" : "Take the tour"}
            </a>
          </div>
          <div className="fxTrust">
            <span>
              <Star />
              Report review
            </span>
            <span>
              <ShieldCheck />
              Private by design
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
          <div className="xExample xOpening" aria-hidden="true">
            <Art name="dashboard-12" />
            <small>FintechX design example · Fictional portfolio</small>
          </div>
          <Preview />
        </div>
      </section>
      <section className="xClients">
        <span className="xKicker">FintechX sample brands</span>
        <div className="xTicker">
          <div>
            {[0, 1].map((j) => (
              <div key={j} aria-hidden="true">
                {[
                  "02",
                  "12",
                  "10",
                  "04",
                  "08",
                  "11",
                  "05",
                  "06",
                  "07",
                  "09",
                ].map((id) => (
                  <Art key={id} name={"client-" + id} />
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
            After ₹10,000
          </button>
        </div>
        <div
          className={"fxRows xRows " + (mode ? "after" : "")}
          aria-live="polite"
        >
          <div>
            <h3>
              {mode
                ? "See how a payment changes your balance"
                : "Understand your current credit use"}
            </h3>
            {(mode
              ? [
                  "₹10,000 paid toward the sample balance",
                  "₹75,000 remaining on the card",
                  "₹25,000 available on the same limit",
                  "No new charges or interest assumed",
                ]
              : [
                  "₹85,000 outstanding on a sample card",
                  "₹1,00,000 total credit limit",
                  "₹15,000 available before payment",
                  "Switch above to compare a payment",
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
              [mode ? "75%" : "85%", "Credit used"],
              [mode ? "25%" : "15%", "Available credit"],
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
            <h3>Advanced risk analysis</h3>
            <Art name="vector-05" />
            <div>
              <small>Credit factors</small>
              <small>Account review</small>
            </div>
          </a>
          <a href="#lab">
            <h3>Scenario insights</h3>
            <Art name="dashboard-02" />
          </a>
          <a href="#coach">
            <h3>AI-powered insights</h3>
            <strong>PLAN</strong>
            <p>Explore the assumptions behind each recommendation.</p>
          </a>
          <a href="#tools">
            <h3>Credit tracking</h3>
            <p>
              Explore the sample credit cards{" "}
              <ArrowRight className="inline" size={16} />
            </p>
            <div>
              <Art name="dashboard-04" />
              <Art name="dashboard-05" />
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
            View sample dashboard <ArrowRight />
          </button>
          <dialog aria-label="Sample dashboard" ref={dashboard}>
            <button
              className="xClose"
              onClick={() => dashboard.current?.close()}
              aria-label="Close dashboard"
            >
              <X />
            </button>
            <button
              className="xDashboard"
              aria-label="Switch between example dashboard and interactive credit preview"
              aria-pressed={live}
              onClick={() => setLive(!live)}
            >
              {live
                ? "View example dashboard"
                : "Try interactive credit preview"}{" "}
              <ArrowRight />
            </button>
            {live ? (
              <Preview light />
            ) : (
              <div className="xExample">
                <Art name="dashboard-13" />
                <small>FintechX design example · Fictional portfolio</small>
              </div>
            )}
          </dialog>
          <div className="xNotes">
            {[
              [
                "Your report",
                "See accounts, limits and balances side by side.",
              ],
              [
                "Your scenarios",
                "Compare repayment strategies on the same budget.",
              ],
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
            Review a report, test different payments and choose a plan that fits
            your budget.
          </p>
          <div className="xFacts">
            <span>
              <b>3 steps</b>From review to plan
            </span>
            <span>
              <b>1 profile</b>For each comparison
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
          <small>Security illustration · No certification claimed</small>
        </div>
        <div>
          <span className="xKicker">Security &amp; privacy</span>
          <h2>You control your information</h2>
          <a className="xBlack" href="/signup">
            Get started now
            <ArrowRight />
          </a>
          {[
            "Practice with fictional data",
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
          <span className="xKicker">Use cases</span>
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
              <a href="#lab">Simulations</a>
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
        “What would change if I paid a little more toward my card this month?”
      </p>
      <section className="fxSection xWorkspace" id="workspace">
        <span className="xKicker">Connected tools</span>
        <h2>Connect the tools you already use</h2>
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
              <Art name={"integration-icon-0" + (i + 1)} />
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
          <span className="xKicker">Sample profile</span>
          <h2>See the numbers behind a credit decision</h2>
          <p>These figures describe one fictional practice profile.</p>
        </div>
        {deck}
        {[
          [ScanLine, "652", "Reported score"],
          [Wallet, "₹85,000", "Card balance"],
          [Percent, "85%", "Credit used"],
          [Scale, "₹4,500", "Overdue amount"],
          [ChartNoAxesCombined, "₹1 lakh", "Credit limit"],
        ].map(([Icon, value, label], i) => {
          const Glyph = Icon as typeof Wallet;
          return (
            <a key={i} href={i === 0 ? "#report-guide" : "#compare"}>
              <span>
                {String(label)}
                <Glyph />
              </span>
              <b>{String(value)}</b>
              <small>Explore the example ↗</small>
            </a>
          );
        })}
      </section>
      <section className="fxSection xReview" id="examples">
        <div className="xSplit">
          <div>
            <span className="xKicker">Sample conversations</span>
            <h2>Questions about your credit</h2>
            <p>Illustrative questions and answers from the sample profile.</p>
          </div>
          <a className="xBlack" href="#coach">
            Ask the coach <ArrowRight />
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
                      <span>Sample question</span>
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
                aria-label="Previous example"
                onClick={() => show((story + 2) % 3)}
              >
                <ArrowLeft />
              </button>
              <span aria-live="polite">{story + 1} / 3</span>
              <button
                aria-label="Next example"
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
              "Practice",
              "Explore with fictional information",
              "Demo",
              "No account required",
              "Try example repayments",
              "Explore the sample AI coach",
              "Changes stay in this session",
            ],
            [
              "Personal",
              "Use your own financial workspace",
              "Account",
              "Sign-in required",
              "Review your credit report",
              "Compare and save scenarios",
              "Track goals and payment records",
            ],
          ].map(([name, txt, kind, ...rows], i) => (
            <article key={name}>
              {i === 1 && <span className="xBadge">Sign in</span>}
              <h3>{name}</h3>
              <p>{txt}</p>
              <b>{kind}</b>
              <a href={i ? "/signup" : demo ? "/demo" : "#tour"}>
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
                            "Start directly in your browser.",
                            "Adjust a payment to see utilization.",
                            "Test questions with sample records.",
                            "Refresh to start over.",
                          ],
                          [
                            "Sign in to access your workspace.",
                            "Check the source and date.",
                            "Review changes before saving.",
                            "Recording never transfers money.",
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
          <a href="#compare">Compare scenarios</a>
        </div>
        <div className="xEnterprise">
          <div>
            <h3>Already have a plan?</h3>
            <p>Return to your saved workspace.</p>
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
            <p>Ask about the sample credit report.</p>
            <a href="#coach" className="xBlack">
              Try the coach
              <ArrowRight />
            </a>
          </div>
        </div>
        <div>
          {[
            [
              "How secure is my financial data?",
              "You can try the public demo without entering personal information. Use only fictional details in practice mode.",
            ],
            [
              "Can I review multiple accounts?",
              "A report can include multiple credit accounts. Review each balance, limit and payment date before confirming.",
            ],
            [
              "How do the AI insights work?",
              "The coach uses financial calculations and their evidence to explain the selected report. It cannot guarantee a score.",
            ],
            [
              "Can I try it before signing up?",
              "Use the interactive tour or sample workspace to explore FinCreds first.",
            ],
            [
              "Will a simulation change my report?",
              "No. Scenarios model possibilities. They do not change a bureau report or execute payments.",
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
          See a sample report, try a repayment and ask the coach a question.
        </p>
        <div className="xActions">
          <a className="fxTour fxPrimary" href="#tour">
            Take the tour <ArrowRight />
          </a>
          <a className="fxSecondary" href={demo ? "/demo" : "/signup"}>
            {demo ? "Try the live demo" : "Get started"}
          </a>
        </div>
        <div className="xDirectory" role="contentinfo">
          <div>
            <a href="#top" className="xBrand">
              <span aria-hidden="true" className="xArt finCredsMark" />
              FinCreds
            </a>
            <p>Explore your credit report and plan your next payment.</p>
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
            <a href="#examples">Examples</a>
            <a href="#lab">Simulator</a>
            <a href="/signup">Sign up</a>
          </div>
          <div>
            <h3>Support</h3>
            <a href="#questions">FAQs</a>
            <a href="#coach">Ask the coach</a>
            <a href="#compare">Scenarios</a>
            <a href="#privacy">Privacy</a>
            <a href={demo ? "/demo" : "#tour"}>View demo</a>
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

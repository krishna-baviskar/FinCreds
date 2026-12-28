"use client";
import { useRef, useSyncExternalStore, useState, useLayoutEffect } from "react";
import { motion, MotionConfig } from "motion/react";
import { gsap } from "gsap";
import { ScrollToPlugin } from "gsap/ScrollToPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import {
  ArrowUpRight,
  ArrowDown,
  ArrowRight,
  ArrowLeft,
  Menu,
  X,
  Plus,
  ShieldCheck,
  ChartSpline,
  CalendarDays,
} from "lucide-react";
import BlurText from "./BlurText";
import "./welcome.css";
import { HomeOne } from "./HomeOne";
import "./integrated.css";

const media = "(prefers-reduced-motion: reduce)";
function subscribe(onChange: () => void) {
  const m = window.matchMedia(media);
  m.addEventListener("change", onChange);
  return () => m.removeEventListener("change", onChange);
}
function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(media).matches,
    () => false,
  );
}
const products = [
  {
    label: "Credit report",
    title: "Know what shapes your score.",
    body: "Check your accounts, spot overdue amounts and flag entries that need a second look.",
    value: "652",
    caption: "Reported score · 300–900",
    detail: "Overdue amount",
    amount: "₹4,500",
    icon: ChartSpline,
  },
  {
    label: "Financial twin",
    title: "Try tomorrow’s decisions.",
    body: "Compare repayments against your monthly budget before you commit to a change.",
    value: "₹10,000",
    caption: "Monthly repayment capacity",
    detail: "Net monthly income",
    amount: "₹49,500",
    icon: ShieldCheck,
  },
  {
    label: "Payment Guardian",
    title: "See a shortfall coming.",
    body: "Check upcoming bills against cash on hand and decide what needs attention first.",
    value: "₹2,000",
    caption: "Projected shortfall",
    detail: "Cash ₹8,000",
    amount: "Due ₹10,000",
    icon: CalendarDays,
  },
];
const faq = [
  [
    "Does exploring the demo affect my credit score?",
    "No. The demo uses fictional records. It does not request a live bureau report or change your credit history.",
  ],
  [
    "Can FinCreds predict my next score?",
    "No. Reported scores come from a dated report. Simulations show possible changes under your assumptions, without guaranteeing a future score.",
  ],
  [
    "Does Payment Guardian move money?",
    "No. It tracks obligations and payments you record. Always complete and verify payments with your provider.",
  ],
  [
    "What can the financial coach do?",
    "Ask it to explain a credit factor, compare strategies or prepare a draft plan. Review the evidence and exact changes before confirming any proposal.",
  ],
];
const money = (x: number) => "₹" + x.toLocaleString("en-IN");
export default function Welcome({ demo }: { demo: boolean }) {
  const root = useRef<HTMLElement>(null),
    menu = useRef<HTMLButtonElement>(null);
  const [open, toggle] = useState(false),
    [index, select] = useState(0),
    [pay, setPay] = useState(10000);
  const reduce = useReducedMotion(),
    item = products[index];
  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);
    const el = root.current!;
    const mm = gsap.matchMedia();
    el.dataset.ready = "true";
    mm.add(
      "(prefers-reduced-motion: no-preference)",
      () => {
        const scene = el.querySelector<HTMLElement>(".scene")!,
          target = el.querySelector<HTMLElement>(".destination")!;
        const tl = gsap.timeline({
          defaults: { ease: "power2.inOut" },
          scrollTrigger: {
            trigger: ".journey",
            start: "top top",
            end: "bottom bottom",
            scrub: 0.28,
            invalidateOnRefresh: true,
          },
        });
        tl.to(".intro", { opacity: 0, y: -60, duration: 0.32 }, 0)
          .to(
            ".sky",
            {
              left: () => target.offsetLeft,
              top: () => target.offsetTop,
              width: () => target.offsetWidth,
              height: () => target.offsetHeight,
              borderRadius: 26,
              duration: 1,
            },
            0,
          )
          .to(".sky", { backgroundPosition: "72% center", duration: 1 }, 0)
          .from(
            ".wing",
            { opacity: 0, scale: 0.78, y: 80, stagger: 0.05, duration: 0.48 },
            0.43,
          )
          .from(".overview", { opacity: 0, y: 40, duration: 0.42 }, 0.47)
          .to(".skyLabel", { opacity: 1, duration: 0.16 }, 0.84);
        ScrollTrigger.create({
          trigger: ".journey",
          start: "top top",
          end: "bottom bottom",
          onUpdate: (s) => {
            const end = s.progress > 0.58;
            scene.querySelector<HTMLElement>(".intro")!.inert = end;
            scene.querySelector<HTMLElement>(".choices")!.inert = !end;
          },
        });
        scene.querySelector<HTMLElement>(".choices")!.inert =
          scene.parentElement!.getBoundingClientRect().top >
          -(scene.parentElement!.offsetHeight - scene.offsetHeight) * 0.58;
        return () =>
          scene
            .querySelectorAll<HTMLElement>("[inert]")
            .forEach((n) => (n.inert = false));
      },
      el,
    );
    const observer = new ResizeObserver(() => ScrollTrigger.refresh());
    observer.observe(el.querySelector(".homeOne")!);
    return () => {
      observer.disconnect();
      mm.revert();
    };
  }, []);
  function jump(id: string) {
    toggle(false);
    if (id === "discover" && !reduce) {
      ScrollTrigger.refresh();
      gsap.to(window, {
        scrollTo: { y: "#discover", autoKill: true },
        onComplete: () => {
          const destination = document.getElementById("discover");
          if (
            destination &&
            Math.abs(destination.getBoundingClientRect().top) > 2
          )
            destination.scrollIntoView({ block: "start", behavior: "instant" });
          ScrollTrigger.update();
        },
        duration: 0.95,
        ease: "power2.inOut",
        overwrite: "auto",
      });
      return;
    }
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: reduce ? "instant" : "smooth" });
  }
  const link = demo ? "/demo" : "/signup";
  return (
    <MotionConfig reducedMotion="user">
      <main
        className="welcome"
        ref={root}
        id="top"
        onKeyDown={(e) => {
          if (e.key === "Escape" && open) {
            toggle(false);
            menu.current?.focus();
          }
        }}
      >
        <HomeOne
          demo={demo}
          header={
            <header>
              <a className="wordmark" href="#top">
                FinCreds
              </a>
              <nav id="nav" className={open ? "expanded" : ""}>
                <button onClick={() => jump("tour")}>Tour</button>
                <button onClick={() => jump("features")}>Features</button>
                <button onClick={() => jump("plans")}>Plans</button>
                <a href="/login">Log in</a>
              </nav>
              <a className="pill" href={demo ? "/demo" : "/signup"}>
                {demo ? "Try it free" : "Get started"} <ArrowRight />
              </a>
              <button
                className="burger"
                aria-label="Navigation"
                aria-controls="nav"
                aria-expanded={open}
                ref={menu}
                onClick={() => toggle(!open)}
              >
                {open ? <X /> : <Menu />}
              </button>
            </header>
          }

          tour={
            <section id="tour" className="journey">
              <div className="scene">
                <div className="choices">
                  <div className="overview">
                    <h2>One report. A clearer plan.</h2>
                    <p>Explore the tools with a sample credit profile.</p>
                  </div>
                  <div className="fan">
                    {products.map((p, i) => (
                      <button
                        aria-label={p.label}
                        className={i === 1 ? "destination" : "wing"}
                        key={p.label}
                        onClick={() => {
                          select(i);
                          jump("tools");
                        }}
                      >
                        <span>
                          {p.label}
                          <ArrowUpRight />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="sky" aria-hidden="true">
                  <span className="skyLabel">
                    Financial twin <ArrowUpRight />
                  </span>
                </div>
                <div className="intro">
                  <div className="heroCopy">
                    <h2 className="tourHeading">
                      Take control
                      <br />
                      of your credit.
                    </h2>
                    <p>
                      Understand your Indian credit report, explore repayment
                      options and build a plan that fits your life.
                    </p>
                    <a className="pill" href={link}>
                      {demo ? "Explore the demo" : "Get started"}
                      <ArrowUpRight size={20} />
                    </a>
                  </div>
                  <button
                    className="sample"
                    onClick={() => {
                      select(0);
                      jump("tools");
                    }}
                  >
                    <span className="meter">652</span>
                    <span>
                      Sample credit score
                      <small>Practice profile · out of 900</small>
                    </span>
                    <ArrowUpRight size={20} />
                  </button>
                </div>
              </div>
              <button className="down" onClick={() => jump("discover")}>
                <ArrowDown size={19} />
                Scroll to explore
              </button>
              <div id="discover" />
            </section>
          }
          deck={
            <section id="tools" className="tools">
              <div aria-live="polite">
                <motion.div
                  key={index}
                  initial={reduce ? false : { opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                >
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </motion.div>
              </div>
              <div
                className="deck"
                onPointerMove={(e) => {
                  if (!reduce && e.pointerType === "mouse") {
                    const b = e.currentTarget.getBoundingClientRect();
                    e.currentTarget.style.setProperty(
                      "--tilt",
                      ((e.clientX - b.left) / b.width - 0.5) * 20 + "deg",
                    );
                  }
                }}
                onPointerLeave={(e) =>
                  e.currentTarget.style.setProperty("--tilt", "0deg")
                }
              >
                <button
                  aria-label="Previous feature"
                  onClick={() => select((index + 2) % 3)}
                >
                  <ArrowLeft />
                </button>
                <div className="stack">
                  <motion.div
                    key={index}
                    className={"credit color" + index}
                    initial={
                      reduce ? false : { rotateY: -60, opacity: 0, y: 30 }
                    }
                    animate={{ rotateY: 0, opacity: 1, y: 0 }}
                    transition={{ type: "spring", stiffness: 110, damping: 18 }}
                    drag={reduce ? false : "x"}
                    dragConstraints={{ left: 0, right: 0 }}
                    onDragEnd={(_, info) => {
                      if (Math.abs(info.offset.x) > 45)
                        select((index + (info.offset.x < 0 ? 1 : 2)) % 3);
                    }}
                  >
                    <div>
                      FinCreds · Sample
                      <item.icon />
                    </div>
                    <strong>{item.value}</strong>
                    {item.caption}
                    <div>
                      {item.detail}
                      <b>{item.amount}</b>
                    </div>
                  </motion.div>
                </div>
                <button
                  aria-label="Next feature"
                  onClick={() => select((index + 1) % 3)}
                >
                  <ArrowRight />
                </button>
              </div>
              <div className="switches">
                {products.map((p, i) => (
                  <button
                    key={p.label}
                    aria-label={p.label + " card"}
                    aria-pressed={index === i}
                    onClick={() => select(i)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </section>
          }
          simulator={
            <section id="lab" className="lab">
              <div>
                <h3>What if you paid a little more?</h3>
                <p>
                  Try a repayment on a sample card with ₹85,000 outstanding and
                  a ₹1,00,000 limit. See how much of the limit you’d still be
                  using.
                </p>
                <a
                  className="xBlack"
                  href={demo ? "/demo#financial-workspace" : link}
                >
                  {demo ? "Try the full simulator" : "Create an account"}
                  <ArrowRight size={18} />
                </a>
              </div>
              <div className="portrait">
                <div className="phone">
                  <b>Sample card</b>
                  <output htmlFor="payment">{(85000 - pay) / 1000}%</output>
                  Credit used after payment
                  <div className="bar">
                    <motion.div
                      animate={{ width: (85000 - pay) / 1000 + "%" }}
                      transition={{ duration: 0.16 }}
                    />
                  </div>
                  <label htmlFor="payment">
                    Repayment <b>{money(pay)}</b>
                  </label>
                  <input
                    type="range"
                    id="payment"
                    min="0"
                    max="85000"
                    step="1000"
                    value={pay}
                    aria-valuetext={money(pay)}
                    onChange={(e) => setPay(+e.target.value)}
                  />
                  <label>
                    Remaining balance <b>{money(85000 - pay)}</b>
                  </label>
                  <small>Illustration only. No new charges or interest.</small>
                </div>
              </div>
            </section>
          }
          coach={<CoachPreview demo={demo} />}
          answers={
            <section className="answers" id="faq">
              {faq.map(([q, a]) => (
                <details key={q} name="questions">
                  <summary>
                    {q}
                    <Plus />
                  </summary>
                  <p>{a}</p>
                </details>
              ))}
            </section>
          }
          closing={
            reduce ? (
              "A smarter path to better credit."
            ) : (
              <BlurText
                text="A smarter path to better credit."
                delay={55}
                stepDuration={0.18}
                className="justify-center"
              />
            )
          }
        />
      </main>
    </MotionConfig>
  );
}
const questions = [
  [
    "What should I check first?",
    "Start with the ₹4,500 marked overdue. Check the report date and your latest statement before deciding what to pay.",
  ],
  [
    "How much credit am I using?",
    "The sample balance is ₹85,000 on a ₹1,00,000 limit. That’s 85% of the limit.",
  ],
  [
    "What if I pay ₹10,000?",
    "With no new charges, that leaves ₹75,000 outstanding, or 75% of the same limit. It doesn’t predict a score change.",
  ],
];
function CoachPreview({ demo }: { demo: boolean }) {
  const [q, ask] = useState(0);
  const reduce = useReducedMotion();
  return (
    <section id="coach" className="lab chat">
      <div className="device">
        <div className="speaker" />
        <strong>Financial coach</strong>
        <small>Sample conversation</small>
        <div aria-live="polite">
          <motion.div
            key={q}
            initial={reduce ? false : { opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <p>{questions[q][0]}</p>
            <p>{questions[q][1]}</p>
          </motion.div>
        </div>
        <a href={demo ? "/demo#practice-coach" : "/signup"}>
          Try the coach <ArrowUpRight size={18} />
        </a>
      </div>
      <div>
        <h2>Ask about the numbers.</h2>
        <p>
          Pick a question to preview how the coach explains a sample credit
          report.
        </p>
        {questions.map(([title], i) => (
          <button key={title} aria-pressed={i === q} onClick={() => ask(i)}>
            {title}
            <ArrowRight size={18} />
          </button>
        ))}
      </div>
    </section>
  );
}

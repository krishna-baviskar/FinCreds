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
    label: "Score history",
    title: "Follow your score over time.",
    body: "Enter the score, date and bureau from your report. Compare scores from the same bureau.",
    value: "Score",
    caption: "From your report",
    detail: "Check",
    amount: "Report date",
    icon: ChartSpline,
  },
  {
    label: "Monthly budget",
    title: "See where your money goes.",
    body: "Record expenses and set a monthly spending limit. Check what is left for bills and other plans.",
    value: "Budget",
    caption: "Track your spending",
    detail: "Review",
    amount: "Monthly",
    icon: ShieldCheck,
  },
  {
    label: "Payment reminders",
    title: "Keep track of due dates.",
    body: "Add a card bill or a monthly loan instalment. Review upcoming payments and mark them paid after confirmation.",
    value: "Bills",
    caption: "Upcoming payments",
    detail: "Check",
    amount: "Due date",
    icon: CalendarDays,
  },
];

const faq = [
  [
    "Does exploring the tour affect my credit score?",
    "No. FinCreds does not request a live bureau report or change your credit history.",
  ],
  [
    "Can FinCreds predict my next score?",
    "No. Reported scores come from a dated report. Simulations show possible changes under your assumptions, without guaranteeing a future score.",
  ],
  [
    "Does the app move money?",
    "No. It tracks obligations and payments you record. Always complete and verify payments with your provider.",
  ],
  [
    "What can the financial coach do?",
    "Ask it to explain a credit factor, compare strategies or prepare a draft plan. Review the evidence and exact changes before confirming any proposal.",
  ],
];
const money = (x: number) => "₹" + x.toLocaleString("en-IN");
export default function Welcome() {
  const root = useRef<HTMLElement>(null),
    menu = useRef<HTMLButtonElement>(null);
  const [open, toggle] = useState(false),
    [index, select] = useState(0),
    [fields, setFields] = useState(["", "", ""]);
  const [balance, limit, pay] = fields.map(Number);
  const complete = fields.every((v) => v !== "");
  const valid = complete && limit > 0 && pay <= balance;
  const usage = valid
    ? Number((((balance - pay) / limit) * 100).toFixed(2))
    : null;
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
  const link = "/signup";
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
              <a className="pill" href={"/signup"}>
                {"Get started"} <ArrowRight />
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
                    <p>
                      See how the app helps you track your credit and spending.
                    </p>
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
                    Monthly budget <ArrowUpRight />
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
                      {"Get started"}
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
                    <span className="meter">
                      <ChartSpline />
                    </span>
                    <span>
                      Score history<small>Learn what to record</small>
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
                      FinCreds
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
                  Enter your card balance, credit limit and proposed payment in
                  whole rupees. The calculation stays in this browser tab.
                </p>
                <a className="xBlack" href={link}>
                  {"Create an account"}
                  <ArrowRight size={18} />
                </a>
              </div>
              <div className="portrait">
                <div className="phone">
                  <b>Card calculator</b>
                  <output
                    style={{
                      fontSize: usage !== null && usage > 9999 ? 20 : 40,
                      overflowWrap: "anywhere",
                    }}
                    htmlFor="balance limit payment"
                  >
                    {usage === null ? "—" : usage + "%"}
                  </output>
                  Credit limit used after payment
                  <div className="bar">
                    <motion.div
                      animate={{ width: Math.min(100, usage ?? 0) + "%" }}
                      transition={{ duration: reduce ? 0 : 0.16 }}
                    />
                  </div>
                  {["Card balance", "Credit limit", "Payment"].map(
                    (label, i) => (
                      <div key={label}>
                        <label htmlFor={["balance", "limit", "payment"][i]}>
                          {label} (INR)
                        </label>
                        <input
                          style={{
                            border: "1px solid #879995",
                            borderRadius: 8,
                            paddingInline: 10,
                            cursor: "text",
                          }}
                          autoComplete="off"
                          inputMode="numeric"
                          id={["balance", "limit", "payment"][i]}
                          value={fields[i]}
                          onChange={(e) => {
                            const v = e.target.value;
                            if (/^[0-9]{0,9}$/.test(v))
                              setFields(
                                fields.map((f, j) => (i === j ? v : f)),
                              );
                          }}
                        />
                      </div>
                    ),
                  )}
                  <p aria-live="polite">
                    {valid
                      ? "Remaining balance " + money(balance - pay)
                      : complete
                        ? limit === 0
                          ? "Enter a positive credit limit."
                          : "Payment exceeds the balance."
                        : "Enter all three amounts."}
                  </p>
                  <small>Excludes new charges, interest and fees.</small>
                </div>
              </div>
            </section>
          }
          coach={<CoachPreview />}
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
    "Can Finny make a plan?",
    "Yes. Share your goal and upcoming bills in the app. Review the suggested steps before saving.",
  ],
  [
    "Can I correct a bill?",
    "Tell Finny which bill changed and give the new amount or date. Check the proposed change before accepting it.",
  ],
  [
    "Does Finny pay my bills?",
    "No. Pay through your bank or lender, then update your payment record in the app.",
  ],
];

function CoachPreview() {
  const [q, ask] = useState(0);
  const reduce = useReducedMotion();
  return (
    <section id="coach" className="lab chat">
      <div className="device">
        <div className="speaker" />
        <strong>Financial coach</strong>
        <small>Finny help</small>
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
        <a href={"/signup"}>
          Get started <ArrowUpRight size={18} />
        </a>
      </div>
      <div>
        <h2>How Finny helps.</h2>
        <p>Choose a question to learn how Finny works in the mobile app.</p>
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

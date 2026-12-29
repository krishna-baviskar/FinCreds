"use client";
/* eslint-disable @next/next/no-img-element -- Supplied artwork uses intrinsic SVG dimensions. */
import { Brand } from "@/components/Brand";
import { useAuth } from "@/lib/auth-context";
import { browser } from "@/lib/supabase/browser";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { MotionConfig } from "motion/react";

import "./access.css";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Headset } from "lucide-react";
import { FinnyMascot } from "../finny/FinnyMascot";
import "../landscape.css";

const asset = "/access/";

const slides = [
  {
    title: "Reach financial goals faster",
    body: "Compare repayment plans and see how an extra payment could change your timeline and total interest.",
  },
  {
    title: "Understand your credit",
    body: "Review your accounts, check balances and spot overdue payments in one place.",
  },
  {
    title: "Plan your monthly budget",
    body: "See what remains after bills and required payments. Test a new payment before making a commitment.",
  },
];
const textLink = "accessLink";
const field = "accessInput";
type OpenNotice = (title: string, body: string) => void;

function Asset({
  name,
  alt = "",
  className = "",
}: {
  name: string;
  alt?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  return failed ? (
    alt ? (
      <span className={className}>{alt}</span>
    ) : null
  ) : (
    <img
      src={asset + name}
      alt={alt}
      className={className}
      onError={() => setFailed(true)}
    />
  );
}

function Divider() {
  return <div className="accessDivider">or</div>;
}
function SignIn({
  openNotice,
  signup,
}: {
  openNotice: OpenNotice;
  signup: boolean;
}) {
  const expired = useSearchParams().has("expired");
  const { signIn, signUp } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState("");
  const [confirmVisible, toggleConfirm] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);
  const rememberRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (signup) return;
    try {
      const saved = localStorage.getItem("fc:rememberEmail");
      if (
        saved &&
        emailRef.current &&
        rememberRef.current &&
        !emailRef.current.value
      ) {
        emailRef.current.value = saved;
        rememberRef.current.checked = true;
      }
    } catch {}
  }, [signup]);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    const fields = new FormData(event.currentTarget);
    const email = String(fields.get("email")).trim();
    const password = String(fields.get("password"));
    setError("");
    if (signup && password !== fields.get("confirmPassword"))
      return setError("Passwords do not match");
    if (signup && password.length < 8)
      return setError("Password must be at least 8 characters long");
    setLoading(true);
    const result = await (signup ? signUp : signIn)(email, password);
    if (result.error) {
      setError(result.error.message);
      setLoading(false);
      return;
    }
    if (signup && result.redirecting) return;
    if (signup) {
      setSent(email);
      setLoading(false);
    } else
      try {
        if (rememberRef.current?.checked)
          localStorage.setItem("fc:rememberEmail", email);
        else localStorage.removeItem("fc:rememberEmail");
      } catch {}
  }
  async function googleSignIn() {
    setLoading(true);
    try {
      const { error } = await browser().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: location.origin + "/auth/callback" },
      });
      if (!error) return;
    } catch {}
    setLoading(false);
    openNotice(
      "Google sign-in unavailable",
      "Try using your email and password instead.",
    );
  }
  const [visible, setVisible] = useState(false);
  const accountPrompt = (
    <p className="text-sm leading-[1.5]">
      {signup ? "Already have an account? " : "Don’t have an account? "}
      <Link className={textLink} href={signup ? "/login" : "/signup"}>
        {signup ? "Sign in" : "Create now"}
      </Link>
    </p>
  );

  return (
    <section aria-labelledby="signin-title" className="accessPanel">
      <div>
        <div className="accessTitle">
          <h2 id="signin-title">
            {sent ? "Check your email" : signup ? "Create account" : "Sign in"}
          </h2>
          <div className="mobileBuddy">
            <FinnyMascot mood="wave" size="sm" />
          </div>
        </div>
        {sent ? (
          <div role="status" className="mt-8 space-y-6 break-words">
            <p>
              Open the confirmation link sent to <strong>{sent}</strong> to
              activate your account and meet Finny. Check your spam folder if
              needed.
            </p>
            <Link className={textLink} href="/login">
              Back to sign in
            </Link>
          </div>
        ) : (
          <>
            {expired && !signup && (
              <p className="mt-4" role="alert">
                Link expired or invalid. Request a new link.
              </p>
            )}
            <div className="accountSwitch">{accountPrompt}</div>
            <form className="credentials" method="post" onSubmit={submit}>
              <div className="w-full">
                <label
                  htmlFor="email"
                  className="block text-[16px] leading-5 font-medium tracking-[-0.154px]"
                >
                  E-mail
                </label>
                <input
                  id="email"
                  name="email"
                  ref={emailRef}
                  disabled={loading}
                  type="email"
                  autoComplete="username"
                  required
                  placeholder="Email address"
                  className={`${field} mt-[16px] sm:mt-[14px]`}
                />
                <label
                  htmlFor="password"
                  className="mt-[38px] block text-[16px] leading-5 font-medium tracking-[-0.154px] sm:mt-[46px] min-[60rem]:mt-[28px]"
                >
                  Password
                </label>
                <div className="relative mt-[14px] sm:mt-[10px]">
                  <input
                    id="password"
                    name="password"
                    disabled={loading}
                    type={visible ? "text" : "password"}
                    autoComplete={signup ? "new-password" : "current-password"}
                    required
                    placeholder={
                      signup ? "At least 8 characters" : "Enter your password"
                    }
                    className={`${field} pr-16`}
                  />
                  <button
                    type="button"
                    aria-label={visible ? "Hide password" : "Show password"}
                    aria-pressed={visible}
                    onClick={() => setVisible(!visible)}
                    className="absolute inset-y-0 right-0 grid w-[60px] place-items-center"
                  >
                    <Asset
                      name="a2d8043ac87f2839.svg"
                      className={visible ? "opacity-65" : ""}
                    />
                  </button>
                </div>
              </div>
              {signup ? (
                <div className="mt-5 w-full">
                  <label className="font-medium" htmlFor="confirmPassword">
                    Confirm password
                  </label>
                  <div className="relative mt-2">
                    <input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={confirmVisible ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      disabled={loading}
                      placeholder="Repeat your password"
                      className={field + " pr-16"}
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 grid w-[60px] place-items-center"
                      aria-label={
                        confirmVisible
                          ? "Hide confirmation"
                          : "Show confirmation"
                      }
                      aria-pressed={confirmVisible}
                      onClick={() => toggleConfirm(!confirmVisible)}
                    >
                      <Asset name="a2d8043ac87f2839.svg" />
                    </button>
                  </div>
                  <p className="mt-2 text-sm">Use at least 8 characters.</p>
                </div>
              ) : (
                <div className="accountOptions">
                  <label className="flex min-h-11 cursor-pointer items-center gap-2.5">
                    <span className="relative grid shrink-0 place-items-center">
                      <input
                        type="checkbox"
                        ref={rememberRef}
                        onChange={(e) => {
                          if (!e.target.checked)
                            try {
                              localStorage.removeItem("fc:rememberEmail");
                            } catch {}
                        }}
                        className="peer absolute inset-0 z-10 size-full cursor-pointer opacity-0"
                      />
                      <span className="rounded-[3px] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-[#1c4532] peer-checked:bg-[#1c4532]">
                        <Asset
                          name="3bb5a8e7d164b16e.svg"
                          className="block sm:hidden min-[60rem]:block"
                        />
                        <Asset
                          name="238b1e0a9f6dae71.svg"
                          className="hidden sm:block min-[60rem]:hidden"
                        />
                      </span>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute hidden text-xs leading-none text-white peer-checked:block"
                      >
                        ✓
                      </span>
                    </span>
                    Remember email
                  </label>
                  <Link className={textLink} href="/reset">
                    Forgot password?
                  </Link>
                </div>
              )}
              {error && (
                <p role="alert" className="mt-4 text-red-800">
                  {error}
                </p>
              )}
              <button disabled={loading} type="submit" className="skyAction">
                {loading
                  ? "Please wait..."
                  : signup
                    ? "Create account"
                    : "Sign in"}
                <ArrowRight aria-hidden="true" />
              </button>
            </form>
            <Divider />
            <div className="googleRow">
              <button
                className="accessGoogle"
                type="button"
                disabled={loading}
                onClick={googleSignIn}
              >
                <Asset
                  name="15a7acec6a44865b.png"
                  className="size-5 object-contain"
                />
                Continue with Google
              </button>
            </div>

            <p className="mt-3 text-center text-sm">
              {signup && "By creating an account you agree to our "}
              <Link className="underline" href="/terms">
                Terms and Conditions
              </Link>{" "}
              {signup ? "and acknowledge our" : "·"}{" "}
              <Link className="underline" href="/privacy">
                Privacy Policy
              </Link>
              .
            </p>
          </>
        )}
      </div>
    </section>
  );
}

function FeaturePanel({
  signup,
  openNotice,
}: {
  signup: boolean;
  openNotice: OpenNotice;
}) {
  const [active, setActive] = useState(signup ? 0 : 1);
  const { title, body } = slides[active];
  return (
    <aside aria-label="FinCreds features" className="skyFeatures">
      <div aria-live="polite">
        <div key={active}>
          <h2>{title}</h2>
          <p>{body}</p>
        </div>
      </div>
      <div className="skyControls">
        <button
          aria-label="Previous feature"
          onClick={() =>
            setActive((active + slides.length - 1) % slides.length)
          }
        >
          <ArrowLeft size={17} />
        </button>
        {slides.map((slide, i) => (
          <button
            key={slide.title}
            aria-label={"Show feature " + (i + 1)}
            aria-pressed={active === i}
            onClick={() => setActive(i)}
          >
            <span />
          </button>
        ))}
        <button
          aria-label="Next feature"
          onClick={() => setActive((active + 1) % slides.length)}
        >
          <ArrowRight size={17} />
        </button>
      </div>
      <button
        className="featureMore"
        onClick={() =>
          openNotice(
            title,
            [
              "Choose a credit goal with Finny after registration, then continue in the mobile app.",
              "Check the dates and balances on your latest credit report against your lender statements.",
              "Start with monthly income, then account for essential costs and minimum payments before planning extra repayments.",
            ][active],
          )
        }
      >
        Learn more
      </button>
      <div className="skyBuddy">
        <FinnyMascot
          mood={active === 0 ? "celebrate" : active === 1 ? "wave" : "notebook"}
          size="hero"
        />
      </div>
    </aside>
  );
}
export default function Access({ signup = false }: { signup?: boolean }) {
  const [notice, setNotice] = useState<{ title: string; body: string } | null>(
    null,
  );
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (notice && !dialog.current?.open) dialog.current?.showModal();
  }, [notice]);
  const openNotice: OpenNotice = (title, body) => setNotice({ title, body });

  return (
    <MotionConfig reducedMotion="user">
      <main className="fcAccess skyPage">
        <header className="skyBar">
          <Link href="/login/welcome">
            <Brand />
          </Link>
          <button
            onClick={() =>
              openNotice(
                "Support",
                "Forgot your password? Use the reset link. For a new account, check your inbox and spam folder for the confirmation email.",
              )
            }
          >
            <Headset size={17} />
            Support
          </button>
        </header>
        <div className="accessLayout">
          <SignIn signup={signup} openNotice={openNotice} />
          <FeaturePanel signup={signup} openNotice={openNotice} />
        </div>
        <dialog
          ref={dialog}
          onClose={() => setNotice(null)}
          aria-labelledby="notice-title"
          className="m-auto w-[calc(100%-40px)] max-w-[420px] rounded-2xl bg-[#f7fafc] p-6 text-[#171923] shadow-xl backdrop:bg-black/45"
        >
          <h2 id="notice-title" className="text-2xl font-bold">
            {notice?.title}
          </h2>
          <p className="mt-3 text-base text-[#4a5568]">{notice?.body}</p>
          {notice?.title === "Support" && (
            <Link className={textLink + " mt-4 block"} href="/reset">
              Reset password
            </Link>
          )}
          <form method="dialog" className="mt-6">
            <button className="min-h-11 rounded-full bg-[#242424] px-6 text-[#f7fafc]">
              Close
            </button>
          </form>
        </dialog>
      </main>
    </MotionConfig>
  );
}

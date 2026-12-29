"use client";
/* eslint-disable @next/next/no-img-element -- Supplied artwork uses intrinsic SVG dimensions. */
import { Brand } from "@/components/Brand";
import { useAuth } from "@/lib/auth-context";
import { browser } from "@/lib/supabase/browser";
import { config } from "@/lib/config";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion, MotionConfig } from "motion/react";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/inter";
import "./access.css";
import { useEffect, useRef, useState } from "react";
import CardIllustration from "./CardIllustration";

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
const textLink =
  "font-medium text-[#1c4532] underline underline-offset-4 hover:text-[#347358] active:text-[#102d20]";
const field =
  "h-[45px] w-full rounded-xl border border-[#cbd5e0] bg-[#f7fafc] px-3 text-[16px] leading-5 tracking-[-0.154px] text-[#4a5568] shadow-[inset_0_2px_0_#e7ebee33] placeholder:text-[#4a5568] sm:h-[55px]";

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
  const line =
    "h-px flex-1 bg-[#a0aec0] bg-repeat-x bg-[url(/access/ef63fa5e91fed992.svg)] sm:bg-[url(/access/68aa697236660325.svg)] min-[60rem]:bg-[url(/access/1d494f179212ac67.svg)]";
  return (
    <div className="mt-[42px] flex items-center gap-[15px] text-xs leading-5 font-medium sm:mt-[57px] sm:gap-5 min-[60rem]:mt-[50px] min-[60rem]:gap-4">
      <span className={line} aria-hidden="true" />
      OR
      <span className={line} aria-hidden="true" />
    </div>
  );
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
  const [hasPassword, setHasPassword] = useState(false);
  const accountPrompt = (
    <p className="text-sm leading-[1.5] sm:text-[18px]">
      {signup ? "Already have an account? " : "Don’t have an account? "}
      <Link className={textLink} href={signup ? "/login" : "/signup"}>
        {signup ? "Sign in" : "Create now"}
      </Link>
    </p>
  );

  return (
    <section
      aria-labelledby="signin-title"
      className="px-[25px] pt-[30px] pb-[30px] sm:px-0 sm:pt-[89px] sm:pb-[85px] min-[60rem]:pt-[53px] min-[60rem]:pb-[83px]"
    >
      <div className="font-bold text-[#1c4532]">
        <Link href="/login/welcome" className="accessBrand">
          <Brand />
        </Link>
      </div>
      <div>
        <p className="accessDestination">
          {signup
            ? "Set up your personal dashboard"
            : "Access your FinCreds dashboard"}
        </p>
        <h2
          id="signin-title"
          className="text-[36px] leading-none font-bold text-[#171923] sm:text-[48px]"
        >
          {sent ? "Check your email" : signup ? "Create account" : "Sign in"}
        </h2>
        {sent ? (
          <div role="status" className="mt-8 space-y-6 break-words">
            <p>
              Open the confirmation link sent to <strong>{sent}</strong> to
              activate your account and open your dashboard. Check your spam
              folder if needed.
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
            <div className="mt-[46px] hidden sm:block min-[60rem]:mt-8">
              {accountPrompt}
            </div>
            <form
              className="mt-[44px] sm:mt-[50px] min-[60rem]:mt-[42px]"
              method="post"
              onSubmit={submit}
            >
              <div className="sm:w-[84.6%] min-[60rem]:w-full">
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
                  placeholder="example@gmail.com"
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
                    placeholder={signup ? "At least 8 characters" : "@#*%"}
                    className={`${field} pr-16`}
                    onChange={(event) =>
                      setHasPassword(Boolean(event.target.value))
                    }
                  />
                  <button
                    type="button"
                    aria-label={visible ? "Hide password" : "Show password"}
                    aria-pressed={visible}
                    onClick={() => setVisible(!visible)}
                    className={`${hasPassword || visible ? "flex" : "hidden sm:flex"} absolute inset-y-0 right-0 w-[60px] items-center justify-center before:absolute before:left-0 before:h-[72%] before:w-px before:bg-[#cfd9e0] hover:bg-[#1c453208]`}
                  >
                    <Asset
                      name="a2d8043ac87f2839.svg"
                      className={visible ? "opacity-65" : ""}
                    />
                  </button>
                </div>
              </div>
              {signup ? (
                <div className="mt-5 sm:w-[84.6%] min-[60rem]:w-full">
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
                <div className="mt-8 flex min-h-11 flex-wrap items-center justify-between gap-x-2 text-sm sm:mt-[51px] sm:mr-[4%] sm:text-[16px] min-[60rem]:mt-[33px] min-[60rem]:mr-0">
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
              <button
                disabled={loading}
                type="submit"
                className="mt-[35px] h-[52px] w-full rounded-[30px] bg-[#1c4532] text-[20px] leading-7 font-semibold text-[#f7fafc] hover:bg-[#255540] sm:mt-[36px] sm:h-[69px] sm:rounded-[20px] min-[60rem]:mt-[29px] min-[60rem]:h-[60px]"
              >
                {loading
                  ? "Please wait..."
                  : signup
                    ? "Create account"
                    : "Sign in"}
              </button>
            </form>
            <Divider />
            <div className="mt-8 grid gap-5 sm:mt-[56px] sm:gap-[39px] min-[60rem]:mt-[46px] min-[60rem]:gap-[34px]">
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
            <div className="mt-[35px] text-center sm:hidden">
              {accountPrompt}
            </div>
            <Link
              href="/login/welcome#privacy"
              className="mt-3 block text-center text-sm underline"
            >
              Privacy and data use
            </Link>
            {config.features.demo && (
              <Link
                href="/demo"
                className={textLink + " mt-6 block text-center text-sm"}
              >
                Explore synthetic demo
              </Link>
            )}
          </>
        )}
      </div>
    </section>
  );
}

function FeaturePanel({ openNotice }: { openNotice: OpenNotice }) {
  const [active, setActive] = useState(1);
  const { title, body } = slides[active];
  return (
    <aside
      aria-label="FinCreds features"
      className="relative isolate hidden overflow-hidden bg-[#1c4532] text-[#f7fafc] min-[60rem]:block"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[-394px] left-[149px] -z-10 grid h-[1070px] w-[1074.584px] place-items-center"
      >
        <Asset
          name="56a8933d4c244afa.svg"
          className="max-w-none rotate-[26.84deg] min-[100rem]:hidden"
        />
        <Asset
          name="b8fafce188bb1dd7.svg"
          className="hidden max-w-none rotate-[26.84deg] min-[100rem]:block"
        />
      </div>
      <div className="featureContent w-[525px]">
        <div className="flex justify-center pt-[50px]">
          <button
            className="flex min-h-11 items-center gap-[18px] text-[20px] leading-[1.5] font-medium hover:underline"
            type="button"
            onClick={() =>
              openNotice(
                "Support",
                "Forgot your password? Use the reset link. For a new account, check your inbox and spam folder for the confirmation email.",
              )
            }
          >
            <Asset name="e9a46bd51d085ccf.svg" />
            Support
          </button>
        </div>
        <div className="featureArt relative h-[384px]">
          <div className="relative h-[334px] overflow-hidden rounded-[10px] bg-[#f7fafc]">
            <motion.div
              className="absolute inset-0"
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.6 }}
              whileHover={{ y: -6 }}
            >
              <CardIllustration />
            </motion.div>
            <h2 className="absolute top-[49px] left-11 w-[255px] text-[34px] leading-[37px] font-bold tracking-[-0.02em] text-[#1c4532]">
              Reach financial goals faster
            </h2>
            <p className="absolute top-[144px] left-11 w-[255px] text-[16px] leading-7 font-medium tracking-[-0.02em] text-[#59677d]">
              Explore your credit report, try a payment and compare plans.
            </p>
            <button
              type="button"
              className="absolute top-[255px] left-11 h-[46px] w-[168px] rounded-full bg-[#1c4532] text-sm leading-6 font-medium tracking-[-0.02em] hover:bg-[#255540]"
              onClick={() => openNotice(slides[0].title, slides[0].body)}
            >
              Learn more
            </button>
          </div>
          <div className="absolute right-0 bottom-0 flex h-[94px] w-[287px] items-center gap-[18px] rounded-[10px] bg-[#f7fafc] pl-[17px] text-[#1c4532]">
            <Asset name="56b70238104a2b68.svg" />
            <div>
              <p className="text-sm leading-6 font-medium tracking-[-0.02em]">
                Sample payment
              </p>
              <p className="text-[24px] leading-8 font-bold tracking-[-0.02em]">
                &#8377;3,500
              </p>
            </div>
          </div>
        </div>
        <motion.div
          key={active}
          initial={{ opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          aria-live="polite"
          className="mt-[70px] min-h-[216px] text-center"
        >
          <h2 className="text-[40px] leading-none font-semibold">{title}</h2>
          <p className="mx-auto mt-10 max-w-[498px] text-[20px] leading-[1.385] text-[#cfd9e0]">
            {body}
          </p>
        </motion.div>
        <div className="relative mx-auto mt-[25px] grid h-11 w-[145px] grid-cols-[44px_1fr_44px] items-center">
          <button
            type="button"
            aria-label="Previous feature"
            style={{ fontSize: 26 }}
            className="z-10 h-11 rounded"
            onClick={() =>
              setActive((active + slides.length - 1) % slides.length)
            }
          >
            &#8592;
          </button>
          <div className="flex items-center justify-center">
            {slides.map((slide, i) => (
              <button
                key={slide.title}
                type="button"
                aria-label={"Show feature " + (i + 1)}
                aria-pressed={active === i}
                className="grid h-11 w-[19px] place-items-center"
                onClick={() => setActive(i)}
              >
                <span
                  className={
                    active === i
                      ? "size-2 rounded-full bg-white"
                      : "size-1.5 rounded-full bg-white/40"
                  }
                />
              </button>
            ))}
          </div>
          <button
            type="button"
            aria-label="Next feature"
            className="z-10 col-start-3 h-11 rounded"
            onClick={() => setActive((active + 1) % slides.length)}
            style={{ fontSize: 26 }}
          >
            &#8594;
          </button>
        </div>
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
      <main className="fcAccess min-h-dvh bg-[#f7fafc] text-[#59677d] sm:bg-white min-[60rem]:bg-[#f7fafc] min-[100rem]:bg-white">
        <div className="mx-auto min-[60rem]:grid min-h-dvh min-[60rem]:grid-cols-[46.80556%_53.19444%] ">
          <SignIn signup={signup} openNotice={openNotice} />
          <FeaturePanel openNotice={openNotice} />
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
            <button className="min-h-11 rounded-full bg-[#1c4532] px-6 text-[#f7fafc]">
              Close
            </button>
          </form>
        </dialog>
      </main>
    </MotionConfig>
  );
}

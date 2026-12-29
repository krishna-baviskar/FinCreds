"use client";

import { useEffect, useId, useRef } from "react";
import { motion } from "motion/react";
import { useFinnyReducedMotion } from "./useFinnyReducedMotion";
import gsap from "gsap";
import {
  FINNY_SIZES,
  type FinnyAccessory,
  type FinnyBackdrop,
  type FinnyMood,
  type FinnySize,
} from "./finny-types";
import "./finny.css";

interface FinnyMascotProps {
  mood?: FinnyMood;
  size?: FinnySize;
  accessory?: FinnyAccessory;
  backdrop?: FinnyBackdrop;
  reduceAnimations?: boolean;
  textOnly?: boolean;
  introSequence?: boolean;
  label?: string;
  className?: string;
}

const CONFETTI_PIECES = [
  { x: -72, y: -64, r: -28, c: "#6035cb", s: 7 },
  { x: 74, y: -60, r: 34, c: "#046848", s: 7 },
  { x: -52, y: -88, r: 18, c: "#9d7af0", s: 6 },
  { x: 54, y: -84, r: -22, c: "#f4b56a", s: 6 },
  { x: -86, y: -16, r: 42, c: "#69d9b3", s: 6 },
  { x: 88, y: -22, r: -40, c: "#c4acff", s: 6 },
  { x: -34, y: -96, r: -16, c: "#69d9b3", s: 5 },
  { x: 32, y: -98, r: 26, c: "#6035cb", s: 5 },
];

export function FinnyMascot({
  mood = "idle",
  size = "md",
  accessory = "scarf-lavender",
  backdrop = "none",
  reduceAnimations = false,
  textOnly = false,
  introSequence = false,
  label,
  className = "",
}: FinnyMascotProps) {
  const uid = useId().replace(/:/g, "");
  const systemReduced = useFinnyReducedMotion();
  const staticMode = Boolean(systemReduced || reduceAnimations);
  const introRef = useRef<HTMLDivElement>(null);
  const px = FINNY_SIZES[size];

  // Use GSAP solely for the one-shot introductory entrance sequence.
  useEffect(() => {
    if (!introSequence || staticMode || !introRef.current) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        introRef.current,
        { x: -24, y: 12, opacity: 0, scale: 0.92 },
        {
          x: 0,
          y: 0,
          opacity: 1,
          scale: 1,
          duration: 0.72,
          ease: "back.out(1.45)",
          clearProps: "transform,opacity",
        },
      );
    }, introRef);
    return () => ctx.revert();
  }, [introSequence, staticMode]);

  if (textOnly) {
    return (
      <span
        className={`finnyTextBadge ${className}`}
        role={label ? "img" : undefined}
        aria-label={label}
        aria-hidden={label ? undefined : true}
      >
        Finny
      </span>
    );
  }

  const headTilt =
    mood === "tilt"
      ? 8
      : mood === "thinking"
        ? -6
        : mood === "supportive"
          ? 4
          : mood === "point"
            ? -3
            : 0;

  const happyEyes = mood === "celebrate" || mood === "jump" || mood === "wave";
  const calmEyes = mood === "supportive";
  const showScarf =
    accessory === "scarf-lavender" || accessory === "scarf-mint";
  const scarfMain = accessory === "scarf-mint" ? "#0b7f60" : "#6c3ee0";
  const scarfLight = accessory === "scarf-mint" ? "#55c9a3" : "#a98cf7";
  const scarfDark = accessory === "scarf-mint" ? "#054f3c" : "#4422a0";

  const bodyAnimate = staticMode
    ? { y: 0, scaleY: 1, scaleX: 1 }
    : mood === "jump"
      ? {
          y: [0, -14, 0, -6, 0],
          scaleY: [1, 1.04, 0.96, 1.02, 1],
          scaleX: [1, 0.97, 1.04, 0.98, 1],
        }
      : mood === "celebrate"
        ? {
            y: [0, -10, 0],
            scaleY: [1, 1.03, 1],
          }
        : mood === "idle" || mood === "wave" || mood === "tilt"
          ? { y: [0, -3, 0] }
          : { y: 0, scaleY: 1, scaleX: 1 };

  const bodyTransition = staticMode
    ? { duration: 0 }
    : mood === "jump"
      ? { duration: 0.72, ease: "easeOut" as const }
      : mood === "celebrate"
        ? { duration: 0.85, ease: "easeInOut" as const, repeat: 1 }
        : {
            duration: 3.4,
            ease: "easeInOut" as const,
            repeat: Infinity,
          };

  const rightFlipperAnimate = staticMode
    ? {
        rotate:
          mood === "wave"
            ? -36
            : mood === "point"
              ? -54
              : mood === "celebrate"
                ? -44
                : 0,
      }
    : mood === "wave"
      ? { rotate: [-28, -56, -24, -52, -32] }
      : mood === "celebrate"
        ? { rotate: [-38, -54, -38] }
        : mood === "point"
          ? { rotate: [-12, -56, -50] }
          : mood === "jump"
            ? { rotate: [-12, -40, -12] }
            : mood === "notebook"
              ? { rotate: 16 }
              : { rotate: [0, -4, 0] };

  const rightFlipperTransition = staticMode
    ? { duration: 0 }
    : mood === "wave"
      ? { duration: 1.5, ease: "easeInOut" as const, repeat: 2 }
      : mood === "celebrate"
        ? { duration: 0.75, ease: "easeInOut" as const, repeat: 2 }
        : mood === "point"
          ? { duration: 0.55, ease: "easeOut" as const }
          : mood === "jump"
            ? { duration: 0.72, ease: "easeOut" as const }
            : { duration: 3.4, ease: "easeInOut" as const, repeat: Infinity };

  const leftFlipperAnimate = staticMode
    ? { rotate: mood === "celebrate" ? 42 : mood === "notebook" ? -16 : 0 }
    : mood === "celebrate"
      ? { rotate: [36, 52, 36] }
      : mood === "jump"
        ? { rotate: [10, 38, 10] }
        : mood === "notebook"
          ? { rotate: -16 }
          : { rotate: [0, 4, 0] };

  const eyeShiftX = mood === "thinking" ? 3 : mood === "point" ? 4 : 0;
  const eyeShiftY = mood === "thinking" ? -2.5 : 0;

  return (
    <div
      ref={introRef}
      className={`finnyWrap ${className}`}
      style={{ width: px, height: px }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      data-mood={mood}
    >
      <svg
        className="finnySvg"
        width={px}
        height={px}
        viewBox="0 0 220 220"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id={`${uid}-plumage`} cx="36%" cy="24%" r="72%">
            <stop offset="0%" stopColor="#4c4180" />
            <stop offset="52%" stopColor="#2b2350" />
            <stop offset="100%" stopColor="#16122d" />
          </radialGradient>
          <radialGradient id={`${uid}-belly`} cx="45%" cy="32%" r="68%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="72%" stopColor="#f2f0fb" />
            <stop offset="100%" stopColor="#dcd6f2" />
          </radialGradient>
          <linearGradient id={`${uid}-beak`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f8c882" />
            <stop offset="65%" stopColor="#eba24d" />
            <stop offset="100%" stopColor="#cf7e2f" />
          </linearGradient>
          <linearGradient id={`${uid}-scarf`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={scarfLight} />
            <stop offset="55%" stopColor={scarfMain} />
            <stop offset="100%" stopColor={scarfDark} />
          </linearGradient>
          <radialGradient id={`${uid}-halo`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#c4acff" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#c4acff" stopOpacity="0" />
          </radialGradient>
          <radialGradient id={`${uid}-shadow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#17152c" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#17152c" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Optional backdrop */}
        {backdrop === "aurora" && (
          <circle cx="110" cy="112" r="96" fill={`url(#${uid}-halo)`} />
        )}
        {backdrop === "paper" && (
          <circle
            cx="110"
            cy="112"
            r="92"
            fill="#f7f5fc"
            stroke="#dedfeb"
            strokeWidth="2"
          />
        )}

        {/* Ground contact shadow */}
        <motion.ellipse
          cx="110"
          cy="196"
          initial={false}
          rx={52}
          ry="11"
          fill={`url(#${uid}-shadow)`}
          animate={
            staticMode
              ? { opacity: 1 }
              : mood === "jump"
                ? { rx: [52, 34, 52, 42, 52], opacity: [1, 0.55, 1, 0.72, 1] }
                : mood === "celebrate"
                  ? { rx: [52, 38, 52], opacity: [1, 0.65, 1] }
                  : { rx: [52, 48, 52] }
          }
          transition={bodyTransition}
        />

        {/* Subtle one-shot confetti on celebrate */}
        {mood === "celebrate" &&
          !staticMode &&
          CONFETTI_PIECES.map((piece, i) => (
            <motion.rect
              key={i}
              x={110 - piece.s / 2}
              y={104 - piece.s / 2}
              width={piece.s}
              height={piece.s * 1.4}
              rx="2"
              fill={piece.c}
              initial={{ x: 0, y: 0, opacity: 0, scale: 0.4, rotate: 0 }}
              animate={{
                x: piece.x,
                y: piece.y,
                opacity: [0, 1, 1, 0],
                scale: [0.4, 1, 0.9, 0.6],
                rotate: piece.r,
              }}
              transition={{
                duration: 1.35,
                delay: i * 0.04,
                ease: "easeOut",
              }}
            />
          ))}

        {/* Articulated body */}
        <motion.g
          style={{ transformOrigin: "110px 180px" }}
          animate={bodyAnimate}
          transition={bodyTransition}
        >
          {/* Feet */}
          <ellipse
            cx="88"
            cy="190"
            rx="18"
            ry="9"
            fill={`url(#${uid}-beak)`}
          />
          <ellipse
            cx="132"
            cy="190"
            rx="18"
            ry="9"
            fill={`url(#${uid}-beak)`}
          />
          <ellipse cx="86" cy="187" rx="8" ry="3.5" fill="#fde3b6" opacity="0.6" />
          <ellipse cx="130" cy="187" rx="8" ry="3.5" fill="#fde3b6" opacity="0.6" />

          {/* Left flipper (behind edge) */}
          <motion.g
            style={{ transformOrigin: "58px 124px" }}
            animate={leftFlipperAnimate}
            transition={{
              duration: mood === "jump" ? 0.72 : 2.6,
              ease: "easeInOut",
              repeat: mood === "celebrate" ? 2 : mood === "jump" ? 0 : Infinity,
            }}
          >
            <path
              d="M64 114 C40 124 30 152 44 166 C52 174 66 156 68 134 Z"
              fill={`url(#${uid}-plumage)`}
            />
          </motion.g>

          {/* Right flipper (waves / points / celebrates) */}
          <motion.g
            style={{ transformOrigin: "162px 124px" }}
            animate={rightFlipperAnimate}
            transition={rightFlipperTransition}
          >
            <path
              d="M156 114 C180 124 190 152 176 166 C168 174 154 156 152 134 Z"
              fill={`url(#${uid}-plumage)`}
            />
          </motion.g>

          {/* Rounded torso */}
          <ellipse
            cx="110"
            cy="142"
            rx="56"
            ry="52"
            fill={`url(#${uid}-plumage)`}
          />
          {/* Subtle torso rim light */}
          <ellipse
            cx="90"
            cy="126"
            rx="24"
            ry="32"
            fill="#ffffff"
            opacity="0.06"
          />
          {/* Belly */}
          <ellipse
            cx="110"
            cy="149"
            rx="40"
            ry="39"
            fill={`url(#${uid}-belly)`}
          />

          {/* Purple scarf + FinCreds emblem */}
          {showScarf && (
            <g>
              {/* Scarf tail */}
              <motion.path
                d="M126 114 C138 122 146 138 144 158 C139 162 128 162 122 156 C124 139 120 124 116 116 Z"
                fill={`url(#${uid}-scarf)`}
                style={{ transformOrigin: "126px 116px" }}
                animate={
                  staticMode
                    ? { rotate: 0 }
                    : mood === "jump" || mood === "celebrate"
                      ? { rotate: [0, -10, 4, 0] }
                      : { rotate: [0, -2.5, 0] }
                }
                transition={{
                  duration: 2.8,
                  ease: "easeInOut",
                  repeat: mood === "jump" ? 0 : Infinity,
                }}
              />
              {/* Emblem on scarf tail */}
              <circle cx="133" cy="146" r="7.5" fill="#17152c" opacity="0.92" />
              <path
                d="M130.5 150 V142 H136.2 L134.8 143.6 H132.3 V145.3 H134.7 L133.4 146.9 H132.3 V150 Z"
                fill="#ffffff"
              />
              <circle cx="135.8" cy="148.6" r="1.4" fill="#8beac3" />

              {/* Scarf wrap around neck */}
              <path
                d="M64 106 C80 122 140 122 156 106 C160 112 156 121 150 123 C128 130 92 130 70 123 C64 121 60 112 64 106 Z"
                fill={`url(#${uid}-scarf)`}
              />
              <path
                d="M72 110 C94 120 126 120 148 110"
                stroke="#ffffff"
                strokeOpacity="0.32"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* Optional financial notebook prop */}
          {mood === "notebook" && (
            <motion.g
              initial={staticMode ? false : { scale: 0.8, y: 12, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              transition={{ duration: 0.36, ease: "easeOut" }}
            >
              {/* Left & right open pages */}
              <rect
                x="66"
                y="144"
                width="88"
                height="46"
                rx="8"
                fill="#4422a0"
              />
              <path
                d="M72 148 H108 Q110 148 110 151 V184 Q108 182 104 182 H72 Z"
                fill="#ffffff"
              />
              <path
                d="M148 148 H112 Q110 148 110 151 V184 Q112 182 116 182 H148 Z"
                fill="#f6f4fc"
              />
              <line x1="80" y1="158" x2="101" y2="158" stroke="#c4acff" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="80" y1="166" x2="96" y2="166" stroke="#dedfeb" strokeWidth="2.5" strokeLinecap="round" />
              <line x1="80" y1="174" x2="100" y2="174" stroke="#dedfeb" strokeWidth="2.5" strokeLinecap="round" />
              <path
                d="M122 166 L128 172 L140 158"
                stroke="#046848"
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </motion.g>
          )}

          {/* Articulated head */}
          <motion.g
            style={{ transformOrigin: "110px 104px" }}
            animate={{ rotate: headTilt }}
            transition={{ duration: staticMode ? 0 : 0.38, ease: "easeOut" }}
          >
            {/* Head sphere */}
            <circle cx="110" cy="76" r="50" fill={`url(#${uid}-plumage)`} />
            {/* Crown sheen for subtle 3D depth */}
            <ellipse
              cx="94"
              cy="44"
              rx="22"
              ry="12"
              transform="rotate(-14 94 44)"
              fill="#ffffff"
              opacity="0.11"
            />
            {/* Soft little tuft */}
            <path
              d="M106 27 C104 16 116 14 115 26 C119 19 128 22 121 30"
              fill="#2b2350"
            />

            {/* Heart-shaped white face mask */}
            <path
              d="M110 118 C82 118 68 98 70 76 C72 58 84 47 97 50 C104 52 108 58 110 62 C112 58 116 52 123 50 C136 47 148 58 150 76 C152 98 138 118 110 118 Z"
              fill={`url(#${uid}-belly)`}
            />

            {/* Blush cheeks */}
            <ellipse cx="82" cy="92" rx="8" ry="4.5" fill="#d8c3fb" opacity="0.7" />
            <ellipse cx="138" cy="92" rx="8" ry="4.5" fill="#d8c3fb" opacity="0.7" />

            {/* Eyes */}
            {happyEyes ? (
              <g stroke="#17152c" strokeWidth="4" strokeLinecap="round" fill="none">
                <path d="M84 78 C86 68 99 68 101 78" />
                <path d="M119 78 C121 68 134 68 136 78" />
              </g>
            ) : calmEyes ? (
              <g>
                <ellipse cx="92" cy="77" rx="7.5" ry="6.5" fill="#17152c" />
                <ellipse cx="128" cy="77" rx="7.5" ry="6.5" fill="#17152c" />
                <circle cx="94.5" cy="74.5" r="2.2" fill="#ffffff" />
                <circle cx="130.5" cy="74.5" r="2.2" fill="#ffffff" />
                {/* Soft empathetic eyebrows */}
                <path
                  d="M84 65 Q92 61 99 64"
                  stroke="#3b3169"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M121 64 Q128 61 136 65"
                  stroke="#3b3169"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  fill="none"
                />
              </g>
            ) : (
              <g>
                {/* Left eye */}
                <motion.g
                  style={{ transformOrigin: "92px 76px" }}
                  animate={
                    staticMode
                      ? { scaleY: 1 }
                      : { scaleY: [1, 1, 0.12, 1, 1] }
                  }
                  transition={{
                    duration: 4.4,
                    times: [0, 0.86, 0.9, 0.94, 1],
                    repeat: Infinity,
                  }}
                >
                  <circle cx="92" cy="76" r="8.5" fill="#17152c" />
                  <motion.circle
                    cx={94.5 + eyeShiftX}
                    cy={73 + eyeShiftY}
                    r="2.9"
                    fill="#ffffff"
                    animate={
                      staticMode || mood !== "idle"
                        ? undefined
                        : { cx: [94.5, 96.5, 92.5, 94.5] }
                    }
                    transition={{ duration: 5.5, repeat: Infinity }}
                  />
                  <circle
                    cx={90 + eyeShiftX * 0.5}
                    cy={79 + eyeShiftY * 0.5}
                    r="1.2"
                    fill="#c4acff"
                  />
                </motion.g>
                {/* Right eye */}
                <motion.g
                  style={{ transformOrigin: "128px 76px" }}
                  animate={
                    staticMode
                      ? { scaleY: 1 }
                      : { scaleY: [1, 1, 0.12, 1, 1] }
                  }
                  transition={{
                    duration: 4.4,
                    times: [0, 0.86, 0.9, 0.94, 1],
                    repeat: Infinity,
                  }}
                >
                  <circle cx="128" cy="76" r="8.5" fill="#17152c" />
                  <motion.circle
                    cx={130.5 + eyeShiftX}
                    cy={73 + eyeShiftY}
                    r="2.9"
                    fill="#ffffff"
                    animate={
                      staticMode || mood !== "idle"
                        ? undefined
                        : { cx: [130.5, 132.5, 128.5, 130.5] }
                    }
                    transition={{ duration: 5.5, repeat: Infinity }}
                  />
                  <circle
                    cx={126 + eyeShiftX * 0.5}
                    cy={79 + eyeShiftY * 0.5}
                    r="1.2"
                    fill="#c4acff"
                  />
                </motion.g>
              </g>
            )}

            {/* Rounded beak */}
            <path
              d="M99 87 C104 82 116 82 121 87 C124 91 117 101 110 101 C103 101 96 91 99 87 Z"
              fill={`url(#${uid}-beak)`}
            />
            <ellipse
              cx="110"
              cy="87"
              rx="6.5"
              ry="2.2"
              fill="#fde7c2"
              opacity="0.7"
            />
            {/* Friendly mouth line */}
            <path
              d="M103 91 Q110 95 117 91"
              stroke="#9c5617"
              strokeWidth="1.6"
              strokeLinecap="round"
              fill="none"
              opacity="0.6"
            />

            {/* Optional Glasses accessory */}
            {accessory === "glasses" && (
              <g stroke="#6035cb" strokeWidth="3.2" fill="#e9e1ff" fillOpacity="0.2">
                <circle cx="92" cy="76" r="14" />
                <circle cx="128" cy="76" r="14" />
                <path d="M106 76 H114" fill="none" />
                <path d="M78 74 L66 71" fill="none" />
                <path d="M142 74 L154 71" fill="none" />
              </g>
            )}

            {/* Optional Cap accessory */}
            {accessory === "hat-cap" && (
              <g>
                <path
                  d="M72 48 C74 22 146 22 148 48 Z"
                  fill="#6035cb"
                />
                <path
                  d="M68 48 Q110 40 156 50 Q146 56 112 52 Q84 52 68 48 Z"
                  fill="#4422a0"
                />
                <circle cx="110" cy="24" r="4" fill="#c4acff" />
              </g>
            )}
          </motion.g>
        </motion.g>

        {/* Subtle thinking dots */}
        {mood === "thinking" && (
          <g transform="translate(154, 24)">
            <rect
              x="0"
              y="0"
              width="42"
              height="22"
              rx="11"
              fill="#ffffff"
              stroke="#dedfeb"
              strokeWidth="2"
            />
            {[11, 21, 31].map((cx, i) => (
              <motion.circle
                key={cx}
                cx={cx}
                cy="11"
                r="3"
                fill="#6035cb"
                animate={
                  staticMode ? { opacity: 0.7 } : { opacity: [0.3, 1, 0.3] }
                }
                transition={{
                  duration: 1.2,
                  delay: i * 0.22,
                  repeat: Infinity,
                }}
              />
            ))}
          </g>
        )}
      </svg>
    </div>
  );
}

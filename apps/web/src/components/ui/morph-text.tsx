"use client";

import React, { useId } from "react";
import { cn } from "@/lib/utils";

export interface MorphTextProps {
  /**
   * Array of words / phrases to cycle through.
   * @default ["CREATE", "DESIGN", "DEVELOP"]
   */
  words?: string[];
  /**
   * Duration (ms) each word is displayed before transitioning.
   * @default 5000
   */
  interval?: number;
  /**
   * Optional subtext rendered beneath the morphing word.
   */
  subtext?: string;
  /**
   * Font size passed as a CSS value (e.g. "clamp(3rem, 15vw, 10rem)" or "inherit").
   */
  fontSize?: string;
  /**
   * Font family. Defaults to var(--font-sans) (Inter).
   */
  fontFamily?: string;
  /** Extra CSS classes on the root wrapper. */
  className?: string;
  /** Extra CSS classes on the morphing text container. */
  textClassName?: string;
  /** Extra CSS classes on the subtext element. */
  subtextClassName?: string;
}

export function MorphText({
  words = ["CREATE", "DESIGN", "DEVELOP"],
  interval = 5000,
  subtext,
  fontSize = "clamp(3rem, 15vw, 10rem)",
  fontFamily = "var(--font-sans)",
  className,
  textClassName,
  subtextClassName,
}: MorphTextProps) {
  const uid = useId().replace(/:/g, "");
  const filterId = `morph-threshold-${uid}`;

  const wordDuration = interval / 1000;
  const totalDuration = wordDuration * words.length;
  // Offset by 16% of totalDuration so the first phrase starts sharp on load
  // and continues morphing automatically every `interval` ms.
  const initialOffset = totalDuration * 0.16;

  return (
    <div className={cn("morph-text-root relative flex flex-col items-center", className)}>
      <svg
        aria-hidden="true"
        focusable="false"
        style={{ position: "absolute", width: 0, height: 0, pointerEvents: "none" }}
      >
        <defs>
          <filter id={filterId}>
            <feColorMatrix
              in="SourceGraphic"
              type="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 25 -9"
              result="goo"
            />
            <feComposite in="SourceGraphic" in2="goo" operator="atop" />
          </filter>
        </defs>
      </svg>

      <div
        className={cn("morph-text-container relative w-full select-none font-semibold", textClassName)}
        style={{
          fontSize,
          filter: `url(#${filterId})`,
          fontFamily,
        }}
      >
        <div
          className="morph-word-rotator relative flex w-full items-center justify-center"
          style={{ height: "1.18em" }}
        >
          {words.map((word, i) => (
            <span
              key={`${word}-${i}`}
              className="morph-word absolute"
              style={{
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
                opacity: i === 0 ? 1 : 0,
                whiteSpace: "nowrap",
                animationName: "morph-word-rotate",
                animationDuration: `${totalDuration}s`,
                animationDelay: `${i * wordDuration - initialOffset}s`,
                animationTimingFunction: "ease-in-out",
                animationIterationCount: "infinite",
                animationFillMode: "both",
              }}
            >
              {word}
            </span>
          ))}
        </div>
      </div>

      {subtext && (
        <p
          className={cn(
            "morph-subtext mt-8 uppercase tracking-[0.2em] text-[#888]",
            subtextClassName
          )}
          style={{
            fontSize: "1.2rem",
            opacity: 0,
            animation: "morph-fade-up 1s ease-out 1s forwards",
            fontFamily,
          }}
        >
          {subtext}
        </p>
      )}

      <style>{`
        @keyframes morph-word-rotate {
          0% {
            opacity: 0;
            filter: blur(18px);
            transform: translate(-50%, -50%) scale(0.84);
          }
          6% {
            opacity: 0.55;
            filter: blur(8px);
          }
          14%, 32% {
            opacity: 1;
            filter: blur(0px);
            transform: translate(-50%, -50%) scale(1);
          }
          42% {
            opacity: 0.5;
            filter: blur(8px);
          }
          48%, 100% {
            opacity: 0;
            filter: blur(18px);
            transform: translate(-50%, -50%) scale(1.14);
          }
        }

        @keyframes morph-fade-up {
          from { opacity: 0; transform: translateY(20px); }
          to   { opacity: 1; transform: translateY(0); }
        }

        @media (prefers-reduced-motion: reduce) {
          .morph-word {
            animation: none !important;
          }
          .morph-word:first-child {
            opacity: 1 !important;
            filter: none !important;
            transform: translate(-50%, -50%) scale(1) !important;
          }
          .morph-word:not(:first-child) {
            opacity: 0 !important;
          }
        }
      `}</style>
    </div>
  );
}

export default MorphText;

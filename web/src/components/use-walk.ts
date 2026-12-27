"use client";

import { useEffect, useRef, useState } from "react";
import { LAST_STEP } from "@/lib/route";

/** How long the whole route takes when someone presses Walk, in seconds. */
const WALK = 32;

/** The group's place on the route, and the ways to move it. */
export function useWalk(first: number) {
  const [step, setStep] = useState(first);
  const [playing, setPlaying] = useState(false);
  const frame = useRef(0);

  const stop = () => {
    cancelAnimationFrame(frame.current);
    setPlaying(false);
  };
  // Next.js keeps the page hidden after someone leaves it, so the walk has to stop then.
  useEffect(() => stop, []);

  const jump = (to: number) => {
    stop();
    setStep(to);
  };

  /** Walks to a place, or goes there at once for someone who asked for less motion. */
  const to = (end: number) => {
    stop();
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return setStep(end);
    const time = Math.min(1600, 300 + Math.abs(end - step) * 12);
    const begin = performance.now();
    const move = (now: number) => {
      const share = Math.min(1, Math.max(0, now - begin) / time);
      const eased = share < 0.5 ? 2 * share ** 2 : 1 - (2 - 2 * share) ** 2 / 2;
      setStep(step + (end - step) * eased);
      if (share < 1) frame.current = requestAnimationFrame(move);
    };
    frame.current = requestAnimationFrame(move);
  };

  const toggle = () => {
    if (playing) return stop();
    cancelAnimationFrame(frame.current);
    setPlaying(true);
    let at = step >= LAST_STEP ? 0 : step;
    let last = performance.now();
    const move = (now: number) => {
      // A slow frame doesn't make the group jump ahead.
      at = Math.min(LAST_STEP, at + (Math.min(60, Math.max(0, now - last)) / 1000) * (LAST_STEP / WALK));
      last = now;
      setStep(at);
      if (at < LAST_STEP) frame.current = requestAnimationFrame(move);
      else setPlaying(false);
    };
    frame.current = requestAnimationFrame(move);
  };

  return { step, playing, jump, to, toggle };
}

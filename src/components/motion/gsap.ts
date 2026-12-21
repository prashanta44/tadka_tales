"use client";

/**
 * One place to register GSAP plugins, so every component shares the same instances.
 * All plugins ship in the public `gsap` package; none needs a licence key.
 */
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { Flip } from "gsap/Flip";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, SplitText, Flip, DrawSVGPlugin, useGSAP);

/** matchMedia query for "animations allowed". Everything scroll-linked lives behind it. */
export const MOTION_OK = "(prefers-reduced-motion: no-preference)";
/** Large screen with a mouse or trackpad: pinning, tilt and magnetic effects. */
export const DESKTOP = "(min-width: 1024px) and (prefers-reduced-motion: no-preference)";
/** Hover-capable pointer, used for cursor-led effects only. */
export const FINE_POINTER = "(pointer: fine) and (prefers-reduced-motion: no-preference)";

export function reducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Height of the sticky site header, so pinned sections start below it rather than under it. */
export function headerOffset() {
  return document.querySelector("header")?.getBoundingClientRect().height ?? 0;
}

/** The resolved background colour of the first element after `el` that paints one, else the page's. */
export function nextBackground(el: Element | null): string {
  let n = el?.nextElementSibling ?? null;
  while (n) {
    const bg = getComputedStyle(n).backgroundColor;
    if (bg && bg !== "transparent" && !bg.startsWith("rgba(0, 0, 0, 0")) return bg;
    if (n.getBoundingClientRect().height > 0) break;
    n = n.nextElementSibling;
  }
  return getComputedStyle(document.body).backgroundColor;
}

export { gsap, ScrollTrigger, SplitText, Flip, useGSAP };

/**
 * Builds a scene only once `el` comes within half a screen of the viewport. Below-the-fold
 * scenes then cost nothing at load, and their setup happens a piece at a time while scrolling
 * instead of in one long task that delays the first tap. `setup` runs inside `ctx`, so whatever
 * it creates is reverted with that context. Returns a function that stops waiting.
 */
export function whenNear(ctx: gsap.Context, el: Element, setup: () => void | (() => void), scope?: Element): () => void {
  const run = ctx.add("", setup, scope) as () => void;
  // Built in an idle moment, so a tap or click that is already waiting is handled first.
  const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1));
  const cancelIdle = window.cancelIdleCallback ?? window.clearTimeout;
  let pending = 0;
  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      pending = idle(run, { timeout: 400 });
    },
    { rootMargin: "50% 0px" },
  );
  io.observe(el);
  return () => {
    io.disconnect();
    if (pending) cancelIdle(pending);
  };
}

/** After a pin is added late, every trigger further down must be measured again. */
export function remeasure() {
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
}

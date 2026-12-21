"use client";

import { gsap, SplitText, useGSAP, MOTION_OK, DESKTOP, whenNear } from "./gsap";

/**
 * Scroll choreography shared by the home page's server-rendered sections. Sections opt in with
 * data attributes, so content stays in the server components and this file owns only motion.
 * Everything is scrubbed to scroll position, so it plays backwards as naturally as forwards,
 * and nothing here runs when reduced motion is requested.
 */
export function HomeMotion() {
  useGSAP(() => {
    const main = document.getElementById("main");
    if (!main) return;
    const mm = gsap.matchMedia();
    // Each element's scene is built only as it nears the viewport (see whenNear), so none of this
    // competes with hydration and the hero's entrance for the main thread.
    const scenes = (ctx: gsap.Context) => {
      const stops: (() => void)[] = [];
      const near = <T extends HTMLElement>(selector: string, setup: (el: T) => void) =>
        main.querySelectorAll<T>(selector).forEach((el) => stops.push(whenNear(ctx, el, () => setup(el))));
      return { near, stop: () => stops.forEach((s) => s()) };
    };

    mm.add(MOTION_OK, (ctx) => {
      const { near, stop } = scenes(ctx);
      // Section headings: characters stand up from their baseline, one after another.
      near("section:not([data-hero]) h2", (h) => {
        const split = SplitText.create(h, { type: "words,chars", charsClass: "split-char" });
        h.dataset.split = "chars";
        gsap.from(split.chars, {
          yPercent: 60,
          rotationX: -95,
          autoAlpha: 0,
          transformOrigin: "50% 100%",
          stagger: 0.025,
          ease: "power3.out",
          scrollTrigger: { trigger: h, start: "top 92%", end: "top 58%", scrub: 0.6 },
        });
      });

      // Colour fields arrive through a rounded window that opens to full bleed.
      near("[data-curtain]", (s) => {
        gsap.fromTo(
          s,
          { clipPath: "inset(7% 5% 0% 5% round 56px)" },
          {
            clipPath: "inset(0% 0% 0% 0% round 0px)",
            ease: "none",
            scrollTrigger: { trigger: s, start: "top bottom", end: "top 25%", scrub: true },
          },
        );
      });

      // Layered parallax: data-speed < 1 trails the scroll, > 1 runs ahead of it.
      near("[data-speed]", (el) => {
        const speed = Number(el.dataset.speed) || 1;
        gsap.fromTo(
          el,
          { y: () => (1 - speed) * -180 },
          { y: () => (1 - speed) * 180, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true, invalidateOnRefresh: true } },
        );
      });

      // Brand story: the picture opens like an aperture, then the copy lights up as it is read.
      near("[data-aperture]", (el) => {
        gsap.fromTo(
          el,
          { clipPath: "circle(12% at 50% 50%)" },
          { clipPath: "circle(75% at 50% 50%)", ease: "none", scrollTrigger: { trigger: el, start: "top 90%", end: "center 45%", scrub: true } },
        );
        gsap.fromTo(el.firstElementChild, { scale: 1.35, rotate: -18 }, { scale: 1, rotate: 0, ease: "none", scrollTrigger: { trigger: el, start: "top 90%", end: "bottom 30%", scrub: true } });
      });
      near("[data-read]", (el) => {
        const split = SplitText.create(el, { type: "words" });
        gsap.fromTo(split.words, { opacity: 0.18 }, { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 45%", scrub: true } });
      });

      // Offers: tickets are dealt from one stack into their places.
      near("[data-deal]", (list) => {
        const cards = gsap.utils.toArray<HTMLElement>(list.children);
        const centre = list.getBoundingClientRect().width / 2;
        gsap.from(cards, {
          x: (_: number, c: HTMLElement) => centre - (c.offsetLeft + c.offsetWidth / 2),
          y: 140,
          rotate: (i: number) => [-14, 9, -4, 12][i % 4],
          scale: 0.85,
          ease: "power3.out",
          stagger: 0.08,
          scrollTrigger: { trigger: list, start: "top 92%", end: "top 45%", scrub: 0.6 },
        });
      });

      // How it works: a dotted route is drawn through the steps and each icon stamps down as it passes.
      near("[data-route]", (wrap) => {
        const path = wrap.querySelector("[data-route-path]");
        const steps = wrap.querySelectorAll("[data-route-step]");
        const tl = gsap.timeline({ scrollTrigger: { trigger: wrap, start: "top 80%", end: "bottom 60%", scrub: 0.6 } });
        if (path) tl.fromTo(path, { drawSVG: "0%" }, { drawSVG: "100%", ease: "none", duration: steps.length }, 0);
        steps.forEach((s, i) => tl.from(s, { scale: 0, rotate: -45, autoAlpha: 0, duration: 0.6, ease: "back.out(2)" }, i * 0.9));
      });
      return stop;
    });

    // Category plates roll in from the right like they were bowled across the counter.
    mm.add(DESKTOP, (ctx) => {
      const { near, stop } = scenes(ctx);
      near("[data-roll]", (list) => {
        gsap.from(list.children, {
          xPercent: 140,
          rotate: 200,
          ease: "power3.out",
          stagger: 0.06,
          scrollTrigger: { trigger: list, start: "top 95%", end: "top 50%", scrub: 0.6 },
        });
      });
      return stop;
    });

    return () => mm.revert();
  });

  return null;
}

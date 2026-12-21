"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { DishImage } from "@/components/food/dish-image";
import { isHotDish } from "@/components/food/dish-art";
import { formatPaise } from "@/lib/money";
import type { BlockData } from "@/lib/content-schemas";
import type { ProductWithModifiers } from "@/types/domain";
import { AddToCart } from "@/components/food/add-to-cart";
import { gsap, ScrollTrigger, SplitText, useGSAP, MOTION_OK, nextBackground } from "@/components/motion/gsap";

/**
 * Garnish around the dish, in three depth bands. `depth` drives mouse parallax and scroll speed;
 * `front` ones sit over the plate so the scene reads as layered space, not a flat sticker.
 */
const GARNISH = [
  { x: "6%", y: "12%", r: -20, depth: 0.9, el: "chilli", front: false },
  { x: "80%", y: "4%", r: 30, depth: 0.55, el: "leaf", front: false },
  { x: "86%", y: "60%", r: -10, depth: 1.35, el: "star", front: true },
  { x: "2%", y: "68%", r: 15, depth: 0.7, el: "leaf", front: false },
  { x: "60%", y: "86%", r: 0, depth: 1.5, el: "seeds", front: true },
  { x: "30%", y: "0%", r: 0, depth: 1.15, el: "seeds", front: false },
  { x: "18%", y: "84%", r: 40, depth: 1.7, el: "chilli", front: true },
] as const;

function Garnish({ el }: { el: (typeof GARNISH)[number]["el"] }) {
  if (el === "chilli")
    return (
      <svg viewBox="0 0 60 30" className="w-16 md:w-24">
        <path d="M4 18 C 16 4, 40 4, 52 12 C 40 20, 18 26, 4 18 Z" fill="#7A1A10" />
        <path d="M52 12 C 56 8, 58 6, 58 2" stroke="#3E8A3A" strokeWidth="3" fill="none" strokeLinecap="round" />
      </svg>
    );
  if (el === "leaf")
    return (
      <svg viewBox="0 0 40 20" className="w-12 md:w-16">
        <path d="M2 10 C 12 0, 30 0, 38 10 C 30 20, 12 20, 2 10 Z" fill="#3E8A3A" />
        <path d="M4 10 L 36 10" stroke="#244837" strokeWidth="1.5" />
      </svg>
    );
  if (el === "star")
    return (
      <svg viewBox="0 0 40 40" className="w-12 md:w-16">
        {Array.from({ length: 8 }, (_, i) => (
          <ellipse key={i} cx="20" cy="9" rx="4" ry="9" fill="#5B2412" transform={`rotate(${i * 45} 20 20)`} />
        ))}
        <circle cx="20" cy="20" r="4" fill="#3A1408" />
      </svg>
    );
  return (
    <svg viewBox="0 0 40 24" className="w-10 md:w-14">
      {[[6, 8], [16, 14], [26, 6], [34, 16], [12, 20]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="3" fill="#F2B632" />
      ))}
    </svg>
  );
}

/** Three wisps of steam. Drawn with strokes so they can loop without any image assets. */
function Steam() {
  return (
    <svg viewBox="0 0 120 80" className="hero-steam pointer-events-none absolute left-1/2 top-[-6%] w-[34%] -translate-x-1/2" aria-hidden>
      {["M30 78 C 18 58, 42 46, 30 24 S 34 4, 28 0", "M60 78 C 48 56, 72 44, 60 22 S 64 4, 58 0", "M90 78 C 78 58, 102 46, 90 24 S 94 4, 88 0"].map((d, i) => (
        <path key={i} d={d} stroke="#FFF6E2" strokeWidth="5" strokeLinecap="round" fill="none" style={{ animationDelay: `${i * 0.7}s` }} />
      ))}
    </svg>
  );
}

export function Hero({ data, dishes }: { data: BlockData<"home.hero">; dishes: ProductWithModifiers[] }) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const dish = dishes[active];
  const animate = data.animation.enabled && data.animation.effect !== "static";
  const strength = { low: 0.5, medium: 1, high: 1.6 }[data.animation.intensity];

  useGSAP(
    () => {
      document.documentElement.classList.add("gsap-ready");
      const mm = gsap.matchMedia();

      mm.add({ motion: MOTION_OK, fine: "(pointer: fine)", wide: "(min-width: 768px)" }, (ctx) => {
        const { motion, fine, wide } = ctx.conditions as { motion: boolean; fine: boolean; wide: boolean };
        if (!motion) {
          gsap.set("[data-reveal]", { clearProps: "all" });
          return;
        }

        // ---- 1. Entrance: one choreographed sequence --------------------------------------------
        // Lines were hidden by CSS before paint; split each into characters and let them rise
        // through the line's mask with a slight lean, so the type lands like it was set by hand.
        gsap.set("[data-reveal='up']", { y: 0, yPercent: 0 });
        const lines = gsap.utils.toArray<HTMLElement>(".hero-line");
        const splits = lines.map((l) => SplitText.create(l, { type: "words,chars", charsClass: "hero-char" }));
        const body = SplitText.create(".hero-body", { type: "lines", mask: "lines" });

        const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
        tl.from(".hero-sun", { scale: 0, duration: 1.4, transformOrigin: "50% 50%" }, 0)
          .from(".hero-ghost", { xPercent: 18, autoAlpha: 0, duration: 1.6 }, 0.1);
        splits.forEach((s, i) => {
          // Transforms are cleared once landed: a leftover one keeps every letter on its own GPU layer.
          tl.from(s.chars, { yPercent: 115, rotate: 12, duration: 1.1, stagger: 0.028, clearProps: "transform" }, 0.12 + i * 0.14);
        });
        tl.set(".hero-body", { opacity: 1 }, 0.4)
          .from(body.lines, { yPercent: 105, duration: 1, stagger: 0.08, clearProps: "transform" }, 0.45)
          .from(".hero-dish", { scale: 0.35, rotate: -140, y: 60, duration: 1.5, ease: "back.out(1.3)" }, 0.2);

        // Garnish bursts out of the plate and settles into its orbit.
        const stage = root.current!.querySelector<HTMLElement>(".hero-stage")!.getBoundingClientRect();
        gsap.utils.toArray<HTMLElement>(".hero-garnish").forEach((g, i) => {
          const r = g.getBoundingClientRect();
          tl.from(
            g,
            {
              x: stage.left + stage.width / 2 - (r.left + r.width / 2),
              y: stage.top + stage.height / 2 - (r.top + r.height / 2),
              scale: 0,
              rotate: -180,
              duration: 1.2,
              ease: "expo.out",
            },
            0.65 + i * 0.04,
          );
        });
        tl.from(".hero-meta > *", { y: 24, autoAlpha: 0, duration: 0.7, stagger: 0.06, clearProps: "transform" }, 0.9);

        // ---- 2. Scroll: the hero hands over to the next section ---------------------------------
        // The dark sun behind the dish swells and takes on the next section's colour, the headline
        // lines drift apart, and the dish turns and sinks toward the boundary. Nothing is pinned.
        gsap.set(".hero-flood", { backgroundColor: nextBackground(root.current) });
        const out = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: 0.5 },
        });
        out
          .to(".hero-sun", { scale: 1.25, duration: 1 }, 0)
          .fromTo(
            ".hero-flood",
            { clipPath: `circle(0% at ${wide ? "72% 46%" : "50% 70%"})` },
            { clipPath: `circle(150% at ${wide ? "72% 46%" : "50% 70%"})`, duration: 0.62, ease: "power1.in" },
            0.04,
          )
          .to(".hero-ghost", { xPercent: -28, duration: 1 }, 0)
          .to(".hero-dish-scroll", { rotate: 160, scale: wide ? 1.2 : 1.05, y: wide ? "22vh" : "10vh", duration: 1 }, 0)
          .to(".hero-dish-scroll", { autoAlpha: 0, scale: 0.7, duration: 0.25, ease: "power2.in" }, 0.75)
          .to(".hero-steam", { autoAlpha: 0, duration: 0.3 }, 0)
          .to(".hero-copy", { autoAlpha: 0, duration: 0.35 }, 0.42);
        lines.forEach((l, i) => out.to(l, { xPercent: i % 2 ? 14 : -12, duration: 1 }, 0));
        // Garnish leaves at different speeds: foreground fastest, so the depth bands separate.
        gsap.utils.toArray<HTMLElement>(".hero-g-scroll").forEach((el) => {
          out.to(el, { y: -Number(el.parentElement!.dataset.depth) * 140, duration: 1 }, 0);
        });

        // ---- 3. Idle motion ----------------------------------------------------------------------
        // Endless loops run as Web Animations on the separate `translate` and `rotate` properties:
        // the browser plays those on the compositor, so unlike a GSAP loop they cost the main
        // thread nothing per frame, and they stack on top of GSAP's own transforms.
        const loops: Animation[] = [];
        if (animate) {
          root.current!.querySelectorAll<HTMLElement>(".hero-garnish").forEach((g, i) => {
            const y = i % 2 ? 10 : -10;
            const turn = i % 2 ? 8 : -8;
            loops.push(
              g.animate([{ translate: "0 0", rotate: "0deg" }, { translate: `0 ${y}px`, rotate: `${turn}deg` }], {
                duration: (2.6 + i * 0.3) * 1000,
                delay: 2000,
                direction: "alternate",
                iterations: Infinity,
                easing: "ease-in-out",
              }),
            );
          });
          const spin = root.current!.querySelector<HTMLElement>(".hero-dish-spin");
          if (spin && data.animation.effect === "orbit") loops.push(spin.animate([{ rotate: "0deg" }, { rotate: "360deg" }], { duration: 90_000, iterations: Infinity }));
          // The loops and the CSS steam rest while the hero is off screen.
          const steam = root.current!.querySelectorAll<SVGPathElement>(".hero-steam path");
          ScrollTrigger.create({
            trigger: root.current,
            start: "top bottom",
            end: "bottom top",
            onToggle: ({ isActive }) => {
              loops.forEach((a) => (isActive ? a.play() : a.pause()));
              steam.forEach((p) => (p.style.animationPlayState = isActive ? "" : "paused"));
            },
          });
        }
        const stopLoops = () => loops.forEach((a) => a.cancel());

        // ---- 4. Pointer: perspective tilt plus depth parallax ------------------------------------
        if (!fine) return stopLoops;
        const tiltX = gsap.quickTo(".hero-tilt", "rotationY", { duration: 0.9, ease: "power3" });
        const tiltY = gsap.quickTo(".hero-tilt", "rotationX", { duration: 0.9, ease: "power3" });
        const ghost = gsap.quickTo(".hero-ghost-inner", "x", { duration: 1.4, ease: "power3" });
        const setters = gsap.utils.toArray<HTMLElement>("[data-depth]").map((el) => ({
          x: gsap.quickTo(el, "x", { duration: 0.9, ease: "power3" }),
          y: gsap.quickTo(el, "y", { duration: 0.9, ease: "power3" }),
          d: Number(el.dataset.depth),
        }));
        const onMove = (e: PointerEvent) => {
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          tiltX(nx * 16 * strength);
          tiltY(-ny * 12 * strength);
          ghost(-nx * 60 * strength);
          for (const s of setters) {
            s.x(nx * 34 * strength * s.d);
            s.y(ny * 34 * strength * s.d);
          }
        };
        window.addEventListener("pointermove", onMove);
        return () => {
          stopLoops();
          window.removeEventListener("pointermove", onMove);
        };
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  const { contextSafe } = useGSAP({ scope: root });
  const switchTo = contextSafe((i: number) => {
    if (i === active) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setActive(i);
    const dir = i > active ? 1 : -1;
    gsap
      .timeline()
      .to(".hero-dish", { scale: 0.6, rotate: 120 * dir, x: 80 * dir, autoAlpha: 0, duration: 0.3, ease: "power2.in" })
      .to(".hero-ghost-word", { yPercent: -100 * dir, autoAlpha: 0, duration: 0.3, ease: "power2.in" }, 0)
      .add(() => setActive(i))
      .fromTo(".hero-dish", { scale: 0.6, rotate: -120 * dir, x: -80 * dir, autoAlpha: 0 }, { scale: 1, rotate: 0, x: 0, autoAlpha: 1, duration: 0.8, ease: "back.out(1.5)" }, "+=0.02")
      .fromTo(".hero-ghost-word", { yPercent: 100 * dir, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.7, ease: "expo.out" }, "<");
  });

  return (
    <section ref={root} data-hero className="relative isolate overflow-hidden bg-chilli text-cream" aria-labelledby="hero-title">
      {/* The dark "sun" behind the dish. On scroll it floods the hero with the next section's colour. */}
      <div aria-hidden className="hero-sun absolute -right-[20vw] top-[8%] -z-20 aspect-square w-[85vw] rounded-full bg-chilli-deep md:-right-[8vw] md:top-[-10%] md:w-[58vw]" />

      {/* Next section's colour, revealed from the plate outward as the hero scrolls away. */}
      <div aria-hidden className="hero-flood absolute inset-0 -z-10 [clip-path:circle(0%_at_72%_46%)]" />

      {/* Oversized outlined dish name, behind the plate: type and food share one composition. */}
      <div aria-hidden className="hero-ghost pointer-events-none absolute inset-x-0 top-[44%] -z-10 select-none overflow-hidden md:top-[30%]">
        <div className="hero-ghost-inner whitespace-nowrap pl-[38vw] md:pl-[44vw]">
          <span className="hero-ghost-word inline-block font-display text-[clamp(6rem,22vw,22rem)] font-extrabold leading-none text-cream/[0.09] [font-variation-settings:'wdth'_75]">
            {dish?.name}
          </span>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1440px] gap-6 px-4 pb-12 pt-10 md:grid-cols-12 md:px-8 md:pb-20 md:pt-14 lg:min-h-[calc(100svh-4.5rem)] lg:items-center">
        <div className="hero-copy relative z-10 md:col-span-7">
          <h1 id="hero-title" className="text-[length:var(--text-mega)] leading-[0.86] [font-variation-settings:'wdth'_75] [text-wrap:wrap]">
            {data.headline.map((line, i) => (
              <span key={i} className="block overflow-hidden pb-[0.06em]">
                <span data-reveal="up" className={`hero-line block ${i === data.headline.length - 1 ? "text-turmeric" : ""}`}>
                  {line}
                </span>
              </span>
            ))}
          </h1>
          <p data-reveal="fade" className="hero-body prose-serif mt-6 max-w-[34ch] text-[1.2rem] text-cream/90 md:text-[1.35rem]">
            {data.body}
          </p>
          {/* CTAs are never hidden by the entrance animation. */}
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={data.primary_cta.href} className="btn btn-turmeric text-lg" data-magnetic>
              {data.primary_cta.label}
            </Link>
            <Link href={data.secondary_cta.href} className="btn btn-ghost text-lg text-cream" data-magnetic>
              {data.secondary_cta.label}
            </Link>
          </div>
        </div>

        <div className="relative md:col-span-5">
          <div className="hero-stage relative mx-auto aspect-square w-[78vw] max-w-[560px] [perspective:1100px] md:w-full">
            <div className="hero-tilt relative h-full w-full [transform-style:preserve-3d]">
              {GARNISH.filter((g) => !g.front).map((g, i) => (
                <div key={`b${i}`} data-depth={g.depth} className="absolute" style={{ left: g.x, top: g.y }} aria-hidden>
                  <div className="hero-g-scroll">
                    <div className="hero-garnish" style={{ transform: `rotate(${g.r}deg)` }}>
                      <Garnish el={g.el} />
                    </div>
                  </div>
                </div>
              ))}
              {dish && (
                <div data-depth="0.35" className="absolute inset-[8%] [transform:translateZ(40px)]">
                  <div className="hero-dish-scroll h-full w-full">
                    <div className="hero-dish h-full w-full">
                      <div className="hero-dish-spin relative h-full w-full">
                        <DishImage
                          imageUrl={data.image_url || dish.image_url}
                          art={dish.art}
                          alt={dish.image_alt || dish.name}
                          className="h-full w-full drop-shadow-[0_34px_34px_rgba(33,27,23,0.4)]"
                          sizes="(max-width: 768px) 78vw, 560px"
                          priority
                        />
                      </div>
                      {animate && isHotDish(dish.art) && !data.image_url && <Steam />}
                    </div>
                  </div>
                </div>
              )}
              {GARNISH.filter((g) => g.front).map((g, i) => (
                <div key={`f${i}`} data-depth={g.depth} className="absolute [transform:translateZ(90px)]" style={{ left: g.x, top: g.y }} aria-hidden>
                  <div className="hero-g-scroll">
                    <div className="hero-garnish drop-shadow-[0_12px_10px_rgba(33,27,23,0.35)]" style={{ transform: `rotate(${g.r}deg)` }}>
                      <Garnish el={g.el} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="hero-copy">
            {dish && (
              <div className="hero-meta relative z-10 mt-2 flex flex-wrap items-end justify-between gap-4">
                <div aria-live="polite">
                  <p className="font-display text-2xl font-bold">{dish.name}</p>
                  <p className="text-cream/85">{formatPaise(dish.price_paise)}</p>
                </div>
                <AddToCart product={dish} className="btn btn-cream btn-sm" />
              </div>
            )}
            {dishes.length > 1 && (
              <div className="hero-meta relative z-10 mt-4 flex gap-2" role="group" aria-label="Choose a dish to preview">
                {dishes.map((d, i) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => switchTo(i)}
                    aria-pressed={i === active}
                    aria-label={`Show ${d.name}`}
                    className={`grid h-14 w-14 place-items-center rounded-full border-2 transition-[transform,border-color] duration-300 hover:-translate-y-0.5 hover:rotate-12 ${
                      i === active ? "border-turmeric bg-chilli-deep" : "border-cream/40"
                    }`}
                  >
                    <DishImage imageUrl={d.image_url} art={d.art} alt="" className="h-11 w-11" sizes="44px" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

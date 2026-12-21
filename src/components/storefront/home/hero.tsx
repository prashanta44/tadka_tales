"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { DishImage } from "@/components/food/dish-image";
import { formatPaise } from "@/lib/money";
import type { BlockData } from "@/lib/content-schemas";
import type { ProductWithModifiers } from "@/types/domain";
import { AddToCart } from "@/components/food/add-to-cart";

gsap.registerPlugin(useGSAP);

/** Floating garnish: decorative only, positioned around the dish. */
const GARNISH = [
  { x: "8%", y: "14%", r: -20, depth: 0.9, el: "chilli" },
  { x: "82%", y: "8%", r: 30, depth: 0.6, el: "leaf" },
  { x: "88%", y: "62%", r: -10, depth: 1.1, el: "star" },
  { x: "4%", y: "70%", r: 15, depth: 0.7, el: "leaf" },
  { x: "62%", y: "88%", r: 0, depth: 0.5, el: "seeds" },
  { x: "28%", y: "2%", r: 0, depth: 1.2, el: "seeds" },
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

export function Hero({ data, dishes }: { data: BlockData<"home.hero">; dishes: ProductWithModifiers[] }) {
  const root = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);
  const dish = dishes[active];
  const animate = data.animation.enabled && data.animation.effect !== "static";
  const strength = { low: 8, medium: 18, high: 30 }[data.animation.intensity];

  useGSAP(
    () => {
      document.documentElement.classList.add("gsap-ready");
      const mm = gsap.matchMedia();
      mm.add({ motion: "(prefers-reduced-motion: no-preference)", fine: "(pointer: fine)" }, (ctx) => {
        const { motion, fine } = ctx.conditions as { motion: boolean; fine: boolean };
        if (!motion) {
          gsap.set("[data-reveal]", { clearProps: "all" });
          return;
        }
        const tl = gsap.timeline({ defaults: { ease: "power4.out" } });
        tl.to("[data-reveal='up']", { yPercent: 0, y: 0, duration: 1, stagger: 0.09 })
          .to("[data-reveal='fade']", { opacity: 1, duration: 0.6, stagger: 0.06 }, "-=0.6")
          .from(".hero-dish", { scale: 0.6, rotate: -40, opacity: 0, duration: 1.2, ease: "back.out(1.4)" }, 0.15)
          .from(".hero-garnish", { scale: 0, opacity: 0, duration: 0.6, stagger: 0.05, ease: "back.out(2)" }, 0.5);

        if (!animate) return;
        // Slow idle float for garnish, plus a gentle spin on the dish.
        gsap.utils.toArray<HTMLElement>(".hero-garnish").forEach((g, i) => {
          gsap.to(g, { y: i % 2 ? 10 : -10, duration: 2.6 + i * 0.3, ease: "sine.inOut", yoyo: true, repeat: -1 });
        });
        if (data.animation.effect === "orbit") gsap.to(".hero-dish-spin", { rotate: 360, duration: 90, ease: "none", repeat: -1 });

        if (!fine) return;
        const layers = gsap.utils.toArray<HTMLElement>("[data-depth]");
        const setters = layers.map((el) => ({
          x: gsap.quickTo(el, "x", { duration: 0.8, ease: "power3" }),
          y: gsap.quickTo(el, "y", { duration: 0.8, ease: "power3" }),
          d: Number(el.dataset.depth),
        }));
        const onMove = (e: PointerEvent) => {
          const nx = e.clientX / window.innerWidth - 0.5;
          const ny = e.clientY / window.innerHeight - 0.5;
          for (const s of setters) {
            s.x(nx * strength * s.d);
            s.y(ny * strength * s.d);
          }
        };
        window.addEventListener("pointermove", onMove);
        return () => window.removeEventListener("pointermove", onMove);
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  const { contextSafe } = useGSAP({ scope: root });
  const switchTo = contextSafe((i: number) => {
    if (i === active) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return setActive(i);
    gsap.to(".hero-dish", {
      scale: 0.7,
      rotate: 60,
      opacity: 0,
      duration: 0.25,
      ease: "power2.in",
      onComplete: () => {
        setActive(i);
        gsap.fromTo(".hero-dish", { scale: 0.7, rotate: -60, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: 0.6, ease: "back.out(1.6)" });
      },
    });
  });

  return (
    <section ref={root} className="relative isolate overflow-hidden bg-chilli text-cream" aria-labelledby="hero-title">
      {/* Turmeric sun behind the dish */}
      <div aria-hidden className="absolute -right-[20vw] top-[8%] -z-10 aspect-square w-[85vw] rounded-full bg-chilli-deep md:-right-[8vw] md:top-[-10%] md:w-[58vw]" />

      <div className="mx-auto grid max-w-[1440px] gap-6 px-4 pb-12 pt-10 md:grid-cols-12 md:px-8 md:pb-20 md:pt-14 lg:min-h-[calc(100svh-4.5rem)] lg:items-center">
        <div className="relative z-10 md:col-span-7">
          <h1 id="hero-title" className="text-[length:var(--text-mega)] leading-[0.86] [font-variation-settings:'wdth'_75]">
            {data.headline.map((line, i) => (
              <span key={i} className="block overflow-hidden pb-[0.06em]">
                <span data-reveal="up" className={`block ${i === data.headline.length - 1 ? "text-turmeric" : ""}`}>
                  {line}
                </span>
              </span>
            ))}
          </h1>
          <p data-reveal="fade" className="prose-serif mt-6 max-w-[34ch] text-[1.2rem] text-cream/90 md:text-[1.35rem]">
            {data.body}
          </p>
          {/* CTAs are never hidden by the entrance animation. */}
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={data.primary_cta.href} className="btn btn-turmeric text-lg">
              {data.primary_cta.label}
            </Link>
            <Link href={data.secondary_cta.href} className="btn btn-ghost text-lg text-cream">
              {data.secondary_cta.label}
            </Link>
          </div>
        </div>

        <div className="relative md:col-span-5">
          <div className="relative mx-auto aspect-square w-[78vw] max-w-[560px] md:w-full">
            {GARNISH.map((g, i) => (
              <div key={i} data-depth={g.depth} className="absolute" style={{ left: g.x, top: g.y }} aria-hidden>
                <div className="hero-garnish" style={{ transform: `rotate(${g.r}deg)` }}>
                  <Garnish el={g.el} />
                </div>
              </div>
            ))}
            {dish && (
              <div data-depth="0.35" className="absolute inset-[8%]">
                <div className="hero-dish h-full w-full">
                  <div className="hero-dish-spin h-full w-full">
                    <DishImage
                      imageUrl={data.image_url || dish.image_url}
                      art={dish.art}
                      alt={dish.image_alt || dish.name}
                      className="h-full w-full drop-shadow-[0_24px_30px_rgba(33,27,23,0.35)]"
                      sizes="(max-width: 768px) 78vw, 560px"
                      priority
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {dish && (
            <div className="relative z-10 mt-2 flex flex-wrap items-end justify-between gap-4">
              <div aria-live="polite">
                <p className="font-display text-2xl font-bold">{dish.name}</p>
                <p className="text-cream/85">{formatPaise(dish.price_paise)}</p>
              </div>
              <AddToCart product={dish} className="btn btn-cream btn-sm" />
            </div>
          )}
          {dishes.length > 1 && (
            <div className="relative z-10 mt-4 flex gap-2" role="group" aria-label="Choose a dish to preview">
              {dishes.map((d, i) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => switchTo(i)}
                  aria-pressed={i === active}
                  aria-label={`Show ${d.name}`}
                  className={`grid h-14 w-14 place-items-center rounded-full border-2 transition-transform hover:-translate-y-0.5 ${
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
    </section>
  );
}

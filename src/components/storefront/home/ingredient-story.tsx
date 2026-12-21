"use client";

import { useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import type { BlockData } from "@/lib/content-schemas";
import type { ProductWithModifiers } from "@/types/domain";
import { AddToCart } from "@/components/food/add-to-cart";
import { formatPaise } from "@/lib/money";

gsap.registerPlugin(ScrollTrigger, useGSAP);

type LayerKey = "dosa" | "masala" | "mustard" | "curry" | "chutney" | "sambar";

// Layers bottom to top. Each is drawn in a flattened 3/4 view so the stack reads as depth.
const LAYERS: { key: LayerKey | "leaf"; svg: React.ReactNode }[] = [
  {
    key: "leaf",
    svg: (
      <>
        <path d="M10 70 C 60 20, 240 16, 292 58 C 250 104, 60 112, 10 70 Z" fill="#2F6B3E" />
        <path d="M14 70 C 100 54, 200 50, 288 58" stroke="#1F4E2C" strokeWidth="3" fill="none" />
      </>
    ),
  },
  {
    key: "dosa",
    svg: (
      <>
        <ellipse cx="150" cy="62" rx="122" ry="34" fill="#C9822B" />
        <ellipse cx="150" cy="58" rx="122" ry="32" fill="#E3A23F" />
        {[[80, 56], [120, 48], [170, 64], [210, 52], [240, 62], [100, 70], [190, 74], [60, 62]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2.4" fill="#A9661A" />
        ))}
      </>
    ),
  },
  {
    key: "masala",
    svg: (
      <>
        <ellipse cx="150" cy="64" rx="74" ry="22" fill="#D99B1E" />
        {[[110, 56], [134, 50], [160, 54], [186, 58], [124, 66], [150, 64], [176, 68]].map(([x, y], i) => (
          <ellipse key={i} cx={x} cy={y} rx="13" ry="8" fill="#F2C14E" />
        ))}
        <ellipse cx="146" cy="60" rx="5" ry="2" fill="#E87A36" />
      </>
    ),
  },
  {
    key: "mustard",
    svg: (
      <>
        {Array.from({ length: 34 }, (_, i) => {
          const a = (i * 137.5 * Math.PI) / 180;
          const d = Math.sqrt(i / 34);
          return <circle key={i} cx={150 + Math.cos(a) * d * 80} cy={60 + Math.sin(a) * d * 22} r="2.6" fill="#2A1A10" />;
        })}
      </>
    ),
  },
  {
    key: "curry",
    svg: (
      <>
        {[[100, 56, -20], [130, 66, 15], [162, 52, -35], [192, 64, 25], [214, 54, -10], [84, 66, 30]].map(([x, y, r], i) => (
          <ellipse key={i} cx={x} cy={y} rx="15" ry="6" fill="#3E8A3A" transform={`rotate(${r} ${x} ${y})`} />
        ))}
      </>
    ),
  },
  {
    key: "chutney",
    svg: (
      <>
        <ellipse cx="96" cy="64" rx="46" ry="18" fill="#B8B0A1" />
        <ellipse cx="96" cy="60" rx="40" ry="14" fill="#F6F1E1" />
        <circle cx="86" cy="58" r="2" fill="#2A1A10" />
        <circle cx="104" cy="62" r="2" fill="#2A1A10" />
        <ellipse cx="96" cy="56" rx="6" ry="2.4" fill="#3E8A3A" />
      </>
    ),
  },
  {
    key: "sambar",
    svg: (
      <>
        <ellipse cx="204" cy="64" rx="50" ry="20" fill="#B8B0A1" />
        <ellipse cx="204" cy="60" rx="44" ry="16" fill="#D8772D" />
        <ellipse cx="192" cy="58" rx="8" ry="3" fill="#F2B632" />
        <rect x="208" y="56" width="18" height="4" rx="2" fill="#3E8A3A" />
        <circle cx="222" cy="64" r="3" fill="#8C2E16" />
      </>
    ),
  },
];

const N = LAYERS.length;
// Stage coordinates (px within a 520px-tall stage).
const assembledY = (i: number) => -i * 7;
const explodedY = (i: number) => (N / 2 - i - 0.5) * 72;

export function IngredientStory({ data, product }: { data: BlockData<"home.ingredients">; product: ProductWithModifiers | null }) {
  const root = useRef<HTMLElement>(null);
  const [apart, setApart] = useState(false); // used only by the tap-to-explore fallback
  const [scrubbing, setScrubbing] = useState(false);

  useGSAP(
    () => {
      if (!data.animation.enabled) return;
      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
        setScrubbing(true);
        const layers = gsap.utils.toArray<HTMLElement>(".ing-layer");
        const labels = gsap.utils.toArray<HTMLElement>(".ing-label");
        gsap.set(layers, { y: (i) => assembledY(i) });
        gsap.set(labels, { autoAlpha: 0, x: -20 });
        gsap.set(".ing-done", { autoAlpha: 0, y: 16 });

        const spread = { low: 0.7, medium: 1, high: 1.25 }[data.animation.intensity];
        const tl = gsap.timeline({
          defaults: { ease: "power2.inOut" },
          scrollTrigger: { trigger: ".ing-pin", start: "top top", end: "+=1600", scrub: 0.6, pin: true, anticipatePin: 1 },
        });
        tl.to(layers, { y: (i) => explodedY(i) * spread, rotate: (i) => (i % 2 ? 2 : -2), duration: 1, stagger: 0.04 })
          .to(labels, { autoAlpha: 1, x: 0, duration: 0.4, stagger: 0.08 }, "-=0.6")
          .to({}, { duration: 0.6 })
          .to(labels, { autoAlpha: 0, x: -20, duration: 0.3, stagger: 0.03 })
          .to(layers, { y: (i) => assembledY(i), rotate: 0, duration: 1, stagger: { each: 0.04, from: "end" } }, "<0.1")
          .to(".ing-done", { autoAlpha: 1, y: 0, duration: 0.4 });
        return () => setScrubbing(false);
      });
      return () => mm.revert();
    },
    { scope: root },
  );

  const labelFor = (key: string) => (key === "leaf" ? "Served on banana leaf" : (data.labels[key as LayerKey] ?? ""));

  return (
    <section ref={root} aria-labelledby="ing-title" className="bg-leaf text-cream">
      <div className="ing-pin mx-auto grid min-h-[100svh] max-w-[1440px] items-center gap-8 px-4 py-16 md:grid-cols-12 md:px-8">
        <div className="md:col-span-4">
          <h2 id="ing-title" className="text-[length:var(--text-giant)] [font-variation-settings:'wdth'_75]">
            {data.title}
          </h2>
          <p className="prose-serif mt-4 max-w-[36ch] text-cream/85">{data.body}</p>
          {!scrubbing && (
            <button type="button" className="btn btn-turmeric mt-6" aria-pressed={apart} onClick={() => setApart((v) => !v)}>
              {apart ? "Put it back together" : "Take it apart"}
            </button>
          )}
          {/* Text equivalent of the animation, for screen readers and as the mobile legend. */}
          <ol className={`mt-6 space-y-1.5 text-cream/90 ${scrubbing ? "sr-only" : ""}`}>
            {[...LAYERS].reverse().map((l) => (
              <li key={l.key} className="flex gap-2">
                <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-turmeric" aria-hidden />
                {labelFor(l.key)}
              </li>
            ))}
          </ol>
        </div>

        <div className="relative md:col-span-8">
          <div className="relative mx-auto h-[420px] w-full max-w-[640px] md:h-[560px]" aria-hidden>
            {LAYERS.map((l, i) => (
              <div
                key={l.key}
                className={`ing-layer absolute inset-x-0 top-1/2 -mt-[60px] flex items-center ${
                  scrubbing ? "" : "transition-transform duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
                }`}
                style={scrubbing ? undefined : { transform: `translateY(${apart ? explodedY(i) * 0.78 : assembledY(i)}px)` }}
              >
                <svg viewBox="0 0 300 120" className="h-[120px] w-[66%] shrink-0 drop-shadow-[0_10px_8px_rgba(0,0,0,0.25)]">
                  {l.svg}
                </svg>
                <span className="ing-label ml-3 hidden max-w-[16rem] font-display text-lg font-bold leading-tight text-cream md:block">
                  <span className="mr-2 inline-block h-0.5 w-8 translate-y-[-0.3em] bg-turmeric" />
                  {labelFor(l.key)}
                </span>
              </div>
            ))}
          </div>
          {product && (
            <div className="ing-done mt-2 flex flex-wrap items-center justify-center gap-4">
              <p className="font-display text-2xl font-bold">
                That&apos;s one {product.name.toLowerCase()} · {formatPaise(product.price_paise)}
              </p>
              <AddToCart product={product} className="btn btn-turmeric" label="Add to order" />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

"use client";

import { useRef, useState } from "react";
import type { BlockData } from "@/lib/content-schemas";
import type { ProductWithModifiers } from "@/types/domain";
import { AddToCart } from "@/components/food/add-to-cart";
import { formatPaise } from "@/lib/money";
import { gsap, SplitText, useGSAP, DESKTOP, MOTION_OK, headerOffset, whenNear, remeasure } from "@/components/motion/gsap";

type LayerKey = "dosa" | "masala" | "mustard" | "curry" | "chutney" | "sambar";

// Rounded so server and browser render identical SVG numbers.
const r2 = (n: number) => Math.round(n * 100) / 100;

// Mustard seeds on a sunflower spiral, so they read as scattered but stay evenly spread.
const SEEDS = Array.from({ length: 34 }, (_, i) => {
  const a = (i * 137.5 * Math.PI) / 180;
  const d = Math.sqrt(i / 34);
  return [r2(150 + Math.cos(a) * d * 80), r2(60 + Math.sin(a) * d * 22)] as const;
});
const LEAVES = [[100, 56, -20], [130, 66, 15], [162, 52, -35], [192, 64, 25], [214, 54, -10], [84, 66, 30]] as const;
const HOLES = [[80, 56], [120, 48], [170, 64], [210, 52], [240, 62], [100, 70], [190, 74], [60, 62]] as const;

/**
 * The plated dish, bottom to top, drawn in a flattened 3/4 view so the stack reads as depth.
 * These keys carry the CMS labels. The dosa is drawn in two halves so the top half can fold.
 */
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
        <path d="M28 60 A 122 34 0 0 0 272 60 Z" fill="#C9822B" />
        <path d="M28 58 A 122 32 0 0 0 272 58 Z" fill="#E3A23F" />
        {HOLES.filter(([, y]) => y > 58).map(([x, y], i) => (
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
        {SEEDS.map(([x, y], i) => (
          <circle key={i} className="ing-seed" cx={x} cy={y} r="2.6" fill="#2A1A10" />
        ))}
      </>
    ),
  },
  {
    key: "curry",
    svg: (
      <>
        {LEAVES.map(([x, y, r], i) => (
          <ellipse key={i} className="ing-leafbit" cx={x} cy={y} rx="15" ry="6" fill="#3E8A3A" transform={`rotate(${r} ${x} ${y})`} />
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
const DOSA = 1; // index of the dosa in LAYERS; the flap and batter travel with it
// Stage coordinates (px within the stage).
const assembledY = (i: number) => -i * 7;
const explodedY = (i: number, gap = 72) => (N / 2 - i - 0.5) * gap;
const PINNED_GAP = 82; // the pinned stage draws the layers larger, so they need more air

/** The kitchen verbs written large behind the stage, one per chapter of the sequence. */
const STEPS = ["Spread", "Fill", "Fold", "Serve", "Inside"] as const;

const STATIC_LAYER = "[transform:translateY(var(--y))] transition-transform duration-700 ease-[cubic-bezier(0.34,1.56,0.64,1)]";
const layerBox = "absolute inset-x-0 top-1/2 -mt-[60px] flex items-center justify-center lg:-mt-[75px] lg:justify-start";
const svgBox = "h-[120px] w-[66%] shrink-0 overflow-visible lg:h-[150px] lg:w-[74%]";

export function IngredientStory({ data, product }: { data: BlockData<"home.ingredients">; product: ProductWithModifiers | null }) {
  const root = useRef<HTMLElement>(null);
  const [apart, setApart] = useState(false); // tap-to-explore fallback (reduced motion)
  const [mode, setMode] = useState<"static" | "pinned" | "scrub">("static");

  useGSAP(
    () => {
      if (!data.animation.enabled) return;
      const mm = gsap.matchMedia();
      const spread = { low: 0.7, medium: 1, high: 1.25 }[data.animation.intensity];

      /** Builds the cooking sequence. `full` adds the take-apart chapter (pinned desktop only). */
      const build = (tl: gsap.core.Timeline, full: boolean) => {
        const q = gsap.utils.selector(root);
        const layer = (k: string) => q(`[data-layer="${k}"]`);
        const words = STEPS.map((_, i) => SplitText.create(q(`.ing-word-${i}`), { type: "chars" }).chars);
        const wordIn = (i: number, at: number | string) =>
          tl.fromTo(words[i], { yPercent: 120, rotate: 8, autoAlpha: 0 }, { yPercent: 0, rotate: 0, autoAlpha: 1, duration: 0.5, stagger: 0.03, ease: "expo.out" }, at);
        const wordOut = (i: number, at: number | string) =>
          tl.to(words[i], { yPercent: -120, rotate: -8, autoAlpha: 0, duration: 0.4, stagger: 0.02, ease: "power2.in" }, at);

        // Starting point: an empty, hot tava.
        gsap.set(q(".ing-layer"), { y: (_: number, el: HTMLElement) => assembledY(Number(el.dataset.i)) });
        gsap.set(words.flat(), { yPercent: 120, autoAlpha: 0 });
        gsap.set(layer("leaf"), { xPercent: -70, autoAlpha: 0 });
        gsap.set([layer("dosa"), layer("flap")], { autoAlpha: 0 });
        gsap.set(q(".ing-batter-disc"), { scale: 0.08, transformOrigin: "50% 50%" });
        gsap.set(q(".ing-swirl"), { drawSVG: "0%" });
        gsap.set(layer("masala"), { y: -320, autoAlpha: 0 });
        gsap.set(q(".ing-seed"), { y: () => gsap.utils.random(-260, -160), autoAlpha: 0 });
        gsap.set(q(".ing-leafbit"), { y: () => gsap.utils.random(-260, -180), x: () => gsap.utils.random(-30, 30), autoAlpha: 0 });
        gsap.set(layer("chutney"), { x: -280, autoAlpha: 0 });
        gsap.set(layer("sambar"), { x: 280, autoAlpha: 0 });
        gsap.set(q(".ing-label"), { autoAlpha: 0, x: -20 });
        gsap.set(q(".ing-done"), { autoAlpha: 0, y: 16 });
        gsap.set(q(".ing-puff"), { autoAlpha: 0, scale: 0.4, y: 0 });
        gsap.set(q(".ing-tava"), { autoAlpha: 1, xPercent: 0 });

        const puffs = (at: number | string) =>
          tl.fromTo(q(".ing-puff"), { autoAlpha: 0, scale: 0.4, y: 0 }, { keyframes: { autoAlpha: [0, 0.7, 0], scale: [0.4, 1, 1.5], y: [0, -50, -110] }, duration: 0.9, stagger: 0.08, ease: "none" }, at);

        // 1. Spread: batter is ladled and swirled out, sizzles, then turns golden.
        wordIn(0, 0);
        tl.to(root.current, { backgroundColor: "#211b17", duration: 0.6, ease: "none" }, 0)
          .to(q(".ing-swirl"), { drawSVG: "100%", duration: 0.9, ease: "power1.inOut" }, 0.1)
          .to(q(".ing-batter-disc"), { scale: 1, duration: 0.9, ease: "power2.out" }, 0.15);
        puffs(0.6);
        tl.to(q(".ing-batter"), { autoAlpha: 0, duration: 0.5 }, 1.15)
          .to([layer("dosa"), layer("flap")], { autoAlpha: 1, duration: 0.5 }, 1.15);

        // 2. Fill: the masala drops in, mustard seeds rain down, curry leaves flutter onto it.
        wordOut(0, 1.6);
        wordIn(1, 1.8);
        tl.to(layer("masala"), { y: assembledY(2), autoAlpha: 1, duration: 0.7, ease: "bounce.out" }, 1.8)
          .to(q(".ing-seed"), { y: 0, autoAlpha: 1, duration: 0.5, ease: "power2.in", stagger: { each: 0.012, from: "random" } }, 2.3)
          .to(q(".ing-leafbit"), { y: 0, x: 0, autoAlpha: 1, rotation: "+=40", duration: 0.7, ease: "sine.out", stagger: 0.06 }, 2.5);

        // 3. Fold: the top half flips over the filling. At the edge-on moment it swaps to the
        //    browned underside and moves in front of the filling.
        wordOut(1, 3.2);
        wordIn(2, 3.4);
        tl.to(q(".ing-flap-g"), { scaleY: 0, svgOrigin: "150 58", duration: 0.3, ease: "power2.in" }, 3.5)
          .set(layer("flap"), { zIndex: 20 }, 3.8)
          .set(q(".ing-flap-top"), { autoAlpha: 0 }, 3.8)
          .set(q(".ing-flap-under"), { autoAlpha: 1 }, 3.8)
          .to(q(".ing-flap-g"), { scaleY: -1, svgOrigin: "150 58", duration: 0.35, ease: "power2.out" }, 3.8);
        puffs(3.7);

        // 4. Serve: off the tava, onto a banana leaf, with chutney and sambar alongside.
        wordOut(2, 4.4);
        wordIn(3, 4.6);
        tl.to(root.current, { backgroundColor: "#244837", duration: 0.6, ease: "none" }, 4.5)
          .to(q(".ing-tava"), { xPercent: 70, autoAlpha: 0, duration: 0.6, ease: "power2.in" }, 4.5)
          .to(layer("leaf"), { xPercent: 0, autoAlpha: 1, duration: 0.7, ease: "power3.out" }, 4.7)
          .to([layer("chutney"), layer("sambar")], { x: 0, autoAlpha: 1, duration: 0.6, ease: "back.out(1.4)", stagger: 0.1 }, 5)
          .to(q(".ing-done"), { autoAlpha: 1, y: 0, duration: 0.4 }, 5.3)
          .to({}, { duration: 0.5 });

        if (!full) return;

        // 5. Inside: unfold and take the plate apart, layer by layer, each one named.
        wordOut(3, 6.1);
        wordIn(4, 6.3);
        tl.to(q(".ing-done"), { autoAlpha: 0, y: 16, duration: 0.3 }, 6.1)
          .to(q(".ing-flap-g"), { scaleY: 0, svgOrigin: "150 58", duration: 0.25, ease: "power2.in" }, 6.2)
          .set(layer("flap"), { zIndex: 3 }, 6.45)
          .set(q(".ing-flap-top"), { autoAlpha: 1 }, 6.45)
          .set(q(".ing-flap-under"), { autoAlpha: 0 }, 6.45)
          .to(q(".ing-flap-g"), { scaleY: 1, svgOrigin: "150 58", duration: 0.25, ease: "power2.out" }, 6.45)
          .to(q(".ing-layer"), { y: (_: number, el: HTMLElement) => explodedY(Number(el.dataset.i), PINNED_GAP) * spread, rotate: (i: number) => (i % 2 ? 2 : -2), duration: 1, stagger: 0.04, ease: "power2.inOut" }, 6.7)
          .to(q(".ing-label"), { autoAlpha: 1, x: 0, duration: 0.4, stagger: 0.08 }, 7.2)
          .to({}, { duration: 0.6 });

        // 6. Back together, ready to order.
        wordOut(4, 8.6);
        wordIn(3, 8.8);
        tl.to(q(".ing-label"), { autoAlpha: 0, x: -20, duration: 0.3, stagger: 0.03 }, 8.6)
          .to(q(".ing-layer"), { y: (_: number, el: HTMLElement) => assembledY(Number(el.dataset.i)), rotate: 0, duration: 1, stagger: { each: 0.04, from: "end" }, ease: "power2.inOut" }, 8.7)
          .to(q(".ing-done"), { autoAlpha: 1, y: 0, duration: 0.4 }, 9.5);
      };

      // Both versions are built as the section nears the viewport, not at load (see whenNear).
      mm.add(DESKTOP, (ctx) => whenNear(ctx, root.current!, () => {
        setMode("pinned");
        const tl = gsap.timeline({
          defaults: { ease: "power2.inOut" },
          scrollTrigger: { trigger: ".ing-pin", start: `top ${headerOffset()}`, end: "+=2600", scrub: 0.6, pin: true, anticipatePin: 1 },
        });
        build(tl, true);
        remeasure();
        return () => setMode("static");
      }, root.current!));

      // Phones and tablets: the same cooking sequence, scrubbed as the stage passes, no pinning.
      mm.add(`(max-width: 1023px) and ${MOTION_OK}`, (ctx) => whenNear(ctx, root.current!, () => {
        setMode("scrub");
        const tl = gsap.timeline({
          defaults: { ease: "power2.inOut" },
          scrollTrigger: { trigger: ".ing-stage", start: "top 85%", end: "bottom 20%", scrub: 0.5 },
        });
        build(tl, false);
        return () => setMode("static");
      }, root.current!));
      return () => mm.revert();
    },
    { scope: root },
  );

  const labelFor = (key: string) => (key === "leaf" ? "Served on banana leaf" : (data.labels[key as LayerKey] ?? ""));
  const animated = mode !== "static";

  return (
    <section ref={root} aria-labelledby="ing-title" className="overflow-x-clip bg-leaf text-cream">
      <div className="ing-pin mx-auto grid lg:min-h-[calc(100svh-4.5rem)] max-w-[1440px] items-center gap-8 px-4 py-16 lg:grid-cols-12 lg:px-8">
        <div className="relative z-10 lg:col-span-4">
          <h2 id="ing-title" data-split="chars" className="text-[length:var(--text-giant)] [font-variation-settings:'wdth'_75]">
            {data.title}
          </h2>
          <p className="prose-serif mt-4 max-w-[36ch] text-cream/85">{data.body}</p>
          {/* Layout here is decided by CSS media queries, not by JS state, so nothing shifts once the
              scroll triggers have measured the page. Reduced motion gets the tap-to-explore button. */}
          <button
            type="button"
            className={`btn btn-turmeric mt-6 ${data.animation.enabled ? "motion-safe:hidden" : ""}`}
            aria-pressed={apart}
            onClick={() => setApart((v) => !v)}
          >
            {apart ? "Put it back together" : "Take it apart"}
          </button>
          {/* Text equivalent of the animation, for screen readers and as the legend when not pinned. */}
          <ol className={`mt-6 space-y-1.5 text-cream/90 ${data.animation.enabled ? "motion-safe:lg:sr-only" : ""}`}>
            {[...LAYERS].reverse().map((l) => (
              <li key={l.key} className="flex gap-2">
                <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-turmeric" aria-hidden />
                {labelFor(l.key)}
              </li>
            ))}
          </ol>
        </div>

        <div className="relative lg:col-span-8">
          {/* Chapter verbs, oversized behind the stage */}
          <div aria-hidden className={`pointer-events-none absolute inset-x-0 top-[2%] select-none text-center ${animated ? "" : "hidden"}`}>
            {STEPS.map((w, i) => (
              <span
                key={w}
                className={`ing-word-${i} absolute inset-x-0 overflow-hidden font-display text-[clamp(4.5rem,14vw,13rem)] font-extrabold leading-[0.9] text-turmeric/20 [font-variation-settings:'wdth'_70]`}
              >
                {w}
              </span>
            ))}
          </div>

          <div className="ing-stage relative mx-auto h-[420px] w-full max-w-[640px] md:h-[560px]" aria-hidden>
            {/* Hot tava (griddle), only during cooking */}
            <div className={`ing-tava ${layerBox} ${animated ? "" : "hidden"}`} style={{ zIndex: 0 }}>
              <svg viewBox="0 0 300 120" className={svgBox}>
                <ellipse cx="150" cy="68" rx="142" ry="42" fill="#0E0B09" />
                <ellipse cx="150" cy="62" rx="136" ry="38" fill="#2B2420" />
                <ellipse cx="150" cy="62" rx="118" ry="31" fill="none" stroke="#3A322C" strokeWidth="2" />
                <path d="M284 62 L 300 60" stroke="#0E0B09" strokeWidth="8" strokeLinecap="round" />
              </svg>
            </div>

            {LAYERS.map((l, i) => (
              <div
                key={l.key}
                data-layer={l.key}
                data-i={i}
                className={`ing-layer ${layerBox} ${animated ? "" : STATIC_LAYER}`}
                style={{ zIndex: i === 0 ? 1 : i + 3, "--y": `${apart ? explodedY(i) * 0.78 : assembledY(i)}px` } as React.CSSProperties}
              >
                <svg viewBox="0 0 300 120" className={`${svgBox} drop-shadow-[0_10px_8px_rgba(0,0,0,0.25)]`}>
                  {l.svg}
                </svg>
                <span className="ing-label ml-3 hidden max-w-[19rem] font-display text-base font-bold leading-[1.15] text-cream lg:block">
                  <span className="mr-2 inline-block h-0.5 w-8 translate-y-[-0.3em] bg-turmeric" />
                  {labelFor(l.key)}
                </span>
              </div>
            ))}

            {/* Top half of the dosa: its own layer so it can fold over the filling. */}
            <div
              data-layer="flap"
              data-i={DOSA}
              className={`ing-layer ${layerBox} ${animated ? "" : STATIC_LAYER}`}
              style={{ zIndex: 3, "--y": `${apart ? explodedY(DOSA) * 0.78 : assembledY(DOSA)}px` } as React.CSSProperties}
            >
              <svg viewBox="0 0 300 120" className={svgBox}>
                <g className="ing-flap-g">
                  <g className="ing-flap-top">
                    <path d="M28 58 A 122 32 0 0 1 272 58 Z" fill="#E3A23F" />
                    {HOLES.filter(([, y]) => y <= 58).map(([x, y], i) => (
                      <circle key={i} cx={x} cy={y} r="2.4" fill="#A9661A" />
                    ))}
                  </g>
                  <g className="ing-flap-under" opacity="0">
                    <path d="M28 58 A 122 32 0 0 1 272 58 Z" fill="#C2782A" />
                    <path d="M60 50 C 110 40, 190 40, 240 50" stroke="#9C5A1C" strokeWidth="3" fill="none" strokeLinecap="round" />
                    <path d="M90 44 C 130 36, 170 36, 210 44" stroke="#9C5A1C" strokeWidth="2" fill="none" strokeLinecap="round" />
                  </g>
                </g>
              </svg>
            </div>

            {/* Raw batter and the ladle's swirl, before it cooks */}
            <div data-layer="batter" data-i={DOSA} className={`ing-layer ing-batter ${layerBox} ${animated ? "" : "hidden"}`} style={{ zIndex: 4 }}>
              <svg viewBox="0 0 300 120" className={svgBox}>
                <ellipse className="ing-batter-disc" cx="150" cy="58" rx="122" ry="32" fill="#F3E6C4" />
                <path
                  className="ing-swirl"
                  d="M150 58 C 160 56, 170 62, 160 66 C 140 72, 120 60, 136 50 C 160 38, 200 48, 196 64 C 192 80, 130 84, 104 72 C 70 56, 100 34, 150 32 C 220 30, 262 50, 250 68 C 236 88, 120 96, 60 78 C 30 68, 36 44, 70 36"
                  stroke="#E8D3A2"
                  strokeWidth="3"
                  fill="none"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            {/* Steam off the tava */}
            <div className={`pointer-events-none absolute inset-x-0 top-1/2 -mt-[90px] flex justify-center gap-10 ${animated ? "" : "hidden"}`} style={{ zIndex: 30 }}>
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className="ing-puff block h-10 w-10 rounded-full bg-cream/60 blur-lg" />
              ))}
            </div>
          </div>

          {product && (
            <div className="ing-done relative z-10 mt-2 flex flex-wrap items-center justify-center gap-4">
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

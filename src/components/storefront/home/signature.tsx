"use client";

import { useRef } from "react";
import { DishImage, DietMark, SpiceMeter } from "@/components/food/dish-image";
import { AddToCart, OpenDish } from "@/components/food/add-to-cart";
import { formatPaise } from "@/lib/money";
import type { ProductWithModifiers } from "@/types/domain";
import { gsap, useGSAP, DESKTOP, headerOffset, whenNear, remeasure } from "@/components/motion/gsap";

/** Each dish gets its own colour field as it reaches the centre of the reel. */
const TONES = [
  { bg: "#f2b632", fg: "#211b17" }, // turmeric
  { bg: "#c93425", fg: "#f8efdc" }, // chilli
  { bg: "#244837", fg: "#f8efdc" }, // leaf
  { bg: "#efdfbf", fg: "#211b17" }, // cream-deep
  { bg: "#211b17", fg: "#f8efdc" }, // charcoal
];

function Price({ p }: { p: ProductWithModifiers }) {
  return (
    <span className="font-display text-3xl font-bold">
      {formatPaise(p.price_paise)}
      {p.compare_at_paise && <s className="ml-2 font-sans text-base font-semibold opacity-60">{formatPaise(p.compare_at_paise)}</s>}
    </span>
  );
}

/**
 * A horizontal reel of the featured dishes. On large screens with motion allowed the section pins
 * and vertical scroll drives the reel sideways; each dish turns as it crosses the centre, its name
 * slides behind it, its ingredients fly out of the plate, and the whole field changes colour.
 * Everywhere else it is a native swipe carousel with scroll snapping.
 */
export function SignatureDishes({ title, body, products }: { title: string; body: string; products: ProductWithModifiers[] }) {
  const root = useRef<HTMLElement>(null);
  const list = products.slice(0, 6);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      // Built as the section nears the viewport, not at load (see whenNear).
      mm.add(DESKTOP, (ctx) => whenNear(ctx, root.current!, () => {
        const track = root.current!.querySelector<HTMLElement>(".sig-track")!;
        const panels = gsap.utils.toArray<HTMLElement>(".sig-panel");
        gsap.set(track, { overflow: "visible", scrollSnapType: "none" });

        // Measured from the last panel, not scrollWidth: the oversized names overhang the track.
        const last = panels[panels.length - 1];
        const top = headerOffset();
        const distance = () => last.offsetLeft + last.offsetWidth - window.innerWidth;
        const reel = gsap.to(track, {
          x: () => -distance(),
          ease: "none", // required for containerAnimation to map scroll 1:1
          scrollTrigger: {
            trigger: ".sig-pin",
            start: `top ${top}`,
            end: () => `+=${distance()}`,
            pin: true,
            scrub: 0.8,
            invalidateOnRefresh: true,
            anticipatePin: 1,
            onUpdate: (self) => gsap.set(".sig-progress", { scaleX: self.progress }), // progress cue
          },
        });

        // Read every position first, then create the tweens: interleaving reads with GSAP's
        // writes forces a layout per element, which is slow with this many SVG dishes on the page.
        const centre = (el: Element) => {
          const r = el.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        };
        const geometry = panels.map((panel) => {
          const dish = centre(panel.querySelector(".sig-dish")!);
          return [...panel.querySelectorAll(".sig-chip")].map((chip) => {
            const c = centre(chip);
            return { x: dish.x - c.x, y: dish.y - c.y };
          });
        });

        // One scrubbed timeline per panel spans its whole crossing, from entering on the right
        // (progress 0) through dead centre (0.5) to leaving on the left (1).
        let activeTone = -1;
        panels.forEach((panel, i) => {
          const dish = panel.querySelector(".sig-dish");
          const chips = panel.querySelectorAll(".sig-chip");
          const text = panel.querySelector(".sig-text");
          const tl = gsap.timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: panel,
              containerAnimation: reel,
              start: "left right",
              end: "right left",
              scrub: 0.6,
              // The colour field follows whichever dish holds the middle of the screen.
              onUpdate: (self) => {
                if (self.progress < 0.25 || self.progress > 0.69 || activeTone === i) return;
                activeTone = i;
                const tone = TONES[i % TONES.length];
                gsap.to(root.current, { backgroundColor: tone.bg, color: tone.fg, duration: 0.7, ease: "power2.out", overwrite: "auto" });
              },
            },
          });
          tl.fromTo(dish, { rotate: -70 }, { rotate: 70, duration: 1 }, 0)
            .fromTo(dish, { scale: 0.82 }, { scale: 1.06, duration: 0.5, ease: "sine.out" }, 0)
            .to(dish, { scale: 0.82, duration: 0.5, ease: "sine.in" }, 0.5)
            .fromTo(panel.querySelector(".sig-ghost"), { xPercent: 30 }, { xPercent: -40, duration: 1 }, 0)
            .from(text?.children ?? [], { x: 80, autoAlpha: 0, stagger: 0.03, duration: 0.2, ease: "power3.out" }, 0.1)
            // Ingredients fly out of the plate into their places as the dish settles at centre.
            .from(chips, { x: (j: number) => geometry[i][j].x, y: (j: number) => geometry[i][j].y, scale: 0.2, rotate: (j: number) => (j % 2 ? 70 : -70), autoAlpha: 0, stagger: 0.02, duration: 0.2, ease: "back.out(1.6)" }, 0.18)
            // The outgoing dish's details step back so only one dish speaks at a time.
            .to(text, { autoAlpha: 0.12, x: -60, duration: 0.25, ease: "power1.in" }, 0.6);
        });

        remeasure();
        return () => gsap.set(root.current, { clearProps: "backgroundColor,color" });
      }, root.current!));
      return () => mm.revert();
    },
    { scope: root, dependencies: [list.length] },
  );

  if (!list.length) return null;

  return (
    <section ref={root} id="signature" aria-labelledby="sig-title" className="on-turmeric scroll-mt-20 overflow-hidden bg-turmeric text-charcoal">
      <div className="sig-pin flex min-h-[100svh] flex-col py-14 lg:h-[calc(100svh-4.5rem)] lg:min-h-0 lg:py-8">
        <div className="mx-auto grid w-full max-w-[1440px] gap-4 px-4 md:grid-cols-12 md:px-8">
          <h2 id="sig-title" data-split="chars" className="text-[length:var(--text-giant)] md:col-span-8 [font-variation-settings:'wdth'_75]">
            {title}
          </h2>
          <p className="prose-serif self-end md:col-span-4">{body}</p>
        </div>

        <ul className="sig-track scroll-snap-x mt-8 flex flex-1 scroll-px-4 gap-6 overflow-x-auto px-4 pb-4 md:px-8 lg:mt-4 lg:gap-0 lg:px-0 lg:pb-0">
          {list.map((p) => (
            <li key={p.id} className="sig-panel relative grid w-[86vw] shrink-0 items-center gap-6 px-1 sm:w-[70vw] lg:w-[78vw] lg:grid-cols-12 lg:gap-10 lg:px-[6vw] lg:first:pl-[8vw]">
              {/* Dish name, oversized and faint, sliding behind the plate */}
              <span
                aria-hidden
                className="sig-ghost pointer-events-none absolute left-0 top-1/2 hidden -translate-y-1/2 whitespace-nowrap font-display text-[clamp(8rem,17vw,17rem)] font-extrabold leading-none [font-variation-settings:'wdth'_70] opacity-[0.09] lg:block"
              >
                {p.name}
              </span>
              <OpenDish product={p} className="relative lg:col-span-6">
                <div className="sig-dish relative mx-auto aspect-square w-full max-w-[min(560px,58svh)]">
                  <DishImage
                    imageUrl={p.image_url}
                    art={p.art}
                    alt={p.image_alt || p.name}
                    className="h-full w-full drop-shadow-[0_30px_30px_rgba(33,27,23,0.35)]"
                    sizes="(max-width: 1024px) 86vw, 560px"
                  />
                </div>
              </OpenDish>
              <div className="sig-text relative lg:col-span-6">
                <p className="flex items-center gap-2 font-semibold">
                  <span className="rounded-full bg-cream p-0.5">
                    <DietMark veg={p.is_veg} />
                  </span>
                  <SpiceMeter level={p.spice_level} />
                  {p.is_bestseller && <span className="rounded-full border-2 border-current px-2.5 py-0.5 text-sm">Bestseller</span>}
                </p>
                <h3 className="mt-3 text-[length:var(--text-big)] [font-variation-settings:'wdth'_80]">{p.name}</h3>
                <p className="prose-serif mt-3 max-w-[40ch]">{p.short_description}</p>
                {p.ingredients.length > 0 && (
                  <ul className="mt-5 flex max-w-[36rem] flex-wrap gap-2" aria-label={`What's in ${p.name}`}>
                    {p.ingredients.slice(0, 6).map((ing) => (
                      <li key={ing} className="sig-chip rounded-full border-2 border-charcoal bg-cream px-3 py-1 text-sm font-semibold text-charcoal shadow-[0_3px_0_0_#211B17]">
                        {ing}
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-6 flex items-center gap-4">
                  <Price p={p} />
                  <AddToCart product={p} className="btn btn-cream" label="Add to order" />
                </div>
              </div>
            </li>
          ))}
        </ul>

        <div className="mx-auto mt-2 hidden w-full max-w-[1440px] items-center gap-4 px-8 lg:flex" aria-hidden>
          <span className="h-[3px] flex-1 bg-current/20">
            <span className="sig-progress block h-full origin-left bg-current" />
          </span>
          <span className="font-display text-lg font-bold">{list.length} signature dishes</span>
        </div>
      </div>
    </section>
  );
}

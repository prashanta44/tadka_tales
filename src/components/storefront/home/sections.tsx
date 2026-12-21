import Link from "next/link";
import Image from "next/image";
import { InteractiveMascot } from "@/components/brand/interactive-mascot";
import { DishArt } from "@/components/food/dish-art";
import type { BlockData } from "@/lib/content-schemas";
import { CopyCode } from "./copy-code";

const OFFER_TONE = {
  turmeric: "bg-turmeric text-charcoal",
  cream: "bg-cream text-charcoal",
  leaf: "bg-leaf text-cream",
  chilli: "bg-chilli-deep text-cream",
};

/** Offer "tickets" with a perforated edge: they look like something you tear off and keep. */
export function Offers({ data }: { data: BlockData<"home.offers"> }) {
  if (data.items.length === 0) return null;
  return (
    <section data-curtain aria-labelledby="offers-title" className="relative overflow-hidden bg-chilli py-16 text-cream md:py-24">
      <div className="mx-auto max-w-[1440px] px-4 md:px-8">
        <div className="flex items-end gap-6">
          <h2 id="offers-title" className="text-[length:var(--text-giant)] [font-variation-settings:'wdth'_75]">
            {data.title}
          </h2>
          <div data-speed="1.35" className="ml-auto hidden shrink-0 md:block">
            <InteractiveMascot mood="cheer" animation="bounce" className="h-32 w-24" />
          </div>
        </div>
        <ul data-deal className="mt-10 grid gap-5 md:grid-cols-3">
          {data.items.map((o, i) => (
            <li
              key={i}
              className={`relative flex flex-col rounded-[1.25rem] border-2 border-charcoal p-6 shadow-[6px_6px_0_0_#211B17] ${OFFER_TONE[o.tone]} ${i === 1 ? "md:-rotate-1" : i === 2 ? "md:rotate-1" : ""}`}
            >
              <span aria-hidden className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full border-2 border-charcoal bg-chilli" />
              <span aria-hidden className="absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full border-2 border-charcoal bg-chilli" />
              <h3 className="font-display text-3xl font-extrabold">{o.title}</h3>
              <p className="mt-2 flex-1">{o.body}</p>
              {o.code && (
                <div className="mt-5 border-t-2 border-dashed border-current pt-4">
                  <CopyCode code={o.code} />
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function BrandStory({ data }: { data: BlockData<"home.story"> }) {
  return (
    <section aria-labelledby="story-title" className="bg-cream py-16 md:py-28">
      <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-4 md:grid-cols-12 md:px-8">
        <div className="relative order-2 md:order-1 md:col-span-5">
          {data.image_url ? (
            <div data-aperture className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border-2 border-charcoal">
              <Image src={data.image_url} alt="" fill className="object-cover" sizes="(max-width: 768px) 100vw, 40vw" />
            </div>
          ) : (
            <div className="relative aspect-square">
              <div data-speed="0.8" className="absolute inset-0 rotate-[-6deg] rounded-[2rem] bg-leaf" aria-hidden />
              <div data-aperture className="relative h-full w-full">
                <DishArt art="south-indian-meals" className="h-full w-full p-6" />
              </div>
            </div>
          )}
        </div>
        <div className="order-1 md:order-2 md:col-span-6 md:col-start-7">
          <h2 id="story-title" className="text-[length:var(--text-giant)] [font-variation-settings:'wdth'_75]">
            {data.title}
          </h2>
          <div className="prose-serif mt-6 space-y-4 text-[1.2rem]">
            {data.paragraphs.map((p, i) => (
              <p key={i} data-read={i === 0 ? "" : undefined} className={i === 0 ? "text-[1.4rem] leading-snug" : ""}>
                {p}
              </p>
            ))}
          </div>
          <Link href="/about" className="mt-6 inline-block font-bold underline decoration-2 underline-offset-4 hover:text-chilli">
            Read our story
          </Link>
        </div>
      </div>
    </section>
  );
}

const STEP_ART = [
  // Choose: a menu card
  <svg key="a" viewBox="0 0 80 80" aria-hidden className="h-20 w-20">
    <rect x="14" y="8" width="52" height="64" rx="6" fill="#F8EFDC" stroke="#211B17" strokeWidth="3" />
    <path d="M24 24 h32 M24 36 h24 M24 48 h28" stroke="#C93425" strokeWidth="4" strokeLinecap="round" />
  </svg>,
  // Customise: a spice jar
  <svg key="b" viewBox="0 0 80 80" aria-hidden className="h-20 w-20">
    <rect x="22" y="22" width="36" height="48" rx="8" fill="#F2B632" stroke="#211B17" strokeWidth="3" />
    <rect x="18" y="10" width="44" height="14" rx="4" fill="#C93425" stroke="#211B17" strokeWidth="3" />
    <circle cx="34" cy="44" r="3" fill="#211B17" />
    <circle cx="46" cy="52" r="3" fill="#211B17" />
  </svg>,
  // Order: a phone with a tick
  <svg key="c" viewBox="0 0 80 80" aria-hidden className="h-20 w-20">
    <rect x="22" y="6" width="36" height="68" rx="8" fill="#F8EFDC" stroke="#211B17" strokeWidth="3" />
    <path d="M30 40 l8 8 l14 -16" stroke="#244837" strokeWidth="5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
  </svg>,
  // Enjoy: a steaming bowl
  <svg key="d" viewBox="0 0 80 80" aria-hidden className="h-20 w-20">
    <path d="M10 40 h60 c0 18 -14 30 -30 30 s-30 -12 -30 -30 z" fill="#C93425" stroke="#211B17" strokeWidth="3" />
    <path d="M30 30 c-4 -6 4 -10 0 -18 M42 30 c-4 -6 4 -10 0 -18 M54 30 c-4 -6 4 -10 0 -18" stroke="#211B17" strokeWidth="3" fill="none" strokeLinecap="round" />
  </svg>,
];

export function HowItWorks({ data }: { data: BlockData<"home.how"> }) {
  return (
    <section data-curtain aria-labelledby="how-title" className="border-t-2 border-charcoal bg-cream-deep py-16 md:py-24">
      <div className="mx-auto max-w-[1440px] px-4 md:px-8">
        <h2 id="how-title" className="text-[length:var(--text-big)]">
          {data.title}
        </h2>
        <ol data-route className="relative mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* The route a delivery takes through the four steps, drawn as the section scrolls by. */}
          <svg aria-hidden className="pointer-events-none absolute left-10 right-[12%] top-2 hidden h-4 lg:block" viewBox="0 0 1000 16" preserveAspectRatio="none">
            <path data-route-path d="M0 8 C 160 -4, 340 20, 500 8 S 840 -4, 1000 8" stroke="#C93425" strokeWidth="4" fill="none" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          {data.steps.map((s, i) => (
            <li key={i} className="relative">
              <div className="flex items-end gap-3">
                <span data-route-step className="relative rounded-full bg-cream-deep">
                  {STEP_ART[i]}
                </span>
                <span className="font-display text-6xl font-extrabold text-chilli" aria-hidden>
                  {i + 1}
                </span>
              </div>
              <h3 className="mt-4 font-display text-2xl font-bold">{s.title}</h3>
              <p className="mt-1 text-ink-soft">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function MascotBand({ data }: { data: BlockData<"home.mascot"> }) {
  return (
    <section aria-label={`${data.name} says hello`} className="bg-cream">
      <div className="group mx-auto flex max-w-[1440px] items-center justify-center gap-4 px-4 py-10 md:px-8">
        <InteractiveMascot mood="happy" animation={data.animation} className="h-28 w-20" greeting={data.greeting} />
        <p className="relative rounded-[1.5rem] border-2 border-charcoal bg-turmeric px-5 py-3 font-display text-2xl font-bold">
          <span aria-hidden className="absolute -left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 rotate-45 border-b-2 border-l-2 border-charcoal bg-turmeric" />
          {data.greeting}
          <span className="ml-2 font-sans text-base font-semibold text-ink-soft">— {data.name}</span>
        </p>
      </div>
    </section>
  );
}

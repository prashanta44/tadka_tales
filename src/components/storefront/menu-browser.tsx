"use client";

import Link from "next/link";
import { useDeferredValue, useLayoutEffect, useMemo, useRef, useState, ViewTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Search, X } from "lucide-react";
import { Mascot } from "@/components/brand/mascot";
import { DishImage, DietMark, SpiceMeter } from "@/components/food/dish-image";
import { AddToCart, OpenDish } from "@/components/food/add-to-cart";
import { formatPaise } from "@/lib/money";
import type { Category, Cuisine, ProductWithModifiers } from "@/types/domain";
import { Flip, gsap, reducedMotion } from "@/components/motion/gsap";

type Diet = "all" | "veg" | "nonveg";
type Sort = "menu" | "price-asc" | "price-desc";

const CUISINES: { value: Cuisine | "all"; label: string }[] = [
  { value: "all", label: "All cuisines" },
  { value: "north_indian", label: "North Indian" },
  { value: "south_indian", label: "South Indian" },
];

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={`shrink-0 rounded-full border-2 px-3.5 py-1.5 text-sm font-semibold transition-colors ${
        on ? "border-charcoal bg-charcoal text-cream" : "border-charcoal/25 hover:border-charcoal"
      }`}
    >
      {children}
    </button>
  );
}

export function MenuBrowser({
  products,
  categories,
  initialCategory,
}: {
  products: ProductWithModifiers[];
  categories: Category[];
  initialCategory: string | null;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(initialCategory);
  const [cuisine, setCuisine] = useState<Cuisine | "all">("all");
  const [diet, setDiet] = useState<Diet>("all");
  const [maxSpice, setMaxSpice] = useState(3);
  const [sort, setSort] = useState<Sort>("menu");
  const deferredQuery = useDeferredValue(query);

  // Filter changes are animated with FLIP: record where every dish and heading is, apply the
  // change, then let each one glide from its old place to its new one. New arrivals pop in.
  const list = useRef<HTMLDivElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);
  /** Call from an event handler, just before changing a filter. */
  function recordFlip() {
    if (!reducedMotion() && list.current) flipState.current = Flip.getState(list.current.querySelectorAll("[data-flip-id]"));
  }

  const filtered = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    let list = products.filter((p) => {
      if (category && p.category?.slug !== category) return false;
      if (cuisine !== "all" && p.cuisine !== cuisine && p.cuisine !== "pan_indian") return false;
      if (diet === "veg" && !p.is_veg) return false;
      if (diet === "nonveg" && p.is_veg) return false;
      if (p.spice_level > maxSpice) return false;
      if (q && !`${p.name} ${p.short_description} ${p.ingredients.join(" ")}`.toLowerCase().includes(q)) return false;
      return true;
    });
    if (sort !== "menu") list = [...list].sort((a, b) => (sort === "price-asc" ? a.price_paise - b.price_paise : b.price_paise - a.price_paise));
    return list;
  }, [products, deferredQuery, category, cuisine, diet, maxSpice, sort]);

  const groups = useMemo(() => {
    if (sort !== "menu") return [{ category: null as Category | null, items: filtered }];
    return categories
      .map((c) => ({ category: c, items: filtered.filter((p) => p.category_id === c.id) }))
      .filter((g) => g.items.length > 0);
  }, [filtered, categories, sort]);

  const pickCategory = (slug: string | null) => {
    setCategory(slug);
    router.replace(slug ? `${pathname}?category=${slug}` : pathname, { scroll: false });
  };
  const reset = () => {
    setQuery("");
    pickCategory(null);
    setCuisine("all");
    setDiet("all");
    setMaxSpice(3);
    setSort("menu");
  };

  useLayoutEffect(() => {
    const state = flipState.current;
    if (!state || !list.current) return;
    flipState.current = null;
    const tween = Flip.from(state, {
      targets: list.current.querySelectorAll("[data-flip-id]"),
      duration: 0.6,
      ease: "power3.inOut",
      stagger: 0.012,
      prune: true,
      onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, scale: 0.85, y: 24 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.5, ease: "back.out(1.6)", stagger: 0.03 }),
    });
    return () => {
      tween.progress(1).kill();
    };
  }, [groups]);

  return (
    <div>
      <div className="sticky top-16 z-20 border-b-2 border-charcoal bg-cream/95 backdrop-blur-sm md:top-[4.5rem]">
        <div className="mx-auto max-w-[1440px] space-y-3 px-4 py-3 md:px-8">
          <div className="flex gap-2">
            <label className="relative flex-1">
              <span className="sr-only">Search dishes</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-soft" aria-hidden />
              <input
                type="search"
                className="field rounded-full pl-11"
                placeholder="Search butter chicken, dosa, paneer…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <label className="hidden sm:block">
              <span className="sr-only">Sort</span>
              <select className="field rounded-full pr-8" value={sort} onChange={(e) => {
                  recordFlip();
                  setSort(e.target.value as Sort);
                }}>
                <option value="menu">Menu order</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
              </select>
            </label>
          </div>
          <div className="scroll-snap-x -mx-4 flex gap-2 overflow-x-auto px-4 md:mx-0 md:px-0" role="group" aria-label="Category">
            <Chip on={!category} onClick={() => {
              recordFlip();
              pickCategory(null);
            }}>
              Everything
            </Chip>
            {categories.map((c) => (
              <Chip key={c.id} on={category === c.slug} onClick={() => {
              recordFlip();
              pickCategory(c.slug);
            }}>
                {c.name}
              </Chip>
            ))}
          </div>
          <div className="scroll-snap-x -mx-4 flex items-center gap-2 overflow-x-auto px-4 md:mx-0 md:px-0">
            {CUISINES.map((c) => (
              <Chip key={c.value} on={cuisine === c.value} onClick={() => {
              recordFlip();
              setCuisine(c.value);
            }}>
                {c.label}
              </Chip>
            ))}
            <span className="mx-1 h-6 w-0.5 shrink-0 bg-charcoal/20" aria-hidden />
            <Chip on={diet === "veg"} onClick={() => {
              recordFlip();
              setDiet(diet === "veg" ? "all" : "veg");
            }}>
              <span className="inline-flex items-center gap-1.5">
                <DietMark veg /> Veg only
              </span>
            </Chip>
            <Chip on={diet === "nonveg"} onClick={() => {
              recordFlip();
              setDiet(diet === "nonveg" ? "all" : "nonveg");
            }}>
              <span className="inline-flex items-center gap-1.5">
                <DietMark veg={false} /> Non-veg
              </span>
            </Chip>
            <span className="mx-1 h-6 w-0.5 shrink-0 bg-charcoal/20" aria-hidden />
            <label className="flex shrink-0 items-center gap-2 text-sm font-semibold">
              Spice
              <select className="rounded-full border-2 border-charcoal/25 bg-transparent px-2 py-1" value={maxSpice} onChange={(e) => {
                  recordFlip();
                  setMaxSpice(Number(e.target.value));
                }}>
                <option value={3}>Any</option>
                <option value={2}>Up to medium</option>
                <option value={1}>Mild only</option>
                <option value={0}>Not spicy</option>
              </select>
            </label>
            <label className="flex shrink-0 items-center gap-2 text-sm font-semibold sm:hidden">
              Sort
              <select className="rounded-full border-2 border-charcoal/25 bg-transparent px-2 py-1" value={sort} onChange={(e) => {
                  recordFlip();
                  setSort(e.target.value as Sort);
                }}>
                <option value="menu">Menu</option>
                <option value="price-asc">Price ↑</option>
                <option value="price-desc">Price ↓</option>
              </select>
            </label>
          </div>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {filtered.length} {filtered.length === 1 ? "dish" : "dishes"} shown
      </p>

      <div ref={list} className="mx-auto max-w-[1440px] px-4 pb-24 md:px-8">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-center py-24 text-center">
            <Mascot mood="surprised" animation="wiggle" className="h-36 w-28" />
            <p className="mt-4 font-display text-3xl font-bold">Nothing matches that</p>
            <p className="mt-1 text-ink-soft">Try a different search or clear the filters.</p>
            <button type="button" className="btn btn-turmeric mt-6" onClick={() => {
                recordFlip();
                reset();
              }}>
              <X className="h-4 w-4" aria-hidden /> Clear filters
            </button>
          </div>
        ) : (
          groups.map((g) => (
            <section key={g.category?.id ?? "all"} className="pt-12" aria-labelledby={g.category ? `cat-${g.category.slug}` : undefined}>
              {g.category && (
                <header data-flip-id={`cat-${g.category.id}`} className="flex items-end gap-4 border-b-[3px] border-charcoal pb-3">
                  <h2 id={`cat-${g.category.slug}`} className="text-[length:var(--text-big)] [font-variation-settings:'wdth'_75]">
                    {g.category.name}
                  </h2>
                  {g.category.description && <p className="prose-serif hidden pb-1 text-ink-soft md:block">{g.category.description}</p>}
                </header>
              )}
              <ul className="grid gap-x-12 md:grid-cols-2">
                {g.items.map((p) => (
                  <MenuRow key={p.id} p={p} />
                ))}
              </ul>
            </section>
          ))
        )}
      </div>
    </div>
  );
}

function MenuRow({ p }: { p: ProductWithModifiers }) {
  return (
    <li data-flip-id={p.id} className={`group flex gap-4 border-b-2 border-dashed border-charcoal/20 py-5 ${p.is_available ? "" : "opacity-60"}`}>
      <OpenDish product={p} className="relative shrink-0">
        {/* A turmeric disc slides out from under the plate on hover, giving the dish a stage. */}
        <span aria-hidden className="absolute inset-1 rounded-full bg-turmeric opacity-0 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:translate-x-2 group-hover:translate-y-2 group-hover:opacity-100" />
        {/* Same name as the dish page's hero picture: the plate morphs between the two. */}
        <ViewTransition name={`dish-${p.slug}`} share="morph" default="none">
          <DishImage
            imageUrl={p.image_url}
            art={p.art}
            alt={p.image_alt || p.name}
            className="relative h-20 w-20 transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-translate-y-1 group-hover:rotate-[24deg] group-hover:scale-110 md:h-24 md:w-24"
            sizes="96px"
          />
        </ViewTransition>
      </OpenDish>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <DietMark veg={p.is_veg} className="translate-y-0.5 self-center" />
          <h3 className="font-display text-xl font-bold leading-tight md:text-2xl">
            <Link href={`/menu/${p.slug}`} className="hover:text-chilli">
              {p.name}
            </Link>
          </h3>
          <span className="leader hidden sm:block" aria-hidden />
          <span className="ml-auto whitespace-nowrap font-display text-xl font-bold sm:ml-0">
            {p.compare_at_paise && <s className="mr-1.5 font-sans text-sm font-semibold text-ink-soft">{formatPaise(p.compare_at_paise)}</s>}
            {formatPaise(p.price_paise)}
          </span>
        </div>
        <p className="prose-serif mt-1 text-[1rem] leading-snug text-ink-soft">{p.short_description}</p>
        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <SpiceMeter level={p.spice_level} />
          {p.is_bestseller && <span className="rounded-full bg-turmeric px-2 py-0.5 text-xs font-bold">Bestseller</span>}
          {p.is_new && <span className="rounded-full bg-leaf px-2 py-0.5 text-xs font-bold text-cream">New</span>}
          {!p.is_available && <span className="rounded-full bg-charcoal px-2 py-0.5 text-xs font-bold text-cream">Sold out today</span>}
          <AddToCart product={p} className="btn btn-turmeric btn-sm ml-auto" />
        </div>
      </div>
    </li>
  );
}

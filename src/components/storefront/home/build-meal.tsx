"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import { cart } from "@/components/cart/cart-store";
import { DishImage, DietMark } from "@/components/food/dish-image";
import { formatPaise } from "@/lib/money";
import { comboDiscount, slotLabel } from "@/lib/pricing";
import type { ComboSlot, MealCombo, ProductWithModifiers } from "@/types/domain";

// Where each slot's katori sits on the preview thali (percent of plate).
const KATORI: Record<ComboSlot, { x: number; y: number; size: number }> = {
  main: { x: 50, y: 30, size: 40 },
  bread_rice: { x: 26, y: 60, size: 34 },
  side: { x: 74, y: 60, size: 30 },
  beverage: { x: 78, y: 24, size: 22 },
  dessert: { x: 48, y: 80, size: 24 },
};

export function BuildMeal({
  title,
  body,
  combo,
  products,
}: {
  title: string;
  body: string;
  combo: MealCombo;
  products: ProductWithModifiers[];
}) {
  const byId = new Map(products.map((p) => [p.id, p]));
  const [picks, setPicks] = useState<Partial<Record<ComboSlot, string>>>({});
  const chosen = combo.slots.map((s) => (picks[s.slot] ? byId.get(picks[s.slot]!) : undefined));
  const complete = chosen.every(Boolean);
  const base = chosen.reduce((sum, p) => sum + (p?.price_paise ?? 0), 0);
  const saving = complete ? comboDiscount(combo, base) : 0;
  const [added, setAdded] = useState(false);

  function add() {
    if (!complete) return;
    cart.add(
      { kind: "combo", comboId: combo.id, quantity: 1, picks: combo.slots.map((s) => ({ slot: s.slot, productId: picks[s.slot]! })) },
      {
        name: combo.name,
        art: "north-indian-thali",
        imageUrl: null,
        isVeg: chosen.every((p) => p!.is_veg),
        summary: chosen.map((p) => p!.name).join(", "),
      },
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  }

  return (
    <section aria-labelledby="build-title" className="bg-cream py-16 md:py-24">
      <div className="mx-auto grid max-w-[1440px] gap-10 px-4 md:grid-cols-12 md:px-8">
        <div className="min-w-0 md:col-span-7">
          <h2 id="build-title" className="text-[length:var(--text-giant)] [font-variation-settings:'wdth'_75]">
            {title}
          </h2>
          <p className="prose-serif mt-3 max-w-[44ch]">{body}</p>

          <div className="mt-8 space-y-7">
            {combo.slots.map((slot, n) => (
              <fieldset key={slot.slot} className="min-w-0">
                <legend className="flex items-baseline gap-3 font-display text-2xl font-bold">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-charcoal font-sans text-base text-cream" aria-hidden>
                    {n + 1}
                  </span>
                  {slotLabel(slot.slot)}
                </legend>
                <div className="scroll-snap-x mt-3 flex gap-2 overflow-x-auto pb-1">
                  {slot.product_ids.map((id) => {
                    const p = byId.get(id);
                    if (!p) return null;
                    const on = picks[slot.slot] === id;
                    return (
                      <label
                        key={id}
                        className={`relative flex shrink-0 cursor-pointer items-center gap-2 rounded-full border-2 py-1.5 pl-1.5 pr-4 transition-colors ${
                          on ? "border-charcoal bg-turmeric" : "border-charcoal/25 hover:border-charcoal"
                        } ${!p.is_available ? "cursor-not-allowed opacity-45" : ""}`}
                      >
                        <input
                          type="radio"
                          name={`slot-${slot.slot}`}
                          className="sr-only"
                          checked={on}
                          disabled={!p.is_available}
                          onChange={() => setPicks((cur) => ({ ...cur, [slot.slot]: id }))}
                        />
                        <DishImage imageUrl={p.image_url} art={p.art} alt="" className="h-9 w-9" sizes="36px" />
                        <DietMark veg={p.is_veg} />
                        <span className="font-semibold">{p.name}</span>
                        <span className="text-sm text-ink-soft">{formatPaise(p.price_paise)}</span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>
        </div>

        <div className="min-w-0 md:col-span-5">
          <div className="sticky top-24">
            <div className="relative mx-auto aspect-square w-full max-w-[440px]" aria-hidden>
              <div className="absolute inset-0 rounded-full bg-steel shadow-[0_10px_0_0_#B8B0A1]" />
              <div className="absolute inset-[5%] rounded-full border-2 border-[#B8B0A1] bg-[#EEE9DE]" />
              {combo.slots.map((s) => {
                const pos = KATORI[s.slot];
                const p = picks[s.slot] ? byId.get(picks[s.slot]!) : undefined;
                return (
                  <div
                    key={s.slot}
                    className="absolute -translate-x-1/2 -translate-y-1/2"
                    style={{ left: `${pos.x}%`, top: `${pos.y}%`, width: `${pos.size}%`, aspectRatio: "1" }}
                  >
                    {p ? (
                      <DishImage key={p.id} imageUrl={p.image_url} art={p.art} alt="" className="h-full w-full animate-[sheet-in_400ms_cubic-bezier(0.34,1.56,0.64,1)]" sizes="160px" />
                    ) : (
                      <div className="grid h-full w-full place-items-center rounded-full border-2 border-dashed border-[#B8B0A1] text-center text-xs font-semibold text-ink-soft">
                        {slotLabel(s.slot)}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-8 rounded-[1.5rem] border-2 border-charcoal bg-cream-deep p-5" aria-live="polite">
              <dl className="space-y-1">
                <div className="flex justify-between">
                  <dt>Dishes separately</dt>
                  <dd className="font-semibold">{formatPaise(base)}</dd>
                </div>
                <div className="flex justify-between text-leaf">
                  <dt>Meal saving</dt>
                  <dd className="font-semibold">{complete ? `−${formatPaise(saving)}` : `Pick all ${combo.slots.length}`}</dd>
                </div>
                <div className="flex justify-between border-t-2 border-dashed border-charcoal/30 pt-2 font-display text-2xl font-bold">
                  <dt>Your meal</dt>
                  <dd>{formatPaise(base - saving)}</dd>
                </div>
              </dl>
              <button type="button" className="btn btn-chilli mt-4 w-full" disabled={!complete} onClick={add}>
                {added ? (
                  <>
                    <Check className="h-5 w-5" aria-hidden /> Added to your order
                  </>
                ) : complete ? (
                  "Add this meal"
                ) : (
                  `Choose ${combo.slots.length - chosen.filter(Boolean).length} more`
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

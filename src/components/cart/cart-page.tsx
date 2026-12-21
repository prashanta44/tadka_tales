"use client";

import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Mascot } from "@/components/brand/mascot";
import { DishImage, DietMark } from "@/components/food/dish-image";
import { formatPaise } from "@/lib/money";
import { cart, useCart } from "./cart-store";
import { CartSummary } from "./cart-drawer";
import { useQuote } from "./use-quote";

/** Full-page cart, for people who prefer it to the drawer (and for direct links). */
export function CartPage() {
  const state = useCart();
  const { quote, loading, error } = useQuote(state);
  const issues = quote?.issues ?? [];

  return (
    <div className="mx-auto max-w-[1100px] px-4 pb-24 pt-10 md:px-8">
      <h1 className="text-[length:var(--text-giant)] [font-variation-settings:'wdth'_75]">Your cart</h1>
      {state.items.length === 0 ? (
        <div className="flex flex-col items-center py-16 text-center">
          <Mascot mood="sleepy" animation="bounce" className="h-36 w-28" />
          <p className="mt-4 font-display text-3xl font-bold">Your cart is empty</p>
          <Link href="/menu" className="btn btn-turmeric mt-6">
            Browse the menu
          </Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-10 md:grid-cols-12">
          <ul className="divide-y-2 divide-charcoal/10 md:col-span-7">
            {state.items.map((item, index) => {
              const priced = quote?.lines.find((l) => l.index === index);
              return (
                <li key={item.id} className="flex gap-4 py-5">
                  <DishImage imageUrl={item.display.imageUrl} art={item.display.art} alt="" className="h-20 w-20 shrink-0" sizes="80px" />
                  <div className="flex-1">
                    <div className="flex gap-2">
                      <DietMark veg={item.display.isVeg} className="mt-1.5" />
                      <p className="font-display text-xl font-bold">{item.display.name}</p>
                      <p className="ml-auto font-bold">{priced ? formatPaise(priced.line_total_paise) : quote ? "—" : "…"}</p>
                    </div>
                    {item.display.summary && <p className="text-sm text-ink-soft">{item.display.summary}</p>}
                    <div className="mt-2 flex items-center gap-2">
                      <div className="flex items-center rounded-full border-2 border-charcoal">
                        <button type="button" className="grid h-10 w-10 place-items-center" onClick={() => cart.setQuantity(item.id, item.input.quantity - 1)} aria-label="Decrease quantity">
                          <Minus className="h-4 w-4" aria-hidden />
                        </button>
                        <span className="w-6 text-center font-bold">{item.input.quantity}</span>
                        <button type="button" className="grid h-10 w-10 place-items-center" onClick={() => cart.setQuantity(item.id, item.input.quantity + 1)} aria-label="Increase quantity">
                          <Plus className="h-4 w-4" aria-hidden />
                        </button>
                      </div>
                      <button type="button" className="grid h-10 w-10 place-items-center rounded-full hover:bg-cream-deep" onClick={() => cart.remove(item.id)} aria-label={`Remove ${item.display.name}`}>
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="md:col-span-5">
            <div className="overflow-hidden rounded-[1.5rem] border-2 border-charcoal">
              <CartSummary quote={quote} loading={loading} error={error} />
              <div className="bg-cream p-5">
                {issues
                  .filter((i) => i.code !== "NOT_SERVICEABLE")
                  .map((i) => (
                    <p key={i.code + (i.lineIndex ?? "")} className="field-error mb-2 mt-0">
                      {i.message}
                    </p>
                  ))}
                <Link href="/checkout" className={`btn btn-chilli w-full ${!quote || issues.some((i) => i.code !== "NOT_SERVICEABLE") ? "pointer-events-none opacity-55" : ""}`}>
                  Go to checkout
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

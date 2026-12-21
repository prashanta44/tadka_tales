"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Minus, Pencil, Plus, Trash2, X } from "lucide-react";
import { Mascot } from "@/components/brand/mascot";
import { DishImage, DietMark } from "@/components/food/dish-image";
import { useProductSheet } from "@/components/food/product-sheet";
import { formatPaise } from "@/lib/money";
import { cart, cartCount, useCart, type CartItem } from "./cart-store";
import { useQuote } from "./use-quote";
import type { Quote } from "@/lib/pricing";
import { gsap, reducedMotion } from "@/components/motion/gsap";

export function CartDrawer() {
  const state = useCart();
  const pathname = usePathname();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { quote, loading, error } = useQuote(state, state.drawerOpen);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (state.drawerOpen && !d.open) {
      d.showModal();
      document.body.style.overflow = "hidden";
      // Lines follow the drawer in, one after another, with the summary settling last.
      if (!reducedMotion()) {
        gsap.fromTo(
          d.querySelectorAll(".cart-line, .cart-foot"),
          { x: 56, autoAlpha: 0 },
          { x: 0, autoAlpha: 1, duration: 0.5, ease: "power3.out", stagger: 0.05, delay: 0.12, clearProps: "transform,opacity,visibility" },
        );
      }
    } else if (!state.drawerOpen && d.open) {
      d.close();
    }
  }, [state.drawerOpen]);

  useEffect(() => {
    cart.close();
  }, [pathname]);

  const count = cartCount(state);
  const blocking = quote?.issues.filter((i) => i.code !== "NOT_SERVICEABLE") ?? [];

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={() => {
        document.body.style.overflow = "";
        cart.close();
      }}
      onClick={(e) => e.target === ref.current && cart.close()}
      className="m-0 ml-auto h-dvh max-h-none w-full max-w-[28rem] border-l-2 border-charcoal bg-cream p-0 text-charcoal backdrop:bg-charcoal/55 open:animate-[drawer-in_340ms_cubic-bezier(0.25,1,0.5,1)]"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between border-b-2 border-charcoal px-5 py-4">
          <h2 id={titleId} className="text-3xl">
            Your order{count > 0 && <span className="ml-2 font-sans text-lg font-semibold text-ink-soft">({count})</span>}
          </h2>
          <button type="button" onClick={() => cart.close()} className="grid h-11 w-11 place-items-center rounded-full hover:bg-cream-deep" aria-label="Close cart">
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        {state.items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-8 text-center">
            <Mascot mood="sleepy" animation="bounce" className="h-36 w-28" />
            <p className="mt-4 font-display text-2xl font-bold">Your cart is empty</p>
            <p className="mt-1 text-ink-soft">Mirchi is waiting for something to get excited about.</p>
            <Link href="/menu" className="btn btn-turmeric mt-6" onClick={() => cart.close()}>
              Browse the menu
            </Link>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y-2 divide-charcoal/10 overflow-y-auto px-5" aria-busy={loading}>
              {state.items.map((item, index) => (
                <CartLine key={item.id} item={item} priced={quote?.lines.find((l) => l.index === index)} quoteReady={Boolean(quote)} />
              ))}
            </ul>
            <div className="cart-foot">
              <CartSummary quote={quote} loading={loading} error={error} />
            </div>
            <div className="cart-foot border-t-2 border-charcoal px-5 pb-5 pt-3">
              {blocking.map((i) => (
                <p key={i.code + (i.lineIndex ?? "")} className="field-error mb-2 mt-0" role="status">
                  {i.message}
                </p>
              ))}
              <Link
                href="/checkout"
                onClick={() => cart.close()}
                aria-disabled={!quote || blocking.length > 0}
                className={`btn btn-chilli w-full ${!quote || blocking.length > 0 ? "pointer-events-none opacity-55" : ""}`}
              >
                {quote ? `Go to checkout · ${formatPaise(quote.total_paise)}` : "Go to checkout"}
              </Link>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}

function CartLine({ item, priced, quoteReady }: { item: CartItem; priced?: Quote["lines"][number]; quoteReady: boolean }) {
  const sheet = useProductSheet();
  const row = useRef<HTMLLIElement>(null);
  const q = item.input.quantity;
  // The line slides out and the list closes the gap before the item actually leaves the cart.
  const remove = () => {
    if (reducedMotion() || !row.current) return cart.remove(item.id);
    gsap.to(row.current, {
      x: 80,
      autoAlpha: 0,
      height: 0,
      paddingTop: 0,
      paddingBottom: 0,
      duration: 0.38,
      ease: "power2.in",
      onComplete: () => cart.remove(item.id),
    });
  };
  return (
    <li ref={row} className="cart-line flex gap-3 overflow-hidden py-4">
      <DishImage imageUrl={item.display.imageUrl} art={item.display.art} alt="" className="h-16 w-16 shrink-0" sizes="64px" />
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <DietMark veg={item.display.isVeg} className="mt-1" />
          <p className="font-bold leading-snug">{item.display.name}</p>
          <p className="ml-auto whitespace-nowrap font-bold">{priced ? formatPaise(priced.line_total_paise) : quoteReady ? "—" : "…"}</p>
        </div>
        {item.display.summary && <p className="mt-0.5 text-sm text-ink-soft">{item.display.summary}</p>}
        {quoteReady && !priced && <p className="mt-1 text-sm font-semibold text-chilli-deep">This item can&apos;t be ordered right now. Remove it to continue.</p>}
        <div className="mt-2 flex items-center gap-1">
          <div className="flex items-center rounded-full border-2 border-charcoal" role="group" aria-label={`Quantity of ${item.display.name}`}>
            <button type="button" className="grid h-9 w-9 place-items-center" onClick={() => (q === 1 ? remove() : cart.setQuantity(item.id, q - 1))} aria-label={q === 1 ? `Remove ${item.display.name}` : "Decrease quantity"}>
              <Minus className="h-3.5 w-3.5" aria-hidden />
            </button>
            <span key={q} className="w-6 animate-bump text-center text-sm font-bold" aria-live="polite">
              {q}
            </span>
            <button type="button" className="grid h-9 w-9 place-items-center" onClick={() => cart.setQuantity(item.id, q + 1)} aria-label="Increase quantity" disabled={q >= 20}>
              <Plus className="h-3.5 w-3.5" aria-hidden />
            </button>
          </div>
          {item.input.kind === "product" && (
            <button
              type="button"
              className="ml-1 grid h-9 w-9 place-items-center rounded-full hover:bg-cream-deep"
              aria-label={`Edit ${item.display.name}`}
              onClick={() => {
                const input = item.input as Extract<CartItem["input"], { kind: "product" }>;
                void sheet.openById(input.productId, { editId: item.id, optionIds: input.optionIds, quantity: input.quantity, notes: input.notes });
              }}
            >
              <Pencil className="h-4 w-4" aria-hidden />
            </button>
          )}
          <button type="button" className="grid h-9 w-9 place-items-center rounded-full hover:bg-cream-deep" aria-label={`Remove ${item.display.name}`} onClick={remove}>
            <Trash2 className="h-4 w-4" aria-hidden />
          </button>
        </div>
      </div>
    </li>
  );
}

export function CartSummary({ quote, loading, error, compact = false }: { quote: Quote | null; loading: boolean; error: string | null; compact?: boolean }) {
  const state = useCart();
  const [code, setCode] = useState(state.couponCode);
  const [syncedCode, setSyncedCode] = useState(state.couponCode);
  const codeId = useId();
  // Follow coupon changes made elsewhere (e.g. "Use code" on an offer), during render rather than in an effect.
  if (syncedCode !== state.couponCode) {
    setSyncedCode(state.couponCode);
    setCode(state.couponCode);
  }

  return (
    <div className={`border-t-2 border-charcoal bg-cream-deep/60 px-5 ${compact ? "py-3" : "py-4"}`}>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          cart.setCoupon(code);
        }}
      >
        <label htmlFor={codeId} className="sr-only">
          Coupon code
        </label>
        <input
          id={codeId}
          className="field min-h-11 uppercase"
          placeholder="Coupon code"
          value={code}
          maxLength={20}
          onChange={(e) => setCode(e.target.value.replace(/[^A-Za-z0-9]/g, ""))}
        />
        {state.couponCode ? (
          <button type="button" className="btn btn-cream btn-sm" onClick={() => cart.setCoupon("")}>
            Remove
          </button>
        ) : (
          <button type="submit" className="btn btn-cream btn-sm" disabled={!code}>
            Apply
          </button>
        )}
      </form>
      {quote?.coupon && (
        <p className={`mt-1.5 text-sm font-semibold ${quote.coupon.applied ? "text-leaf" : "text-chilli-deep"}`} role="status">
          {quote.coupon.applied ? `${quote.coupon.code} applied. ${quote.coupon.message}` : quote.coupon.message}
        </p>
      )}

      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : (
        <dl className={`mt-3 space-y-1 text-[0.95rem] transition-opacity ${loading ? "opacity-50" : ""}`} aria-live="polite">
          <Row label="Subtotal" value={quote?.subtotal_paise} />
          {quote && quote.discount_paise > 0 && <Row label="Discount" value={-quote.discount_paise} />}
          {state.fulfilment === "delivery" ? (
            <Row label={quote?.zone ? `Delivery to ${quote.zone.area_name}` : "Delivery"} value={quote?.delivery_fee_paise} free={quote?.delivery_fee_paise === 0} />
          ) : (
            <Row label="Pickup" value={0} free />
          )}
          <Row label="Taxes" value={quote?.tax_paise} />
          <div className="flex items-baseline justify-between border-t-2 border-dashed border-charcoal/30 pt-2 text-lg font-bold">
            <dt>To pay</dt>
            <dd>{quote ? formatPaise(quote.total_paise) : "…"}</dd>
          </div>
          {quote && state.fulfilment === "delivery" && quote.free_delivery_gap_paise > 0 && quote.delivery_fee_paise > 0 && (
            <p className="pt-1 text-sm text-ink-soft">Add {formatPaise(quote.free_delivery_gap_paise)} more for free delivery.</p>
          )}
        </dl>
      )}
    </div>
  );
}

function Row({ label, value, free }: { label: string; value: number | undefined; free?: boolean }) {
  return (
    <div className="flex items-baseline justify-between">
      <dt>{label}</dt>
      <dd className="font-semibold">{value === undefined ? "…" : free ? "Free" : value < 0 ? `−${formatPaise(-value)}` : formatPaise(value)}</dd>
    </div>
  );
}

export function StickyCartBar() {
  const state = useCart();
  const pathname = usePathname();
  const count = cartCount(state);
  if (count === 0 || pathname.startsWith("/checkout")) return null;
  return (
    <div className="fixed inset-x-3 bottom-3 z-30 md:hidden">
      <button type="button" onClick={() => cart.open()} className="btn btn-chilli w-full justify-between shadow-[0_4px_0_0_#211B17]">
        <span>
          {count} {count === 1 ? "item" : "items"}
        </span>
        <span>View cart</span>
      </button>
    </div>
  );
}

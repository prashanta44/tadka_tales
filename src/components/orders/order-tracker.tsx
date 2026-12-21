"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { Mascot } from "@/components/brand/mascot";
import { DietMark } from "@/components/food/dish-image";
import { formatPaise } from "@/lib/money";
import { PAYMENT_LABEL, STATUS_LABEL, isTerminal, timelineSteps } from "@/lib/order-status";
import type { OrderView } from "@/lib/order-view";

gsap.registerPlugin(useGSAP);

const STEP_COPY: Record<string, string> = {
  placed: "We've got your order.",
  confirmed: "The kitchen has accepted it.",
  preparing: "It's on the stove.",
  ready: "Ready at the counter.",
  out_for_delivery: "On its way to you.",
  delivered: "Delivered. Eat it hot!",
  collected: "Collected. Enjoy!",
};

function StepArt({ status, active }: { status: string; active: boolean }) {
  const cls = `h-10 w-10 ${active ? "" : "opacity-40"}`;
  if (status === "preparing")
    return (
      <svg viewBox="0 0 40 40" className={cls} aria-hidden>
        <path d="M6 18 h28 v10 a8 8 0 0 1 -8 8 h-12 a8 8 0 0 1 -8 -8 z" fill="#C93425" stroke="#211B17" strokeWidth="2" />
        {active &&
          [12, 20, 28].map((x) => (
            <path key={x} d={`M${x} 14 c-3 -4 3 -6 0 -11`} stroke="#211B17" strokeWidth="2" fill="none" strokeLinecap="round" strokeDasharray="20" className="[animation:sizzle_1.6s_ease-in-out_infinite]" style={{ animationDelay: `${x * 20}ms` }} />
          ))}
      </svg>
    );
  if (status === "out_for_delivery")
    return (
      <svg viewBox="0 0 40 40" className={`${cls} ${active ? "animate-bob" : ""}`} aria-hidden>
        <circle cx="10" cy="30" r="5" fill="none" stroke="#211B17" strokeWidth="2.5" />
        <circle cx="31" cy="30" r="5" fill="none" stroke="#211B17" strokeWidth="2.5" />
        <path d="M10 30 l6 -12 h10 l5 12" stroke="#211B17" strokeWidth="2.5" fill="none" />
        <rect x="3" y="12" width="12" height="10" rx="2" fill="#F2B632" stroke="#211B17" strokeWidth="2" />
      </svg>
    );
  return (
    <svg viewBox="0 0 40 40" className={cls} aria-hidden>
      <circle cx="20" cy="20" r="15" fill={active ? "#F2B632" : "#EFDFBF"} stroke="#211B17" strokeWidth="2" />
      <path d="M13 20 l5 5 l9 -10" stroke="#211B17" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function OrderTracker({ initial, token, isNew }: { initial: OrderView; token: string | null; isNew: boolean }) {
  const [order, setOrder] = useState(initial);
  const [stale, setStale] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  // Poll every 15s while the order is in progress. Pauses when the tab is hidden.
  useEffect(() => {
    if (isTerminal(order.status)) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = async () => {
      if (document.visibilityState === "visible") {
        try {
          const res = await fetch(`/api/orders/${order.orderNumber}${token ? `?t=${encodeURIComponent(token)}` : ""}`, { cache: "no-store" });
          if (res.ok) {
            setOrder((await res.json()).order);
            setStale(false);
          } else setStale(true);
        } catch {
          setStale(true);
        }
      }
      timer = setTimeout(tick, 15000);
    };
    timer = setTimeout(tick, 15000);
    return () => clearTimeout(timer);
  }, [order.orderNumber, order.status, token]);

  useGSAP(
    () => {
      if (!isNew || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      gsap
        .timeline({ delay: 0.2 })
        .fromTo(
          ".confetti",
          { x: 0, y: 0, scale: 0, opacity: 1 },
          {
            x: () => gsap.utils.random(-180, 180),
            y: () => gsap.utils.random(-160, 40),
            rotate: () => gsap.utils.random(-180, 180),
            scale: 1,
            duration: 1.4,
            ease: "power3.out",
            stagger: 0.01,
          },
        )
        .to(".confetti", { opacity: 0, duration: 0.5 }, "-=0.5");
    },
    { scope: root },
  );

  const steps = timelineSteps(order.fulfilment);
  const cancelled = order.status === "cancelled";
  const current = steps.indexOf(order.status === "ready" && order.fulfilment === "delivery" ? "preparing" : order.status);
  const progress = cancelled ? 0 : Math.max(current, 0) / (steps.length - 1);
  const placedAt = new Date(order.createdAt);
  const eta = new Date(placedAt.getTime() + order.etaMinutes * 60000);
  const time = (d: Date) => d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" });

  return (
    <div ref={root}>
      <div className={`relative overflow-hidden ${cancelled ? "bg-charcoal" : "bg-leaf"} text-cream`}>
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-end gap-6 px-4 py-12 md:px-8 md:py-16">
          <div className="relative">
            <Mascot mood={cancelled ? "sleepy" : isNew ? "cheer" : "happy"} animation={isNew ? "bounce" : "wiggle"} className="h-32 w-24" />
            {isNew && (
              <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/3">
                {Array.from({ length: 24 }, (_, i) => (
                  <span
                    key={i}
                    className="confetti absolute block h-2.5 w-2.5 opacity-0"
                    style={{ background: ["#F2B632", "#C93425", "#F8EFDC", "#3E8A3A"][i % 4], borderRadius: i % 3 ? "999px" : "2px" }}
                  />
                ))}
              </div>
            )}
          </div>
          <div className="flex-1">
            <p className="font-semibold text-cream/80">Order {order.orderNumber}</p>
            <h1 className="text-[length:var(--text-giant)] [font-variation-settings:'wdth'_75]">
              {cancelled ? "This order was cancelled" : isNew ? `Thanks, ${order.firstName}!` : STATUS_LABEL[order.status]}
            </h1>
            <p className="prose-serif mt-2 text-lg text-cream/90" aria-live="polite">
              {cancelled
                ? (order.cancelReason ?? "Contact us if you have questions.")
                : isTerminal(order.status)
                  ? STEP_COPY[order.status]
                  : `${STEP_COPY[order.status] ?? ""} Expected by about ${time(eta)}.`}
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1100px] gap-10 px-4 py-12 md:grid-cols-12 md:px-8">
        <section aria-labelledby="progress" className="md:col-span-7">
          <h2 id="progress" className="text-3xl">
            Progress
          </h2>
          {stale && <p className="mt-2 text-sm text-ink-soft">Having trouble refreshing. We&apos;ll keep trying.</p>}
          {!cancelled && (
            <ol className="relative mt-6 space-y-6 pl-1">
              <span aria-hidden className="absolute bottom-5 left-[1.2rem] top-5 w-1 rounded-full bg-cream-deep" />
              <span
                aria-hidden
                className="absolute left-[1.2rem] top-5 w-1 rounded-full bg-chilli transition-[height] duration-1000 ease-[cubic-bezier(0.25,1,0.5,1)]"
                style={{ height: `calc((100% - 2.5rem) * ${progress})` }}
              />
              {steps.map((s, i) => {
                const done = i <= current;
                const at = order.history.find((h) => h.status === s)?.at;
                return (
                  <li key={s} className="relative flex items-center gap-4" aria-current={i === current ? "step" : undefined}>
                    <span className="relative z-10 grid h-10 w-10 place-items-center rounded-full bg-cream">
                      <StepArt status={s} active={done} />
                    </span>
                    <span>
                      <span className={`block font-display text-xl font-bold ${done ? "" : "text-ink-soft"}`}>{STATUS_LABEL[s]}</span>
                      {at && <span className="text-sm text-ink-soft">{time(new Date(at))}</span>}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
          <p className="mt-8 text-sm text-ink-soft">
            {order.fulfilment === "delivery" ? `Delivering to ${order.areaLine ?? "your address"}.` : "Pick up from the kitchen counter."} {PAYMENT_LABEL[order.paymentStatus]}
            {order.paymentMethod === "cod" && order.paymentStatus === "pending" ? " (pay on delivery)" : ""}.
          </p>
          {token && (
            <p className="mt-2 text-sm text-ink-soft">Bookmark this page to check on your order. Anyone with this link can see its status.</p>
          )}
        </section>

        <section aria-labelledby="items" className="md:col-span-5">
          <h2 id="items" className="text-3xl">
            What you ordered
          </h2>
          <ul className="mt-4 divide-y-2 divide-dashed divide-charcoal/15">
            {order.items.map((i, n) => (
              <li key={n} className="flex gap-2 py-3">
                <DietMark veg={i.is_veg} className="mt-1" />
                <div className="flex-1">
                  <p className="font-semibold">
                    {i.quantity} × {i.name}
                  </p>
                  {i.modifiers.length > 0 && <p className="text-sm text-ink-soft">{i.modifiers.map((m) => m.name).join(", ")}</p>}
                </div>
                <span className="font-semibold">{formatPaise(i.line_total_paise)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-3 space-y-1 border-t-2 border-charcoal pt-3">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd>{formatPaise(order.subtotalPaise)}</dd>
            </div>
            {order.discountPaise > 0 && (
              <div className="flex justify-between">
                <dt>Discount{order.couponCode ? ` (${order.couponCode})` : ""}</dt>
                <dd>−{formatPaise(order.discountPaise)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt>Delivery</dt>
              <dd>{order.deliveryFeePaise ? formatPaise(order.deliveryFeePaise) : "Free"}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Taxes</dt>
              <dd>{formatPaise(order.taxPaise)}</dd>
            </div>
            <div className="flex justify-between font-display text-2xl font-bold">
              <dt>Total</dt>
              <dd>{formatPaise(order.totalPaise)}</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>
  );
}

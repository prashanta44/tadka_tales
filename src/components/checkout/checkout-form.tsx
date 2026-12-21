"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useState, useSyncExternalStore } from "react";

const noopSubscribe = () => () => {};
import { Bike, Loader2, Store } from "lucide-react";
import { cart, useCart } from "@/components/cart/cart-store";
import { CartSummary } from "@/components/cart/cart-drawer";
import { useQuote } from "@/components/cart/use-quote";
import { DietMark } from "@/components/food/dish-image";
import { Mascot } from "@/components/brand/mascot";
import { DemoPaySheet } from "@/components/checkout/demo-pay-sheet";
import { formatPaise } from "@/lib/money";

export interface SavedAddress {
  id: string;
  label: string;
  recipient_name: string;
  phone: string;
  line1: string;
  line2: string | null;
  landmark: string | null;
  city: string;
  pincode: string;
  is_default: boolean;
}

interface RazorpayInfo {
  keyId: string;
  orderId: string;
  amount: number;
  name: string;
  email: string | null;
  phone: string;
}

type PendingPayment = { orderNumber: string; token: string } & (
  | { razorpay: RazorpayInfo; demo?: undefined }
  | { demo: { paymentRef: string; amount: number }; razorpay?: undefined }
);

interface RazorpayCtor {
  new (opts: Record<string, unknown>): { open: () => void; on: (e: string, cb: (r: unknown) => void) => void };
}

const IDEMPOTENCY_KEY = "tt-checkout-key";

/**
 * One key per checkout attempt: reused on retries and double clicks for the same cart, replaced
 * when the cart changes, cleared after success.
 */
function idempotencyKey(cartFingerprint: string) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(IDEMPOTENCY_KEY) ?? "null") as { k: string; f: string } | null;
    if (saved && saved.f === cartFingerprint) return saved.k;
  } catch {
    // fall through to a new key
  }
  const k = crypto.randomUUID();
  sessionStorage.setItem(IDEMPOTENCY_KEY, JSON.stringify({ k, f: cartFingerprint }));
  return k;
}

function loadRazorpay(): Promise<RazorpayCtor> {
  const w = window as unknown as { Razorpay?: RazorpayCtor };
  if (w.Razorpay) return Promise.resolve(w.Razorpay);
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = "https://checkout.razorpay.com/v1/checkout.js";
    s.async = true;
    s.onload = () => (w.Razorpay ? resolve(w.Razorpay) : reject(new Error("Razorpay unavailable")));
    s.onerror = () => reject(new Error("Couldn't load the payment window."));
    document.head.appendChild(s);
  });
}

function Field({
  label,
  name,
  error,
  hint,
  ...rest
}: { label: string; name: string; error?: string; hint?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <input id={id} name={name} className="field" aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-e` : hint ? `${id}-h` : undefined} {...rest} />
      {hint && !error && (
        <p id={`${id}-h`} className="mt-1 text-sm text-ink-soft">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-e`} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function CheckoutForm({
  kitchen,
  options,
  signedIn,
  addresses,
  defaults,
  brandName,
}: {
  kitchen: { open: boolean; message: string };
  options: { pickup: boolean; cod: boolean; online: boolean; onlineTestMode: boolean; onlineDemo: boolean; onlineUnconfigured: boolean };
  signedIn: boolean;
  addresses: SavedAddress[];
  defaults: { name: string; phone: string; email: string };
  brandName: string;
}) {
  const router = useRouter();
  const state = useCart();
  // False during server render and hydration, true afterwards (the cart lives in localStorage).
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const def = addresses.find((a) => a.is_default) ?? addresses[0];
  const [addressId, setAddressId] = useState<string>(def?.id ?? "new");
  const [form, setForm] = useState({
    name: defaults.name || def?.recipient_name || "",
    phone: defaults.phone || def?.phone || "",
    email: defaults.email,
    line1: "",
    line2: "",
    landmark: "",
    city: "Bengaluru",
    pincode: state.pincode,
    instructions: "",
    saveAddress: false,
  });
  const [payment, setPayment] = useState<"cod" | "online">(options.online ? "online" : "cod");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<PendingPayment | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);


  const saved = addresses.find((a) => a.id === addressId);
  const pincode = state.fulfilment === "pickup" ? "" : saved ? saved.pincode : form.pincode;
  useEffect(() => {
    if (pincode.length === 6 && pincode !== state.pincode) cart.setPincode(pincode);
  }, [pincode, state.pincode]);

  const { quote, loading, error } = useQuote(state);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value }));

  if (hydrated && state.items.length === 0 && !pending) {
    return (
      <div className="mt-10 flex flex-col items-center py-16 text-center">
        <Mascot mood="sleepy" animation="bounce" className="h-36 w-28" />
        <p className="mt-4 font-display text-3xl font-bold">Nothing to check out yet</p>
        <Link href="/menu" className="btn btn-turmeric mt-6">
          Browse the menu
        </Link>
      </div>
    );
  }

  async function demoResult(info: PendingPayment, outcome: "success" | "failure") {
    const res = await fetch("/api/payments/demo/confirm", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ orderNumber: info.orderNumber, token: info.token, paymentRef: info.demo!.paymentRef, outcome }),
    }).catch(() => null);
    const json = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok && json.paid) return finish(info.orderNumber, info.token);
    setFormError(
      res?.ok
        ? "The payment didn't go through. No money was taken. You can try again or pick cash on delivery."
        : (json.error ?? "We couldn't confirm your payment. Please try again."),
    );
  }

  async function pay(info: PendingPayment) {
    setPending(info);
    if (info.demo) {
      setBusy(true);
      setDemoOpen(true);
      return;
    }
    try {
      const Razorpay = await loadRazorpay();
      const rzp = new Razorpay({
        key: info.razorpay.keyId,
        order_id: info.razorpay.orderId,
        amount: info.razorpay.amount,
        currency: "INR",
        name: brandName,
        description: `Order ${info.orderNumber}`,
        prefill: { name: info.razorpay.name, email: info.razorpay.email ?? undefined, contact: info.razorpay.phone },
        theme: { color: "#C93425" },
        handler: async (r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          setBusy(true);
          const res = await fetch("/api/payments/razorpay/verify", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ orderNumber: info.orderNumber, token: info.token, ...r }),
          });
          const json = await res.json().catch(() => ({}));
          if (res.ok && json.paid) finish(info.orderNumber, info.token);
          else {
            setBusy(false);
            setFormError(json.error ?? "We couldn't confirm your payment. If money was taken, it will be matched to your order automatically.");
          }
        },
        modal: { ondismiss: () => setBusy(false) },
      });
      rzp.on("payment.failed", () => {
        setBusy(false);
        setFormError("The payment didn't go through. No money was taken. You can try again or pick cash on delivery.");
      });
      rzp.open();
    } catch (e) {
      setBusy(false);
      setFormError((e as Error).message);
    }
  }

  function finish(orderNumber: string, token: string) {
    sessionStorage.removeItem(IDEMPOTENCY_KEY);
    cart.clear();
    router.push(`/orders/${orderNumber}?t=${encodeURIComponent(token)}&new=1`);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setErrors({});
    setFormError(null);

    const address =
      state.fulfilment === "pickup"
        ? undefined
        : saved
          ? { line1: saved.line1, line2: saved.line2 ?? "", landmark: saved.landmark ?? "", city: saved.city, pincode: saved.pincode }
          : { line1: form.line1, line2: form.line2, landmark: form.landmark, city: form.city, pincode: form.pincode };

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          idempotencyKey: idempotencyKey(JSON.stringify([state.items.map((i) => i.input), state.couponCode, state.fulfilment, payment])),
          lines: state.items.map((i) => i.input),
          couponCode: state.couponCode || undefined,
          fulfilment: state.fulfilment,
          paymentMethod: payment,
          name: form.name,
          phone: form.phone,
          email: form.email,
          address,
          instructions: form.instructions,
          saveAddress: signedIn && !saved && form.saveAddress,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setErrors(json.fields ?? {});
        setFormError(json.error ?? "We couldn't place your order. Please try again.");
        setBusy(false);
        // A rejected attempt (e.g. stale cart) should not pin future attempts to the same key.
        if (res.status === 409 || res.status === 400) sessionStorage.removeItem(IDEMPOTENCY_KEY);
        return;
      }
      const order = json.order as { orderNumber: string; token: string; paymentMethod: string; razorpay?: RazorpayInfo; demo?: { paymentRef: string; amount: number } };
      if (order.paymentMethod === "online" && order.razorpay) return pay({ orderNumber: order.orderNumber, token: order.token, razorpay: order.razorpay });
      if (order.paymentMethod === "online" && order.demo) return pay({ orderNumber: order.orderNumber, token: order.token, demo: order.demo });
      finish(order.orderNumber, order.token);
    } catch {
      setFormError("Couldn't reach the kitchen. Check your connection and try again. You won't be charged twice.");
      setBusy(false);
    }
  }

  const blocking = quote?.issues ?? [];
  const canSubmit = kitchen.open && quote && blocking.length === 0 && !loading && !busy;

  return (
    <form onSubmit={submit} noValidate className="mt-8 grid gap-10 lg:grid-cols-12">
      {demoOpen && pending?.demo && (
        <DemoPaySheet
          amountPaise={pending.demo.amount}
          orderNumber={pending.orderNumber}
          brandName={brandName}
          onResult={(outcome) => demoResult(pending, outcome)}
          onDismiss={() => {
            setDemoOpen(false);
            setBusy(false);
          }}
        />
      )}
      <div className="space-y-10 lg:col-span-7">
        {!kitchen.open && (
          <p className="rounded-2xl border-2 border-charcoal bg-turmeric p-4 font-semibold" role="alert">
            {kitchen.message}
          </p>
        )}

        <fieldset>
          <legend className="font-display text-3xl font-bold">How do you want it?</legend>
          <div className="mt-4 grid grid-cols-2 gap-3">
            {[
              { v: "delivery" as const, label: "Delivery", icon: Bike, disabled: false },
              { v: "pickup" as const, label: "Pickup", icon: Store, disabled: !options.pickup },
            ].map(({ v, label, icon: Icon, disabled }) => (
              <label
                key={v}
                className={`flex min-h-16 cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 font-bold ${
                  state.fulfilment === v ? "border-charcoal bg-turmeric" : "border-charcoal/25"
                } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
              >
                <input type="radio" name="fulfilment" className="sr-only" checked={state.fulfilment === v} disabled={disabled} onChange={() => cart.setFulfilment(v)} />
                <Icon className="h-6 w-6" aria-hidden />
                {label}
                {disabled && <span className="text-sm font-semibold">(not available)</span>}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="font-display text-3xl font-bold">Your details</legend>
          {!signedIn && (
            <p className="text-ink-soft">
              Ordering as a guest. <Link href="/login?next=/checkout" className="font-semibold text-charcoal underline">Sign in</Link> to use saved addresses.
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" name="name" autoComplete="name" required value={form.name} onChange={set("name")} error={errors.name} />
            <Field label="Mobile number" name="phone" type="tel" inputMode="tel" autoComplete="tel-national" required value={form.phone} onChange={set("phone")} error={errors.phone} hint="For delivery updates only." />
          </div>
          <Field label="Email (optional)" name="email" type="email" autoComplete="email" value={form.email} onChange={set("email")} error={errors.email} hint="We'll send your receipt and tracking link." />
        </fieldset>

        {state.fulfilment === "delivery" && (
          <fieldset className="space-y-4">
            <legend className="font-display text-3xl font-bold">Delivery address</legend>
            {addresses.length > 0 && (
              <div className="grid gap-2">
                {addresses.map((a) => (
                  <label key={a.id} className={`flex cursor-pointer gap-3 rounded-2xl border-2 p-4 ${addressId === a.id ? "border-charcoal bg-turmeric/40" : "border-charcoal/25"}`}>
                    <input type="radio" name="address" checked={addressId === a.id} onChange={() => setAddressId(a.id)} className="mt-1 h-5 w-5 accent-chilli" />
                    <span>
                      <span className="font-bold">{a.label}</span> · {a.recipient_name}
                      <span className="block text-sm text-ink-soft">
                        {[a.line1, a.line2, a.landmark, a.city, a.pincode].filter(Boolean).join(", ")}
                      </span>
                    </span>
                  </label>
                ))}
                <label className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 p-4 ${addressId === "new" ? "border-charcoal bg-turmeric/40" : "border-charcoal/25"}`}>
                  <input type="radio" name="address" checked={addressId === "new"} onChange={() => setAddressId("new")} className="h-5 w-5 accent-chilli" />
                  <span className="font-bold">A new address</span>
                </label>
              </div>
            )}
            {addressId === "new" && (
              <>
                <Field label="House, flat and street" name="line1" autoComplete="address-line1" required value={form.line1} onChange={set("line1")} error={errors["address.line1"] ?? errors.address} />
                <Field label="Area (optional)" name="line2" autoComplete="address-line2" value={form.line2} onChange={set("line2")} error={errors["address.line2"]} />
                <Field label="Landmark (optional)" name="landmark" value={form.landmark} onChange={set("landmark")} error={errors["address.landmark"]} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="City" name="city" autoComplete="address-level2" required value={form.city} onChange={set("city")} error={errors["address.city"]} />
                  <Field
                    label="PIN code"
                    name="pincode"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    maxLength={6}
                    required
                    value={form.pincode}
                    onChange={(e) => setForm((f) => ({ ...f, pincode: e.target.value.replace(/\D/g, "") }))}
                    error={errors["address.pincode"]}
                  />
                </div>
                {signedIn && (
                  <label className="flex items-center gap-2 font-semibold">
                    <input type="checkbox" checked={form.saveAddress} onChange={set("saveAddress")} className="h-5 w-5 accent-chilli" />
                    Save this address for next time
                  </label>
                )}
              </>
            )}
            <div>
              <label htmlFor="instructions" className="label">
                Delivery instructions (optional)
              </label>
              <textarea id="instructions" className="field min-h-20" maxLength={300} value={form.instructions} onChange={set("instructions")} placeholder="Ring the bell, leave with security…" />
            </div>
          </fieldset>
        )}

        <fieldset>
          <legend className="font-display text-3xl font-bold">Payment</legend>
          {errors.paymentMethod && <p className="field-error">{errors.paymentMethod}</p>}
          <div className="mt-4 grid gap-3">
            <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 ${payment === "online" ? "border-charcoal bg-turmeric/40" : "border-charcoal/25"} ${!options.online ? "cursor-not-allowed opacity-55" : ""}`}>
              <input type="radio" name="payment" className="mt-1 h-5 w-5 accent-chilli" checked={payment === "online"} disabled={!options.online} onChange={() => setPayment("online")} />
              <span>
                <span className="font-bold">Pay online</span>
                <span className="block text-sm text-ink-soft">{options.onlineDemo ? "UPI, cards and net banking." : "UPI, cards, net banking and wallets via Razorpay."}</span>
                {(options.onlineTestMode || options.onlineDemo) && (
                  <span className="mt-1 block text-sm font-bold text-chilli-deep">{options.onlineDemo ? "Demo checkout" : "Test mode"}: no real money is charged.</span>
                )}
                {options.onlineUnconfigured && <span className="mt-1 block text-sm font-bold">Online payment isn&apos;t set up yet.</span>}
              </span>
            </label>
            <label className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 p-4 ${payment === "cod" ? "border-charcoal bg-turmeric/40" : "border-charcoal/25"} ${!options.cod ? "cursor-not-allowed opacity-55" : ""}`}>
              <input type="radio" name="payment" className="mt-1 h-5 w-5 accent-chilli" checked={payment === "cod"} disabled={!options.cod} onChange={() => setPayment("cod")} />
              <span>
                <span className="font-bold">{state.fulfilment === "pickup" ? "Pay at pickup" : "Cash on delivery"}</span>
                <span className="block text-sm text-ink-soft">Cash or UPI when your food arrives.</span>
              </span>
            </label>
          </div>
        </fieldset>
      </div>

      <aside className="lg:col-span-5">
        <div className="sticky top-24 overflow-hidden rounded-[1.5rem] border-2 border-charcoal">
          <h2 className="border-b-2 border-charcoal bg-cream px-5 py-4 text-2xl">Order summary</h2>
          <ul className="max-h-72 divide-y divide-charcoal/10 overflow-y-auto bg-cream px-5">
            {state.items.map((item, index) => {
              const priced = quote?.lines.find((l) => l.index === index);
              return (
                <li key={item.id} className="flex gap-2 py-3">
                  <DietMark veg={item.display.isVeg} className="mt-1" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">
                      {item.input.quantity} × {item.display.name}
                    </p>
                    {item.display.summary && <p className="text-sm text-ink-soft">{item.display.summary}</p>}
                  </div>
                  <span className="font-semibold">{priced ? formatPaise(priced.line_total_paise) : "…"}</span>
                </li>
              );
            })}
          </ul>
          <CartSummary quote={quote} loading={loading} error={error} />
          <div className="bg-cream px-5 py-4">
            {quote?.issues.map((i) => (
              <p key={i.code + (i.lineIndex ?? "")} className="field-error mb-2 mt-0">
                {i.message}
              </p>
            ))}
            {formError && (
              <p className="field-error mb-3 mt-0" role="alert">
                {formError}
              </p>
            )}
            {pending && !busy ? (
              <button type="button" className="btn btn-chilli w-full" onClick={() => pay(pending)}>
                Try paying again
              </button>
            ) : (
              <button type="submit" className="btn btn-chilli w-full text-lg" disabled={!canSubmit}>
                {busy ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Placing your order…
                  </>
                ) : quote ? (
                  `${payment === "online" ? "Pay" : "Place order"} · ${formatPaise(quote.total_paise)}`
                ) : (
                  "Place order"
                )}
              </button>
            )}
            {quote && <p className="mt-2 text-center text-sm text-ink-soft">Ready in about {quote.eta_minutes} minutes</p>}
            <p className="mt-2 text-center text-xs text-ink-soft">
              By placing this order you agree to our <Link href="/legal/terms" className="underline">terms</Link> and{" "}
              <Link href="/legal/refunds" className="underline">refund policy</Link>.
            </p>
          </div>
        </div>
      </aside>
    </form>
  );
}

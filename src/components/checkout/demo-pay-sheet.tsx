"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CreditCard, Landmark, Loader2, ShieldCheck, Smartphone, X } from "lucide-react";
import { formatPaise } from "@/lib/money";

type Method = "upi" | "card" | "netbanking";

const METHODS: { v: Method; label: string; icon: typeof CreditCard }[] = [
  { v: "upi", label: "UPI", icon: Smartphone },
  { v: "card", label: "Card", icon: CreditCard },
  { v: "netbanking", label: "Net banking", icon: Landmark },
];

const BANKS = ["State Bank of India", "HDFC Bank", "ICICI Bank", "Axis Bank", "Kotak Mahindra Bank"];

/**
 * Simulated checkout shown when online payment runs in demo mode. Nothing typed here leaves the
 * browser: only "success" or "failure" is sent to the server.
 */
export function DemoPaySheet({
  amountPaise,
  orderNumber,
  brandName,
  onResult,
  onDismiss,
}: {
  amountPaise: number;
  orderNumber: string;
  brandName: string;
  onResult: (outcome: "success" | "failure") => Promise<void>;
  onDismiss: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [method, setMethod] = useState<Method>("upi");
  const [upi, setUpi] = useState("success@demo");
  const [card, setCard] = useState({ number: "4111 1111 1111 1111", expiry: "12/30", cvv: "123", name: "" });
  const [bank, setBank] = useState(BANKS[0]);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    d.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  function validate() {
    if (method === "upi" && !/^[\w.-]{2,}@[a-z]{2,}$/i.test(upi.trim())) return "Enter a UPI ID like name@bank.";
    if (method === "card") {
      if (card.number.replace(/\s/g, "").length !== 16) return "Enter the 16-digit card number.";
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(card.expiry)) return "Enter the expiry as MM/YY.";
      if (!/^\d{3}$/.test(card.cvv)) return "Enter the 3-digit CVV.";
    }
    return null;
  }

  async function run(outcome: "success" | "failure") {
    if (processing) return;
    const problem = outcome === "success" ? validate() : null;
    if (problem) return setError(problem);
    setError(null);
    setProcessing(true);
    // A short pause so the flow feels like a real gateway round trip.
    await new Promise((r) => setTimeout(r, 1200));
    await onResult(outcome);
    setProcessing(false);
    ref.current?.close();
  }

  const fmtCard = (v: string) =>
    v
      .replace(/\D/g, "")
      .slice(0, 16)
      .replace(/(.{4})/g, "$1 ")
      .trim();

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onDismiss}
      onCancel={(e) => processing && e.preventDefault()}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-y-auto rounded-t-[2rem] border-2 border-b-0 border-charcoal bg-cream p-0 text-charcoal backdrop:bg-charcoal/60 md:m-auto md:max-w-md md:rounded-[2rem] md:border-b-2 open:animate-[sheet-in_320ms_cubic-bezier(0.25,1,0.5,1)]"
    >
      <div className="flex items-start justify-between gap-3 border-b-2 border-charcoal bg-turmeric px-5 py-4">
        <div>
          <p className="text-sm font-semibold">{brandName} · Order {orderNumber}</p>
          <h2 id={titleId} className="font-display text-3xl font-bold">
            Pay {formatPaise(amountPaise)}
          </h2>
        </div>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          disabled={processing}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-charcoal bg-cream disabled:opacity-50"
          aria-label="Close payment"
        >
          <X className="h-5 w-5" aria-hidden />
        </button>
      </div>

      <p className="border-b-2 border-charcoal bg-charcoal px-5 py-2 text-sm font-semibold text-cream" role="note">
        Demo checkout: no real money moves. Use any details below.
      </p>

      <div className="space-y-5 px-5 py-5">
        <div role="tablist" aria-label="Payment method" className="grid grid-cols-3 gap-2">
          {METHODS.map(({ v, label, icon: Icon }) => (
            <button
              key={v}
              type="button"
              role="tab"
              aria-selected={method === v}
              onClick={() => {
                setMethod(v);
                setError(null);
              }}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl border-2 px-2 text-sm font-bold ${
                method === v ? "border-charcoal bg-turmeric" : "border-charcoal/25"
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden />
              {label}
            </button>
          ))}
        </div>

        <div role="tabpanel" className="space-y-4">
          {method === "upi" && (
            <div>
              <label htmlFor="demo-upi" className="label">
                UPI ID
              </label>
              <input id="demo-upi" className="field" value={upi} onChange={(e) => setUpi(e.target.value)} autoComplete="off" spellCheck={false} />
              <p className="mt-1 text-sm text-ink-soft">You&apos;d normally approve this in your UPI app.</p>
            </div>
          )}
          {method === "card" && (
            <>
              <div>
                <label htmlFor="demo-card" className="label">
                  Card number
                </label>
                <input id="demo-card" className="field tabular-nums" inputMode="numeric" autoComplete="off" value={card.number} onChange={(e) => setCard((c) => ({ ...c, number: fmtCard(e.target.value) }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="demo-exp" className="label">
                    Expiry (MM/YY)
                  </label>
                  <input id="demo-exp" className="field tabular-nums" inputMode="numeric" autoComplete="off" maxLength={5} value={card.expiry} onChange={(e) => setCard((c) => ({ ...c, expiry: e.target.value }))} />
                </div>
                <div>
                  <label htmlFor="demo-cvv" className="label">
                    CVV
                  </label>
                  <input id="demo-cvv" className="field tabular-nums" inputMode="numeric" autoComplete="off" maxLength={3} value={card.cvv} onChange={(e) => setCard((c) => ({ ...c, cvv: e.target.value.replace(/\D/g, "") }))} />
                </div>
              </div>
            </>
          )}
          {method === "netbanking" && (
            <div>
              <label htmlFor="demo-bank" className="label">
                Your bank
              </label>
              <select id="demo-bank" className="field" value={bank} onChange={(e) => setBank(e.target.value)}>
                {BANKS.map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </select>
            </div>
          )}
        </div>

        {error && (
          <p className="field-error mt-0" role="alert">
            {error}
          </p>
        )}

        <button type="button" className="btn btn-chilli w-full text-lg" onClick={() => run("success")} disabled={processing}>
          {processing ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Processing…
            </>
          ) : (
            `Pay ${formatPaise(amountPaise)}`
          )}
        </button>
        <button type="button" className="w-full text-center text-sm font-semibold underline disabled:opacity-50" onClick={() => run("failure")} disabled={processing}>
          Simulate a failed payment
        </button>
        <p className="flex items-center justify-center gap-1.5 text-xs text-ink-soft">
          <ShieldCheck className="h-4 w-4" aria-hidden /> Card and UPI details never leave this page.
        </p>
      </div>
    </dialog>
  );
}

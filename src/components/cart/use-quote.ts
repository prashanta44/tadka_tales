"use client";

import { useEffect, useRef, useState } from "react";
import type { Quote } from "@/lib/pricing";
import type { CartState } from "./cart-store";

export interface QuoteState {
  quote: Quote | null;
  loading: boolean;
  error: string | null;
}

/** Asks the server to price the cart whenever it changes (debounced). */
export function useQuote(s: CartState, enabled = true): QuoteState {
  // `forBody` records which request the result answers, so "loading" is derived, not stored.
  const [result, setResult] = useState<{ forBody: string | null; quote: Quote | null; error: string | null }>({ forBody: null, quote: null, error: null });
  const seq = useRef(0);
  const body = JSON.stringify({
    lines: s.items.map((i) => i.input),
    couponCode: s.couponCode || undefined,
    fulfilment: s.fulfilment,
    pincode: s.pincode.length === 6 ? s.pincode : undefined,
  });

  useEffect(() => {
    if (!enabled || s.items.length === 0) return;
    const id = ++seq.current;
    const controller = new AbortController();
    const t = setTimeout(async () => {
      try {
        const res = await fetch("/api/quote", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body,
          signal: controller.signal,
        });
        const json = await res.json();
        if (id !== seq.current) return;
        if (!res.ok) setResult({ forBody: body, quote: null, error: json.error ?? "Couldn't price your cart." });
        else setResult({ forBody: body, quote: json.quote as Quote, error: null });
      } catch (e) {
        if ((e as Error).name !== "AbortError" && id === seq.current) {
          setResult({ forBody: body, quote: null, error: "Couldn't reach the kitchen. Check your connection." });
        }
      }
    }, 250);
    return () => {
      clearTimeout(t);
      controller.abort();
    };
    // body captures every input that affects the price.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [body, enabled]);

  if (s.items.length === 0) return { quote: null, loading: false, error: null };
  return { quote: result.quote, error: result.error, loading: enabled && result.forBody !== body };
}

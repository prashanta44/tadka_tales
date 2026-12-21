"use client";

import { useState } from "react";
import { cart } from "@/components/cart/cart-store";

export function CopyCode({ code }: { code: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="font-display text-2xl font-extrabold tracking-wide">{code}</span>
      <button
        type="button"
        className="btn btn-cream btn-sm"
        onClick={() => {
          cart.setCoupon(code);
          setDone(true);
          setTimeout(() => setDone(false), 2000);
        }}
      >
        <span aria-live="polite">{done ? "Added to cart" : "Use this code"}</span>
      </button>
    </div>
  );
}

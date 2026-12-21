"use client";

import { useActionState } from "react";
import { lookupOrder, type LookupState } from "./actions";

export function TrackForm() {
  const [state, action, pending] = useActionState<LookupState, FormData>(lookupOrder, {});
  return (
    <>
      <form action={action} className="mt-8 space-y-4">
        <div>
          <label htmlFor="orderNumber" className="label">
            Order number
          </label>
          <input id="orderNumber" name="orderNumber" className="field uppercase" placeholder="TT1001" required autoComplete="off" />
        </div>
        <div>
          <label htmlFor="phone" className="label">
            Mobile number
          </label>
          <input id="phone" name="phone" type="tel" inputMode="tel" className="field" required autoComplete="tel-national" />
        </div>
        {state.error && (
          <p className="field-error" role="alert">
            {state.error}
          </p>
        )}
        <button className="btn btn-chilli w-full" disabled={pending}>
          {pending ? "Looking…" : "Find my order"}
        </button>
      </form>
      {state.result && (
        <div className="mt-8 rounded-[1.5rem] border-2 border-charcoal bg-turmeric p-6" role="status">
          <p className="font-semibold">Order {state.result.orderNumber}</p>
          <p className="mt-1 font-display text-4xl font-extrabold">{state.result.status}</p>
          <p className="mt-1">Placed {state.result.placedAt}</p>
        </div>
      )}
    </>
  );
}

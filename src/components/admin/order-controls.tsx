"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { nextStatuses, STATUS_ACTION } from "@/lib/order-status";
import { setOrderStatus } from "@/app/admin/(panel)/orders/actions";
import type { Fulfilment, OrderStatus } from "@/types/domain";
import { SubmitButton } from "./form-bits";
import { inputCls } from "./ui";

/** Status buttons. Only transitions the database allows are offered; the database re-checks. */
export function OrderStatusButtons({ orderId, status, fulfilment, compact }: { orderId: string; status: OrderStatus; fulfilment: Fulfilment; compact?: boolean }) {
  const [state, action] = useActionState(setOrderStatus, {});
  const [cancelling, setCancelling] = useState(false);
  const options = nextStatuses(status, fulfilment);
  const forward = options.filter((s) => s !== "cancelled");
  const canCancel = options.includes("cancelled");
  if (!options.length) return null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {forward.map((to, i) => (
          <form key={to} action={action}>
            <input type="hidden" name="orderId" value={orderId} />
            <input type="hidden" name="to" value={to} />
            <SubmitButton variant={i === 0 ? "primary" : "secondary"} pendingText="Updating…">
              {STATUS_ACTION[to]}
            </SubmitButton>
          </form>
        ))}
        {canCancel && !cancelling && (
          <button type="button" className="rounded-md px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50" onClick={() => setCancelling(true)}>
            {compact ? "Cancel" : "Cancel order"}
          </button>
        )}
      </div>
      {cancelling && (
        <form
          action={action}
          className="flex flex-wrap items-end gap-2 rounded-md border border-red-200 bg-red-50 p-2"
          onSubmit={(e) => {
            if (!window.confirm("Cancel this order? The customer will see it as cancelled.")) e.preventDefault();
          }}
        >
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="to" value="cancelled" />
          <label className="min-w-48 flex-1 text-xs font-medium">
            Reason (shown to the customer)
            <input name="note" required maxLength={300} className={`${inputCls} mt-1`} placeholder="e.g. Item ran out" />
          </label>
          <SubmitButton variant="danger" pendingText="Cancelling…">
            Confirm cancel
          </SubmitButton>
          <button type="button" className="px-2 py-2 text-sm underline" onClick={() => setCancelling(false)}>
            Keep order
          </button>
        </form>
      )}
      {state.error && (
        <p role="alert" className="text-xs font-semibold text-red-700">
          {state.error}
        </p>
      )}
    </div>
  );
}

/** Refreshes server-rendered data on an interval while the tab is visible. */
export function AutoRefresh({ seconds = 20 }: { seconds?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds]);
  return null;
}

export function PrintButton() {
  return (
    <button type="button" onClick={() => window.print()} className="rounded-md border border-neutral-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-neutral-50 print:hidden">
      Print kitchen ticket
    </button>
  );
}

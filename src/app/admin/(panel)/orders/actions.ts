"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { adminAction, check, str, type ActionResult } from "@/lib/admin/action";
import { createServiceClient } from "@/lib/supabase/server";
import { DEMO_PREFIX, isDemoId, refundRazorpayPayment, razorpayConfigured } from "@/lib/payments/razorpay";

const STATUSES = ["placed", "confirmed", "preparing", "ready", "out_for_delivery", "delivered", "collected", "cancelled"] as const;

export async function setOrderStatus(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("staff", async ({ db }) => {
    const id = z.uuid().parse(fd.get("orderId"));
    const to = z.enum(STATUSES).parse(fd.get("to"));
    const note = str(fd, "note").slice(0, 300) || null;
    if (to === "cancelled" && !note) return { error: "Add a short reason before cancelling.", fields: { note: "Required to cancel" } };
    // The database function checks the role, the allowed transition and payment state, and writes history and audit.
    check(await db.rpc("admin_set_order_status", { p_order_id: id, p_to: to, p_note: note }));
    revalidatePath("/admin/orders");
    revalidatePath("/admin");
    return { ok: true, message: "Status updated." };
  });
}

export async function saveOrderNotes(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("staff", async ({ db }) => {
    const id = z.uuid().parse(fd.get("orderId"));
    const values = z
      .object({
        internal_notes: z.string().max(2000),
        prep_minutes: z.coerce.number().int().min(1).max(240),
        eta_minutes: z.coerce.number().int().min(1).max(360),
      })
      .parse({ internal_notes: str(fd, "internalNotes"), prep_minutes: fd.get("prepMinutes"), eta_minutes: fd.get("etaMinutes") });
    // Column grant: staff can only change these three fields on orders.
    check(await db.from("orders").update({ ...values, internal_notes: values.internal_notes || null }).eq("id", id));
    revalidatePath(`/admin/orders/${id}`);
    return { ok: true };
  });
}

export async function refundOrder(_prev: ActionResult, fd: FormData): Promise<ActionResult> {
  return adminAction("admin", async ({ db, user }) => {
    const id = z.uuid().parse(fd.get("orderId"));
    const order = check(await db.from("orders").select("id, order_number, status, payment_status, payment_method, total_paise").eq("id", id).single());
    if (order.payment_method !== "online" || order.payment_status !== "paid") return { error: "Only paid online orders can be refunded." };
    if (order.status !== "cancelled") return { error: "Cancel the order first, then refund it." };
    const payment = check(
      await db.from("payments").select("id, provider_payment_id, amount_paise, provider_refund_id").eq("order_id", id).eq("status", "paid").maybeSingle(),
    );
    if (!payment?.provider_payment_id) return { error: "No captured payment found for this order." };
    if (payment.provider_refund_id) return { error: "A refund has already been issued." };

    // Demo payments never touched a gateway, so their refund is simulated too.
    const demo = isDemoId(payment.provider_payment_id);
    if (!demo && !razorpayConfigured()) return { error: "Online payments aren't configured, so refunds can't be issued here." };
    // Idempotency key per payment, so a double-click can't refund twice.
    const refund = demo
      ? { id: `${DEMO_PREFIX}rfnd_${payment.id.replace(/-/g, "").slice(0, 14)}`, status: "processed" }
      : await refundRazorpayPayment(payment.provider_payment_id, payment.amount_paise, `refund-${payment.id}`);

    // Payment status isn't writable by the API roles, so record the refund with the service role
    // (the admin check above has already run) and leave an audit trail.
    const svc = createServiceClient();
    await svc.from("payments").update({ status: "refunded", provider_refund_id: refund.id }).eq("id", payment.id);
    await svc.from("orders").update({ payment_status: "refunded" }).eq("id", id);
    await svc.from("audit_logs").insert({
      actor_id: user.id,
      action: "refund",
      entity: "orders",
      entity_id: order.order_number,
      changes: { amount_paise: payment.amount_paise, refund_id: refund.id, refund_status: refund.status },
    });
    revalidatePath(`/admin/orders/${id}`);
    return { ok: true, message: demo ? "Demo refund recorded. No real money was involved." : "Refund requested. Razorpay usually settles it in 5–7 working days." };
  });
}

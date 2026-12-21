import { NextResponse } from "next/server";
import { createServiceClient } from "@/lib/supabase/server";
import { verifyWebhookSignature } from "@/lib/payments/razorpay";

interface RazorpayEvent {
  event: string;
  payload: {
    payment?: { entity: { id: string; order_id: string; amount: number; status: string; error_description?: string } };
    refund?: { entity: { id: string; payment_id: string; amount: number; status: string } };
  };
}

/**
 * Razorpay webhook. Verifies the signature over the raw body, de-duplicates by event id,
 * and records payment results idempotently.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  if (!verifyWebhookSignature(raw, signature)) return NextResponse.json({ error: "Bad signature" }, { status: 401 });

  const eventId = request.headers.get("x-razorpay-event-id");
  let event: RazorpayEvent;
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Bad payload" }, { status: 400 });
  }

  const db = createServiceClient();
  if (eventId) {
    const { error } = await db.from("payment_events").insert({ event_id: eventId, event_type: event.event });
    if (error?.code === "23505") return NextResponse.json({ ok: true, duplicate: true });
  }

  const payment = event.payload.payment?.entity;
  if ((event.event === "payment.captured" || event.event === "payment.failed") && payment) {
    const { data: row } = await db
      .from("payments")
      .select("order_id, amount_paise")
      .eq("provider_order_id", payment.order_id)
      .maybeSingle();
    if (row) {
      const paid = event.event === "payment.captured" && payment.amount === row.amount_paise;
      await db.rpc("record_payment", {
        p_order_id: row.order_id,
        p_provider_order_id: payment.order_id,
        p_provider_payment_id: payment.id,
        p_status: paid ? "paid" : "failed",
        p_reason: paid ? null : (payment.error_description ?? "Payment failed"),
      });
    }
  }

  const refund = event.payload.refund?.entity;
  if (event.event === "refund.processed" && refund) {
    const { data: row } = await db.from("payments").select("order_id").eq("provider_payment_id", refund.payment_id).maybeSingle();
    if (row) {
      await db.from("payments").update({ status: "refunded", provider_refund_id: refund.id }).eq("provider_payment_id", refund.payment_id);
      await db.from("orders").update({ payment_status: "refunded" }).eq("id", row.order_id);
    }
  }

  return NextResponse.json({ ok: true });
}

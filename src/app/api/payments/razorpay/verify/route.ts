import { NextResponse } from "next/server";
import { after } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { fetchRazorpayPayment, razorpayConfigured, verifyCheckoutSignature } from "@/lib/payments/razorpay";
import { verifyAccessToken } from "@/lib/tokens";
import { sendOrderNotifications } from "@/lib/notify";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.strictObject({
  orderNumber: z.string().regex(/^TT\d{4,10}$/),
  token: z.string().min(20).max(100),
  razorpay_order_id: z.string().min(5).max(64),
  razorpay_payment_id: z.string().min(5).max(64),
  razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/),
});

/** Called by the browser after Razorpay Checkout succeeds. The webhook is the backup path. */
export async function POST(request: Request) {
  if (!razorpayConfigured()) return NextResponse.json({ error: "Online payments are not configured." }, { status: 503 });
  if (!(await rateLimit("pay-verify", await clientIp(), 20, 600))) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid payment response." }, { status: 400 });
  const p = parsed.data;

  if (!verifyCheckoutSignature(p.razorpay_order_id, p.razorpay_payment_id, p.razorpay_signature)) {
    return NextResponse.json({ error: "Payment signature did not match." }, { status: 400 });
  }

  const db = createServiceClient();
  const { data: order } = await db
    .from("orders")
    .select("id, access_token_hash, total_paise, payments!inner(provider_order_id)")
    .eq("order_number", p.orderNumber)
    .eq("payments.provider_order_id", p.razorpay_order_id)
    .maybeSingle();
  if (!order || !verifyAccessToken(p.token, order.access_token_hash)) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  // Confirm the amount and state with Razorpay rather than trusting the browser.
  const payment = await fetchRazorpayPayment(p.razorpay_payment_id);
  const ok = payment.order_id === p.razorpay_order_id && payment.amount === order.total_paise && ["captured", "authorized"].includes(payment.status);
  const { data: result, error } = await db.rpc("record_payment", {
    p_order_id: order.id,
    p_provider_order_id: p.razorpay_order_id,
    p_provider_payment_id: p.razorpay_payment_id,
    p_status: ok ? "paid" : "failed",
    p_reason: ok ? null : `Unexpected payment state: ${payment.status}`,
  });
  if (error) return NextResponse.json({ error: "Couldn't record the payment. It will be reconciled automatically." }, { status: 500 });

  if (ok && (result as { changed: boolean }).changed) after(() => sendOrderNotifications(order.id, p.token));
  return NextResponse.json({ paid: ok });
}

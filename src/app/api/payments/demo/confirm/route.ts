import { randomUUID } from "node:crypto";
import { NextResponse, after } from "next/server";
import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { DEMO_PREFIX, onlinePaymentMode } from "@/lib/payments/razorpay";
import { verifyAccessToken } from "@/lib/tokens";
import { sendOrderNotifications } from "@/lib/notify";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.strictObject({
  orderNumber: z.string().regex(/^TT\d{4,10}$/),
  token: z.string().min(20).max(100),
  paymentRef: z.string().regex(/^demo_order_[a-z0-9]{6,32}$/),
  outcome: z.enum(["success", "failure"]),
});

/**
 * Simulated payment result from the demo checkout sheet. Only active when Razorpay keys are
 * absent and DEMO_PAYMENTS=true, so it can never mark a real order as paid.
 */
export async function POST(request: Request) {
  if (onlinePaymentMode() !== "demo") return NextResponse.json({ error: "Demo payments are off." }, { status: 404 });
  const origin = request.headers.get("origin");
  if (origin && new URL(origin).host !== request.headers.get("host")) {
    return NextResponse.json({ error: "Cross-site request refused." }, { status: 403 });
  }
  if (!(await rateLimit("pay-verify", await clientIp(), 20, 600))) {
    return NextResponse.json({ error: "Too many requests." }, { status: 429 });
  }
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid payment response." }, { status: 400 });
  const p = parsed.data;

  const db = createServiceClient();
  const { data: order } = await db
    .from("orders")
    .select("id, access_token_hash, payments!inner(provider_order_id)")
    .eq("order_number", p.orderNumber)
    .eq("payments.provider_order_id", p.paymentRef)
    .maybeSingle();
  if (!order || !verifyAccessToken(p.token, order.access_token_hash)) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  const ok = p.outcome === "success";
  const { data: result, error } = await db.rpc("record_payment", {
    p_order_id: order.id,
    p_provider_order_id: p.paymentRef,
    p_provider_payment_id: ok ? `${DEMO_PREFIX}pay_${randomUUID().replace(/-/g, "").slice(0, 14)}` : null,
    p_status: ok ? "paid" : "failed",
    p_reason: ok ? null : "Demo payment declined (simulated).",
  });
  if (error) return NextResponse.json({ error: "Couldn't record the payment." }, { status: 500 });

  if (ok && (result as { changed: boolean }).changed) after(() => sendOrderNotifications(order.id, p.token));
  return NextResponse.json({ paid: ok });
}

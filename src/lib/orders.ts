import "server-only";
import { createHmac, randomUUID } from "node:crypto";
import { after } from "next/server";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { getSettings } from "@/lib/data/site";
import { kitchenState } from "@/lib/hours";
import { buildServerQuote } from "@/lib/quote-server";
import { isOrderable } from "@/lib/pricing";
import { hashAccessToken } from "@/lib/tokens";
import { serverEnv } from "@/lib/env";
import { DEMO_PREFIX, createRazorpayOrder, onlinePaymentMode } from "@/lib/payments/razorpay";
import { sendOrderNotifications } from "@/lib/notify";
import type { CheckoutInput } from "@/lib/validation";

export class CheckoutError extends Error {
  constructor(
    message: string,
    public status = 400,
    public field?: string,
  ) {
    super(message);
  }
}

/**
 * The guest access token is derived from the client's secret idempotency key, so a retried
 * submission gets back the same order and the same token. Only its HMAC is stored.
 */
function deriveAccessToken(idempotencyKey: string) {
  return createHmac("sha256", serverEnv.orderTokenSecret).update(`order-access:${idempotencyKey}`).digest("base64url");
}

export interface PlacedOrder {
  orderNumber: string;
  token: string;
  totalPaise: number;
  paymentMethod: "cod" | "online";
  razorpay?: { keyId: string; orderId: string; amount: number; name: string; email: string | null; phone: string };
  /** Set instead of razorpay when the simulated checkout is on. */
  demo?: { paymentRef: string; amount: number };
}

const COUPON_ERRORS: Record<string, string> = {
  COUPON_INVALID: "That coupon is no longer valid. Remove it to continue.",
  COUPON_EXHAUSTED: "That coupon has just run out. Remove it to continue.",
  COUPON_CUSTOMER_LIMIT: "You've already used that coupon. Remove it to continue.",
};

export async function placeOrder(input: CheckoutInput): Promise<PlacedOrder> {
  const [settings, user] = await Promise.all([getSettings(), getSessionUser()]);
  const state = kitchenState(settings.hours, settings.ordering);
  if (!state.open) throw new CheckoutError(state.message, 409);

  if (input.paymentMethod === "cod" && !settings.ordering.cod_enabled) throw new CheckoutError("Cash on delivery isn't available right now.", 400, "paymentMethod");
  const mode = onlinePaymentMode();
  if (input.paymentMethod === "online" && (!settings.ordering.online_enabled || mode === "off")) {
    throw new CheckoutError("Online payment isn't available right now. Choose cash on delivery.", 400, "paymentMethod");
  }

  if (user) {
    const { data: profile } = await (await createClient()).from("profiles").select("status").eq("id", user.id).maybeSingle();
    if (profile?.status === "suspended") throw new CheckoutError("This account can't place orders. Contact us for help.", 403);
  }

  // Price everything again on the server from database rows.
  const quote = await buildServerQuote({
    lines: input.lines,
    couponCode: input.couponCode,
    fulfilment: input.fulfilment,
    pincode: input.fulfilment === "delivery" ? input.address?.pincode : undefined,
  });
  if (!isOrderable(quote)) throw new CheckoutError(quote.issues[0]?.message ?? "Your cart can't be ordered as it is.", 409);
  if (input.couponCode && !quote.coupon?.applied) throw new CheckoutError(quote.coupon?.message ?? "That coupon can't be used.", 409, "couponCode");

  const token = deriveAccessToken(input.idempotencyKey);
  const payload = {
    idempotency_key: input.idempotencyKey,
    access_token_hash: hashAccessToken(token),
    user_id: user?.id ?? null,
    payment_method: input.paymentMethod,
    fulfilment: input.fulfilment,
    customer_name: input.name,
    customer_phone: input.phone,
    customer_email: input.email || null,
    address: input.fulfilment === "delivery" ? input.address : null,
    delivery_instructions: input.instructions || null,
    subtotal_paise: quote.subtotal_paise,
    discount_paise: quote.discount_paise,
    delivery_fee_paise: quote.delivery_fee_paise,
    tax_paise: quote.tax_paise,
    total_paise: quote.total_paise,
    coupon_id: quote.coupon?.applied ? quote.coupon.coupon_id : null,
    coupon_code: quote.coupon?.applied ? quote.coupon.code : null,
    prep_minutes: quote.prep_minutes,
    eta_minutes: quote.eta_minutes,
    items: quote.lines.map((l) => ({
      product_id: l.product_id,
      combo_id: l.combo_id,
      name: l.name,
      is_veg: l.is_veg,
      unit_price_paise: l.unit_price_paise,
      quantity: l.quantity,
      modifiers: l.modifiers,
      notes: l.notes,
      line_total_paise: l.line_total_paise,
      category_name: l.category_name,
    })),
  };

  const service = createServiceClient();
  const { data, error } = await service.rpc("create_order", { p: payload });
  if (error) {
    const known = Object.keys(COUPON_ERRORS).find((k) => error.message.includes(k));
    if (known) throw new CheckoutError(COUPON_ERRORS[known], 409, "couponCode");
    console.error("create_order failed", error.code);
    throw new CheckoutError("We couldn't place your order. Nothing was charged. Please try again.", 500);
  }
  const result = data as { order_id: string; order_number: string; created: boolean };

  // Read back the stored totals: on a duplicate submission they come from the original order.
  const { data: order } = await service
    .from("orders")
    .select("id, total_paise, payment_method, payment_status")
    .eq("id", result.order_id)
    .single();
  if (!order) throw new CheckoutError("We couldn't place your order. Please try again.", 500);

  if (input.saveAddress && user && input.address && result.created) {
    after(async () => {
      const db = await createClient();
      await db.from("addresses").insert({
        user_id: user.id,
        label: "Home",
        recipient_name: input.name,
        phone: input.phone,
        line1: input.address!.line1,
        line2: input.address!.line2 || null,
        landmark: input.address!.landmark || null,
        city: input.address!.city,
        pincode: input.address!.pincode,
      });
    });
  }

  const placed: PlacedOrder = {
    orderNumber: result.order_number,
    token,
    totalPaise: order.total_paise,
    paymentMethod: order.payment_method,
  };

  if (order.payment_method === "online" && order.payment_status !== "paid") {
    if (mode === "demo") placed.demo = { paymentRef: await ensureDemoPaymentRef(order.id), amount: order.total_paise };
    else placed.razorpay = await ensureRazorpayOrder(order.id, result.order_number, order.total_paise, input);
  }

  if (result.created && order.payment_method === "cod") {
    after(() => sendOrderNotifications(order.id, token));
  }
  return placed;
}

/** Demo mode stand-in for a Razorpay order id, stored on the same payments row; re-used on retries. */
async function ensureDemoPaymentRef(orderId: string) {
  const service = createServiceClient();
  const { data: payment } = await service
    .from("payments")
    .select("id, provider_order_id")
    .eq("order_id", orderId)
    .eq("provider", "razorpay")
    .order("created_at", { ascending: false })
    .limit(1)
    .single();
  if (payment?.provider_order_id) return payment.provider_order_id;
  const ref = `${DEMO_PREFIX}order_${randomUUID().replace(/-/g, "").slice(0, 14)}`;
  await service.from("payments").update({ provider_order_id: ref }).eq("id", payment!.id);
  return ref;
}

/** One Razorpay order per our order; re-used on retries. */
export async function ensureRazorpayOrder(
  orderId: string,
  orderNumber: string,
  amountPaise: number,
  customer: { name: string; email?: string; phone: string },
) {
  const service = createServiceClient();
  const { data: payment } = await service
    .from("payments")
    .select("id, provider_order_id")
    .eq("order_id", orderId)
    .eq("provider", "razorpay")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  let providerOrderId = payment?.provider_order_id ?? null;
  if (!providerOrderId) {
    const rzp = await createRazorpayOrder({ amountPaise, receipt: orderNumber, orderId });
    providerOrderId = rzp.id;
    await service.from("payments").update({ provider_order_id: rzp.id }).eq("id", payment!.id);
  }
  return {
    keyId: serverEnv.razorpay.keyId,
    orderId: providerOrderId,
    amount: amountPaise,
    name: customer.name,
    email: customer.email || null,
    phone: customer.phone,
  };
}

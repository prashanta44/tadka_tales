import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { serverEnv } from "@/lib/env";

const API = "https://api.razorpay.com/v1";

function auth() {
  const { keyId, keySecret } = serverEnv.razorpay;
  return "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64");
}

export function razorpayConfigured() {
  return serverEnv.razorpay.configured;
}

/**
 * How online payment works right now: real Razorpay when its keys are set; otherwise a simulated
 * checkout if DEMO_PAYMENTS=true (no money moves); otherwise online payment is off.
 */
export function onlinePaymentMode(): "razorpay" | "demo" | "off" {
  if (serverEnv.razorpay.configured) return "razorpay";
  return serverEnv.demoPayments ? "demo" : "off";
}

/** Demo payment ids carry this prefix so they can never be mistaken for Razorpay ones. */
export const DEMO_PREFIX = "demo_";
export const isDemoId = (id: string | null | undefined) => Boolean(id?.startsWith(DEMO_PREFIX));

export function isTestMode() {
  return serverEnv.razorpay.keyId.startsWith("rzp_test_");
}

/** Creates a Razorpay order for an amount the server computed. */
export async function createRazorpayOrder(args: { amountPaise: number; receipt: string; orderId: string }) {
  const res = await fetch(`${API}/orders`, {
    method: "POST",
    headers: { Authorization: auth(), "Content-Type": "application/json" },
    body: JSON.stringify({
      amount: args.amountPaise,
      currency: "INR",
      receipt: args.receipt,
      notes: { order_id: args.orderId },
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Razorpay order failed with ${res.status}`);
  return (await res.json()) as { id: string; amount: number; currency: string; status: string };
}

export async function fetchRazorpayPayment(paymentId: string) {
  const res = await fetch(`${API}/payments/${encodeURIComponent(paymentId)}`, {
    headers: { Authorization: auth() },
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Razorpay payment lookup failed with ${res.status}`);
  return (await res.json()) as { id: string; order_id: string; amount: number; status: string; method: string };
}

export async function refundRazorpayPayment(paymentId: string, amountPaise: number, idempotencyKey: string) {
  const res = await fetch(`${API}/payments/${encodeURIComponent(paymentId)}/refund`, {
    method: "POST",
    headers: { Authorization: auth(), "Content-Type": "application/json", "X-Razorpay-Idempotency-Key": idempotencyKey },
    body: JSON.stringify({ amount: amountPaise, speed: "normal" }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Razorpay refund failed with ${res.status}`);
  return (await res.json()) as { id: string; status: string; amount: number };
}

function safeEqual(a: string, b: string) {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

/** Checkout callback signature: HMAC_SHA256(order_id + "|" + payment_id, key_secret). */
export function verifyCheckoutSignature(orderId: string, paymentId: string, signature: string) {
  // Without a secret, anyone could compute a "valid" HMAC with an empty key.
  if (!serverEnv.razorpay.keySecret) return false;
  const expected = createHmac("sha256", serverEnv.razorpay.keySecret).update(`${orderId}|${paymentId}`).digest("hex");
  return safeEqual(expected, signature);
}

/** Webhook signature: HMAC_SHA256(raw body, webhook secret). */
export function verifyWebhookSignature(rawBody: string, signature: string) {
  if (!serverEnv.razorpay.webhookSecret) return false;
  const expected = createHmac("sha256", serverEnv.razorpay.webhookSecret).update(rawBody).digest("hex");
  return safeEqual(expected, signature);
}

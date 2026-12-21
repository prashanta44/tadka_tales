import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import { serverEnv } from "@/lib/env";
import { publicEnv } from "@/lib/public-env";
import { formatPaise } from "@/lib/money";

/** Kitchen alerts go here when KITCHEN_ALERT_EMAIL isn't set, so the outbox still shows them. */
const KITCHEN_PLACEHOLDER = "kitchen (address not set)";

interface Email {
  orderId: string;
  kind: "customer" | "kitchen";
  to: string;
  subject: string;
  text: string;
}

/**
 * Plain-text email via Resend when it's configured. Every message, sent or not, is recorded in
 * email_outbox so admins can see what went out (or would have).
 */
async function sendEmail(email: Email) {
  let status: "sent" | "failed" | "not_sent" = "not_sent";
  let error: string | null = "No email provider configured (RESEND_API_KEY).";
  const deliverable = email.to !== KITCHEN_PLACEHOLDER;
  if (serverEnv.resendApiKey && serverEnv.orderEmailFrom && deliverable) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${serverEnv.resendApiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: serverEnv.orderEmailFrom, to: email.to, subject: email.subject, text: email.text }),
      });
      status = res.ok ? "sent" : "failed";
      error = res.ok ? null : `Provider answered ${res.status}`;
    } catch (e) {
      status = "failed";
      error = (e as Error).message.slice(0, 300);
    }
  } else if (!deliverable) {
    error = "No kitchen alert address configured (KITCHEN_ALERT_EMAIL).";
  }
  if (status === "failed") console.error("email send failed", error);

  const { error: dbError } = await createServiceClient().from("email_outbox").insert({
    order_id: email.orderId,
    kind: email.kind,
    to_address: email.to.slice(0, 200),
    subject: email.subject.slice(0, 300),
    body: email.text.slice(0, 10000),
    status,
    error,
  });
  if (dbError) console.error("email outbox write failed", dbError.code || dbError.message);
}

/** Order confirmation to the customer and an alert to the kitchen. Never throws. */
export async function sendOrderNotifications(orderId: string, token: string) {
  try {
    const db = createServiceClient();
    const { data: order } = await db
      .from("orders")
      .select("order_number, customer_name, customer_email, total_paise, fulfilment, payment_method, order_items(name, quantity)")
      .eq("id", orderId)
      .single();
    if (!order) return;
    const items = (order.order_items as { name: string; quantity: number }[]).map((i) => `${i.quantity} × ${i.name}`).join("\n");
    const link = `${publicEnv.siteUrl}/orders/${order.order_number}?t=${encodeURIComponent(token)}`;

    if (order.customer_email) {
      await sendEmail({
        orderId,
        kind: "customer",
        to: order.customer_email,
        subject: `Order ${order.order_number} received`,
        text: `Hi ${order.customer_name},\n\nWe've got your order.\n\n${items}\n\nTotal: ${formatPaise(order.total_paise)} (${order.payment_method === "cod" ? "cash on delivery" : "paid online"})\n\nTrack it here: ${link}\n\nTadka Tales`,
      });
    }
    await sendEmail({
      orderId,
      kind: "kitchen",
      to: serverEnv.kitchenAlertEmail || KITCHEN_PLACEHOLDER,
      subject: `New ${order.fulfilment} order ${order.order_number}`,
      text: `${items}\n\nTotal: ${formatPaise(order.total_paise)}\nOpen the admin panel to accept it: ${publicEnv.siteUrl}/admin/orders`,
    });
  } catch (e) {
    console.error("notification failed", (e as Error).message);
  }
}

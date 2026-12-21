import type { Fulfilment, OrderStatus, PaymentStatus } from "@/types/domain";

/** Mirror of public.order_transition_allowed. The database is the source of truth. */
export function nextStatuses(from: OrderStatus, fulfilment: Fulfilment): OrderStatus[] {
  switch (from) {
    case "placed":
      return ["confirmed", "cancelled"];
    case "confirmed":
      return ["preparing", "cancelled"];
    case "preparing":
      return fulfilment === "delivery" ? ["ready", "out_for_delivery", "cancelled"] : ["ready", "cancelled"];
    case "ready":
      return fulfilment === "delivery" ? ["out_for_delivery"] : ["collected"];
    case "out_for_delivery":
      return ["delivered"];
    default:
      return [];
  }
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  placed: "Order placed",
  confirmed: "Confirmed",
  preparing: "Preparing",
  ready: "Ready",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  collected: "Collected",
  cancelled: "Cancelled",
};

/** Button text for staff moving an order to a status. */
export const STATUS_ACTION: Record<OrderStatus, string> = {
  placed: "Mark placed",
  confirmed: "Accept order",
  preparing: "Start preparing",
  ready: "Mark ready",
  out_for_delivery: "Send out for delivery",
  delivered: "Mark delivered",
  collected: "Mark collected",
  cancelled: "Cancel order",
};

export const PAYMENT_LABEL: Record<PaymentStatus, string> = {
  pending: "Payment pending",
  paid: "Paid",
  failed: "Payment failed",
  refunded: "Refunded",
};

/** Customer-facing timeline steps for a fulfilment type. */
export function timelineSteps(fulfilment: Fulfilment): OrderStatus[] {
  return fulfilment === "delivery"
    ? ["placed", "confirmed", "preparing", "out_for_delivery", "delivered"]
    : ["placed", "confirmed", "preparing", "ready", "collected"];
}

export function isTerminal(status: OrderStatus) {
  return status === "delivered" || status === "collected" || status === "cancelled";
}

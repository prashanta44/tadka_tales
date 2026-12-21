import "server-only";
import { createServiceClient } from "@/lib/supabase/server";
import { getSessionUser } from "@/lib/auth";
import { verifyAccessToken } from "@/lib/tokens";
import type { Fulfilment, OrderStatus, PaymentMethod, PaymentStatus } from "@/types/domain";

export interface OrderView {
  orderNumber: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethod;
  fulfilment: Fulfilment;
  firstName: string;
  createdAt: string;
  etaMinutes: number;
  prepMinutes: number;
  areaLine: string | null;
  items: { name: string; quantity: number; is_veg: boolean; line_total_paise: number; modifiers: { group: string; name: string }[] }[];
  subtotalPaise: number;
  discountPaise: number;
  deliveryFeePaise: number;
  taxPaise: number;
  totalPaise: number;
  couponCode: string | null;
  cancelReason: string | null;
  history: { status: OrderStatus; at: string }[];
}

const ORDER_NUMBER = /^TT\d{4,10}$/;

/**
 * Loads an order for a viewer who either holds its secret access token or owns it.
 * Returns null for anything else, without revealing whether the order exists.
 */
export async function getOrderForViewer(orderNumber: string, token: string | null): Promise<OrderView | null> {
  if (!ORDER_NUMBER.test(orderNumber)) return null;
  const db = createServiceClient();
  const { data: o } = await db
    .from("orders")
    .select(
      "id, order_number, user_id, access_token_hash, status, payment_status, payment_method, fulfilment, customer_name, created_at, eta_minutes, prep_minutes, address, subtotal_paise, discount_paise, delivery_fee_paise, tax_paise, total_paise, coupon_code, cancel_reason, order_items(name, quantity, is_veg, line_total_paise, modifiers), order_status_history(to_status, created_at)",
    )
    .eq("order_number", orderNumber)
    .maybeSingle();
  if (!o) return null;

  let allowed = token ? verifyAccessToken(token, o.access_token_hash) : false;
  if (!allowed && o.user_id) {
    const user = await getSessionUser();
    allowed = user?.id === o.user_id;
  }
  if (!allowed) return null;

  const address = o.address as { city?: string; pincode?: string } | null;
  const history = (o.order_status_history as { to_status: OrderStatus; created_at: string }[])
    .sort((a, b) => a.created_at.localeCompare(b.created_at))
    .map((h) => ({ status: h.to_status, at: h.created_at }));

  return {
    orderNumber: o.order_number,
    status: o.status,
    paymentStatus: o.payment_status,
    paymentMethod: o.payment_method,
    fulfilment: o.fulfilment,
    firstName: String(o.customer_name).split(" ")[0],
    createdAt: o.created_at,
    etaMinutes: o.eta_minutes,
    prepMinutes: o.prep_minutes,
    areaLine: address ? [address.city, address.pincode].filter(Boolean).join(" ") : null,
    items: (o.order_items as OrderView["items"]).map((i) => ({
      ...i,
      modifiers: (i.modifiers ?? []).map((m) => ({ group: m.group, name: m.name })),
    })),
    subtotalPaise: o.subtotal_paise,
    discountPaise: o.discount_paise,
    deliveryFeePaise: o.delivery_fee_paise,
    taxPaise: o.tax_paise,
    totalPaise: o.total_paise,
    couponCode: o.coupon_code,
    cancelReason: o.cancel_reason,
    history,
  };
}

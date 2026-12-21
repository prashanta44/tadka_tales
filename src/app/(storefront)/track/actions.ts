"use server";

import { z } from "zod";
import { createServiceClient } from "@/lib/supabase/server";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { phoneSchema } from "@/lib/validation";
import { STATUS_LABEL } from "@/lib/order-status";
import type { OrderStatus } from "@/types/domain";

export interface LookupState {
  error?: string;
  result?: { orderNumber: string; status: string; placedAt: string; fulfilment: string };
}

const schema = z.object({
  orderNumber: z.string().trim().toUpperCase().regex(/^TT\d{4,10}$/, "Order numbers look like TT1001."),
  phone: phoneSchema,
});

/** Status-only lookup for guests who lost their link. Reveals no personal details. */
export async function lookupOrder(_prev: LookupState, formData: FormData): Promise<LookupState> {
  if (!(await rateLimit("lookup", await clientIp(), 8, 900))) {
    return { error: "Too many lookups. Try again in 15 minutes." };
  }
  const parsed = schema.safeParse({ orderNumber: formData.get("orderNumber"), phone: formData.get("phone") });
  if (!parsed.success) return { error: parsed.error.issues[0].message };

  const { data } = await createServiceClient()
    .from("orders")
    .select("order_number, status, created_at, fulfilment")
    .eq("order_number", parsed.data.orderNumber)
    .eq("customer_phone", parsed.data.phone)
    .maybeSingle();
  if (!data) return { error: "We couldn't find an order with that number and phone." };
  return {
    result: {
      orderNumber: data.order_number,
      status: STATUS_LABEL[data.status as OrderStatus],
      placedAt: new Date(data.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }),
      fulfilment: data.fulfilment,
    },
  };
}

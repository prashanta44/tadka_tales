import "server-only";
import { createPublicClient, createServiceClient } from "@/lib/supabase/server";
import { loadPricingCatalog } from "@/lib/data/catalog";
import { getSettings } from "@/lib/data/site";
import { computeQuote, type CartLineInput, type Quote } from "@/lib/pricing";
import type { Coupon, DeliveryZone, Fulfilment } from "@/types/domain";

export async function buildServerQuote(args: {
  lines: CartLineInput[];
  couponCode?: string;
  fulfilment: Fulfilment;
  pincode?: string;
}): Promise<Quote> {
  const productIds: string[] = [];
  const comboIds: string[] = [];
  for (const l of args.lines) {
    if (l.kind === "product") productIds.push(l.productId);
    else {
      comboIds.push(l.comboId);
      productIds.push(...l.picks.map((p) => p.productId));
    }
  }

  const [catalog, settings, zonesRes, couponRes] = await Promise.all([
    loadPricingCatalog(productIds, comboIds),
    getSettings(),
    createPublicClient().from("delivery_zones").select("*").eq("is_active", true),
    args.couponCode
      ? // Coupons are not publicly readable; look up exactly one code with the service role.
        createServiceClient().from("coupons").select("*").eq("code", args.couponCode).maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (zonesRes.error) throw zonesRes.error;
  if (couponRes.error) throw couponRes.error;

  return computeQuote({
    lines: args.lines,
    products: catalog.products,
    combos: catalog.combos,
    coupon: (couponRes.data as Coupon | null) ?? null,
    couponCode: args.couponCode ?? null,
    settings: settings.ordering,
    fulfilment: args.fulfilment,
    pincode: args.pincode ?? null,
    zones: (zonesRes.data ?? []) as DeliveryZone[],
    now: new Date(),
  });
}

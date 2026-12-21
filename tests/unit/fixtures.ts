import type { Coupon, DeliveryZone, MealCombo, OrderingSettings, ProductWithModifiers } from "@/types/domain";
import type { QuoteInput } from "@/lib/pricing";

export const settings: OrderingSettings = {
  delivery_fee_paise: 4900,
  free_delivery_threshold_paise: 59900,
  min_order_paise: 19900,
  tax_percent: 5,
  pickup_enabled: true,
  cod_enabled: true,
  online_enabled: true,
  temporarily_closed: false,
  closed_message: "",
  base_eta_minutes: 40,
};

export function product(overrides: Partial<ProductWithModifiers> = {}): ProductWithModifiers {
  return {
    id: "p-dosa",
    slug: "masala-dosa",
    category_id: "c-south",
    name: "Masala Dosa",
    short_description: "",
    description: "",
    cuisine: "south_indian",
    is_veg: true,
    spice_level: 1,
    serving_size: "",
    ingredients: [],
    allergens: [],
    prep_minutes: 15,
    price_paise: 16900,
    compare_at_paise: null,
    image_url: null,
    image_alt: null,
    art: "masala-dosa",
    is_available: true,
    is_featured: false,
    is_bestseller: false,
    is_new: false,
    sort_order: 0,
    archived_at: null,
    modifier_groups: [],
    ...overrides,
  };
}

export const spiceGroup = {
  id: "g-spice",
  name: "Spice preference",
  kind: "spice" as const,
  min_select: 1,
  max_select: 1,
  sort_order: 0,
  options: [
    { id: "o-mild", group_id: "g-spice", name: "Mild", price_paise: 0, is_available: true, sort_order: 0 },
    { id: "o-hot", group_id: "g-spice", name: "Hot", price_paise: 0, is_available: true, sort_order: 1 },
  ],
};
export const addonGroup = {
  id: "g-addon",
  name: "Dosa add-ons",
  kind: "addon" as const,
  min_select: 0,
  max_select: 2,
  sort_order: 1,
  options: [
    { id: "o-cheese", group_id: "g-addon", name: "Cheese", price_paise: 4000, is_available: true, sort_order: 0 },
    { id: "o-ghee", group_id: "g-addon", name: "Ghee roast", price_paise: 3000, is_available: true, sort_order: 1 },
    { id: "o-out", group_id: "g-addon", name: "Truffle", price_paise: 9000, is_available: false, sort_order: 2 },
  ],
};

export const zones: DeliveryZone[] = [
  { id: "z1", pincode: "560001", area_name: "MG Road", delivery_fee_paise: null, eta_minutes: 35, is_active: true },
  { id: "z2", pincode: "560038", area_name: "Indiranagar", delivery_fee_paise: 2900, eta_minutes: 30, is_active: true },
  { id: "z3", pincode: "560099", area_name: "Paused", delivery_fee_paise: null, eta_minutes: 30, is_active: false },
];

export function coupon(overrides: Partial<Coupon> = {}): Coupon {
  return {
    id: "cp1",
    code: "TADKA10",
    description: "10% off",
    discount_type: "percent",
    discount_value: 10,
    min_order_paise: 0,
    max_discount_paise: null,
    starts_at: null,
    ends_at: null,
    usage_limit: null,
    per_customer_limit: null,
    product_ids: null,
    is_active: true,
    used_count: 0,
    ...overrides,
  };
}

export const combo: MealCombo = {
  id: "m1",
  slug: "build-your-meal",
  name: "Build your meal",
  description: "",
  discount_type: "percent",
  discount_value: 10,
  is_active: true,
  slots: [
    { slot: "main", product_ids: ["p-curry"] },
    { slot: "bread_rice", product_ids: ["p-naan"] },
  ],
};

export function input(overrides: Partial<QuoteInput> = {}): QuoteInput {
  const dosa = product({ modifier_groups: [spiceGroup, addonGroup] });
  const curry = product({ id: "p-curry", name: "Butter Chicken", is_veg: false, price_paise: 34900, prep_minutes: 25 });
  const naan = product({ id: "p-naan", name: "Garlic Naan", price_paise: 7900, prep_minutes: 10 });
  return {
    lines: [],
    products: new Map([dosa, curry, naan].map((p) => [p.id, p])),
    combos: new Map([[combo.id, combo]]),
    coupon: null,
    couponCode: null,
    settings,
    fulfilment: "delivery",
    pincode: "560001",
    zones,
    now: new Date("2026-12-16T12:00:00+05:30"),
    ...overrides,
  };
}

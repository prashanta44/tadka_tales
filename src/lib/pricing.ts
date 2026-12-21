/**
 * Server-side pricing. Pure: takes catalogue rows from the database and the customer's cart
 * selections (ids and quantities only), and returns every amount. Client-sent prices are never read.
 */
import type {
  ComboSlot,
  Coupon,
  DeliveryZone,
  Fulfilment,
  MealCombo,
  OrderingSettings,
  ProductWithModifiers,
} from "@/types/domain";

export const MAX_LINES = 30;
export const MAX_QTY = 20;

export type CartLineInput =
  | { kind: "product"; productId: string; quantity: number; optionIds: string[]; notes?: string }
  | { kind: "combo"; comboId: string; quantity: number; picks: { slot: ComboSlot; productId: string }[] };

export interface PricedModifier {
  group: string;
  name: string;
  price_paise: number;
  /** Kept in the order snapshot so a past order can be re-added to the cart. */
  option_id?: string;
  slot?: ComboSlot;
  product_id?: string;
}

export interface PricedLine {
  index: number;
  product_id: string | null;
  combo_id: string | null;
  name: string;
  is_veg: boolean;
  category_name: string | null;
  unit_price_paise: number;
  quantity: number;
  line_total_paise: number;
  modifiers: PricedModifier[];
  notes: string | null;
  prep_minutes: number;
}

export type IssueCode =
  | "ITEM_UNAVAILABLE"
  | "INVALID_OPTIONS"
  | "INVALID_COMBO"
  | "BELOW_MINIMUM"
  | "NOT_SERVICEABLE"
  | "PICKUP_DISABLED"
  | "EMPTY_CART"
  | "TOO_MANY_LINES";

export interface Issue {
  code: IssueCode;
  message: string;
  lineIndex?: number;
}

export interface CouponResult {
  code: string;
  applied: boolean;
  message: string;
  coupon_id: string | null;
}

export interface Quote {
  lines: PricedLine[];
  subtotal_paise: number;
  discount_paise: number;
  delivery_fee_paise: number;
  tax_paise: number;
  total_paise: number;
  coupon: CouponResult | null;
  issues: Issue[];
  prep_minutes: number;
  eta_minutes: number;
  free_delivery_gap_paise: number;
  zone: Pick<DeliveryZone, "pincode" | "area_name" | "eta_minutes"> | null;
}

export interface QuoteInput {
  lines: CartLineInput[];
  products: Map<string, ProductWithModifiers & { category_name?: string | null }>;
  combos: Map<string, MealCombo>;
  coupon: Coupon | null;
  couponCode: string | null;
  settings: OrderingSettings;
  fulfilment: Fulfilment;
  pincode: string | null;
  zones: DeliveryZone[];
  now: Date;
}

const SLOT_LABELS: Record<ComboSlot, string> = {
  main: "Main",
  bread_rice: "Bread or rice",
  side: "Side",
  beverage: "Drink",
  dessert: "Dessert",
};

export function slotLabel(slot: ComboSlot) {
  return SLOT_LABELS[slot];
}

function clampQty(q: number) {
  if (!Number.isInteger(q)) return 1;
  return Math.min(Math.max(q, 1), MAX_QTY);
}

function priceProductLine(
  index: number,
  line: Extract<CartLineInput, { kind: "product" }>,
  products: QuoteInput["products"],
  issues: Issue[],
): PricedLine | null {
  const product = products.get(line.productId);
  if (!product || product.archived_at || !product.is_available) {
    issues.push({ code: "ITEM_UNAVAILABLE", message: `${product?.name ?? "An item"} is not available right now.`, lineIndex: index });
    return null;
  }

  const chosen = new Set(line.optionIds);
  const modifiers: PricedModifier[] = [];
  let extra = 0;
  const knownOptionIds = new Set<string>();

  for (const group of product.modifier_groups) {
    const picked = group.options.filter((o) => chosen.has(o.id));
    for (const o of group.options) knownOptionIds.add(o.id);
    const unavailable = picked.find((o) => !o.is_available);
    if (unavailable) {
      issues.push({ code: "INVALID_OPTIONS", message: `${unavailable.name} is not available for ${product.name}.`, lineIndex: index });
      return null;
    }
    if (picked.length < group.min_select || picked.length > group.max_select) {
      issues.push({
        code: "INVALID_OPTIONS",
        message:
          group.min_select === group.max_select
            ? `Choose ${group.min_select} ${group.name.toLowerCase()} for ${product.name}.`
            : `Choose up to ${group.max_select} from ${group.name.toLowerCase()} for ${product.name}.`,
        lineIndex: index,
      });
      return null;
    }
    for (const o of picked) {
      modifiers.push({ group: group.name, name: o.name, price_paise: o.price_paise, option_id: o.id });
      extra += o.price_paise;
    }
  }
  // Any id that does not belong to this product's groups is tampering or stale data.
  for (const id of chosen) {
    if (!knownOptionIds.has(id)) {
      issues.push({ code: "INVALID_OPTIONS", message: `The options for ${product.name} have changed. Please re-add it.`, lineIndex: index });
      return null;
    }
  }

  const quantity = clampQty(line.quantity);
  const unit = product.price_paise + extra;
  return {
    index,
    product_id: product.id,
    combo_id: null,
    name: product.name,
    is_veg: product.is_veg,
    category_name: product.category_name ?? product.category?.name ?? null,
    unit_price_paise: unit,
    quantity,
    line_total_paise: unit * quantity,
    modifiers,
    notes: line.notes?.trim().slice(0, 200) || null,
    prep_minutes: product.prep_minutes,
  };
}

export function comboDiscount(combo: Pick<MealCombo, "discount_type" | "discount_value">, base: number) {
  if (combo.discount_type === "percent") return Math.round((base * Math.min(combo.discount_value, 50)) / 100);
  return Math.min(combo.discount_value, base);
}

function priceComboLine(
  index: number,
  line: Extract<CartLineInput, { kind: "combo" }>,
  input: QuoteInput,
  issues: Issue[],
): PricedLine | null {
  const combo = input.combos.get(line.comboId);
  if (!combo || !combo.is_active) {
    issues.push({ code: "INVALID_COMBO", message: "That meal combo is no longer available.", lineIndex: index });
    return null;
  }
  const picksBySlot = new Map(line.picks.map((p) => [p.slot, p.productId]));
  if (picksBySlot.size !== line.picks.length || line.picks.length !== combo.slots.length) {
    issues.push({ code: "INVALID_COMBO", message: `Pick one dish for each part of ${combo.name}.`, lineIndex: index });
    return null;
  }
  let base = 0;
  let prep = 0;
  let allVeg = true;
  const modifiers: PricedModifier[] = [];
  for (const slot of combo.slots) {
    const productId = picksBySlot.get(slot.slot);
    const product = productId ? input.products.get(productId) : undefined;
    if (!productId || !slot.product_ids.includes(productId) || !product || product.archived_at || !product.is_available) {
      issues.push({ code: "INVALID_COMBO", message: `Choose an available ${slotLabel(slot.slot).toLowerCase()} for ${combo.name}.`, lineIndex: index });
      return null;
    }
    base += product.price_paise;
    prep = Math.max(prep, product.prep_minutes);
    allVeg &&= product.is_veg;
    modifiers.push({ group: slotLabel(slot.slot), name: product.name, price_paise: product.price_paise, slot: slot.slot, product_id: product.id });
  }
  const unit = base - comboDiscount(combo, base);
  const quantity = clampQty(line.quantity);
  return {
    index,
    product_id: null,
    combo_id: combo.id,
    name: combo.name,
    is_veg: allVeg,
    category_name: null,
    unit_price_paise: unit,
    quantity,
    line_total_paise: unit * quantity,
    modifiers,
    notes: null,
    prep_minutes: prep,
  };
}

export function evaluateCoupon(
  coupon: Coupon | null,
  code: string,
  lines: PricedLine[],
  subtotal: number,
  now: Date,
): { result: CouponResult; discount: number; freeDelivery: boolean } {
  const fail = (message: string) => ({
    result: { code, applied: false, message, coupon_id: null },
    discount: 0,
    freeDelivery: false,
  });
  if (!coupon || !coupon.is_active) return fail("That code is not valid.");
  if (coupon.starts_at && new Date(coupon.starts_at) > now) return fail("That code is not active yet.");
  if (coupon.ends_at && new Date(coupon.ends_at) <= now) return fail("That code has expired.");
  if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) return fail("That code has been fully used.");
  if (subtotal < coupon.min_order_paise) {
    return fail(`Add ${formatGap(coupon.min_order_paise - subtotal)} more to use ${coupon.code}.`);
  }

  let base = subtotal;
  if (coupon.product_ids && coupon.product_ids.length > 0) {
    const allowed = new Set(coupon.product_ids);
    base = lines.filter((l) => l.product_id && allowed.has(l.product_id)).reduce((s, l) => s + l.line_total_paise, 0);
    if (base === 0) return fail(`${coupon.code} does not apply to the items in your cart.`);
  }

  const ok = (discount: number, freeDelivery = false) => ({
    result: { code: coupon.code, applied: true, message: coupon.description || `${coupon.code} applied.`, coupon_id: coupon.id },
    discount,
    freeDelivery,
  });
  if (coupon.discount_type === "free_delivery") return ok(0, true);
  let discount =
    coupon.discount_type === "percent" ? Math.round((base * coupon.discount_value) / 100) : Math.min(coupon.discount_value, base);
  if (coupon.max_discount_paise !== null) discount = Math.min(discount, coupon.max_discount_paise);
  return ok(Math.min(discount, subtotal));
}

function formatGap(paise: number) {
  return `₹${Math.ceil(paise / 100)}`;
}

export function computeQuote(input: QuoteInput): Quote {
  const issues: Issue[] = [];
  const lines: PricedLine[] = [];

  if (input.lines.length === 0) issues.push({ code: "EMPTY_CART", message: "Your cart is empty." });
  if (input.lines.length > MAX_LINES) issues.push({ code: "TOO_MANY_LINES", message: `A cart can hold up to ${MAX_LINES} lines.` });

  input.lines.slice(0, MAX_LINES).forEach((line, index) => {
    const priced = line.kind === "product" ? priceProductLine(index, line, input.products, issues) : priceComboLine(index, line, input, issues);
    if (priced) lines.push(priced);
  });

  const subtotal = lines.reduce((s, l) => s + l.line_total_paise, 0);

  let coupon: CouponResult | null = null;
  let discount = 0;
  let couponFreeDelivery = false;
  if (input.couponCode) {
    const evaluated = evaluateCoupon(input.coupon, input.couponCode.toUpperCase(), lines, subtotal, input.now);
    coupon = evaluated.result;
    discount = evaluated.discount;
    couponFreeDelivery = evaluated.freeDelivery;
  }

  const { settings } = input;
  let zone: Quote["zone"] = null;
  let deliveryFee = 0;
  let freeGap = 0;
  if (input.fulfilment === "delivery") {
    const match = input.pincode ? input.zones.find((z) => z.is_active && z.pincode === input.pincode) : undefined;
    if (input.pincode && !match) {
      issues.push({ code: "NOT_SERVICEABLE", message: `We don't deliver to ${input.pincode} yet. Try pickup instead.` });
    }
    if (match) zone = { pincode: match.pincode, area_name: match.area_name, eta_minutes: match.eta_minutes };
    const baseFee = match?.delivery_fee_paise ?? settings.delivery_fee_paise;
    const afterDiscount = subtotal - discount;
    const meetsThreshold = settings.free_delivery_threshold_paise > 0 && afterDiscount >= settings.free_delivery_threshold_paise;
    deliveryFee = couponFreeDelivery || meetsThreshold || subtotal === 0 ? 0 : baseFee;
    if (!meetsThreshold && !couponFreeDelivery && settings.free_delivery_threshold_paise > 0) freeGap = settings.free_delivery_threshold_paise - afterDiscount;
  } else if (!settings.pickup_enabled) {
    issues.push({ code: "PICKUP_DISABLED", message: "Pickup is not available right now." });
  }

  if (subtotal > 0 && subtotal < settings.min_order_paise) {
    issues.push({ code: "BELOW_MINIMUM", message: `The minimum order is ${formatGap(settings.min_order_paise)}. Add ${formatGap(settings.min_order_paise - subtotal)} more.` });
  }

  const taxable = subtotal - discount;
  const tax = Math.round((taxable * settings.tax_percent) / 100);
  const total = subtotal - discount + deliveryFee + tax;

  const prep = Math.max(0, ...lines.map((l) => l.prep_minutes)) + 5;
  const eta = input.fulfilment === "delivery" ? prep + (zone?.eta_minutes ?? settings.base_eta_minutes) - 10 : prep;

  return {
    lines,
    subtotal_paise: subtotal,
    discount_paise: discount,
    delivery_fee_paise: deliveryFee,
    tax_paise: tax,
    total_paise: total,
    coupon,
    issues,
    prep_minutes: prep,
    eta_minutes: Math.max(eta, prep),
    free_delivery_gap_paise: Math.max(freeGap, 0),
    zone,
  };
}

/** True when the quote can be turned into an order. */
export function isOrderable(quote: Quote) {
  return quote.lines.length > 0 && quote.issues.length === 0;
}

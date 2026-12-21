import { describe, expect, it } from "vitest";
import { comboDiscount, computeQuote, isOrderable, MAX_QTY } from "@/lib/pricing";
import { coupon, input, settings } from "./fixtures";

const dosa = (optionIds: string[] = ["o-mild"], quantity = 1) => ({ kind: "product" as const, productId: "p-dosa", quantity, optionIds });

describe("computeQuote: line pricing", () => {
  it("prices from catalogue rows, adding chosen options", () => {
    const q = computeQuote(input({ lines: [dosa(["o-mild", "o-cheese"], 2)] }));
    expect(q.lines[0].unit_price_paise).toBe(16900 + 4000);
    expect(q.lines[0].line_total_paise).toBe(20900 * 2);
    expect(q.subtotal_paise).toBe(41800);
  });

  it("rejects option ids that don't belong to the product (tampering)", () => {
    const q = computeQuote(input({ lines: [dosa(["o-mild", "o-from-another-dish"])] }));
    expect(q.lines).toHaveLength(0);
    expect(q.issues[0].code).toBe("INVALID_OPTIONS");
  });

  it("enforces required groups and max selections", () => {
    expect(computeQuote(input({ lines: [dosa([])] })).issues[0].code).toBe("INVALID_OPTIONS");
    expect(computeQuote(input({ lines: [dosa(["o-mild", "o-hot"])] })).issues[0].code).toBe("INVALID_OPTIONS");
  });

  it("rejects unavailable options and products", () => {
    expect(computeQuote(input({ lines: [dosa(["o-mild", "o-out"])] })).issues[0].code).toBe("INVALID_OPTIONS");
    const i = input({ lines: [dosa()] });
    i.products.get("p-dosa")!.is_available = false;
    expect(computeQuote(i).issues[0].code).toBe("ITEM_UNAVAILABLE");
  });

  it("clamps quantities to a safe range", () => {
    const q = computeQuote(input({ lines: [dosa(["o-mild"], 999)] }));
    expect(q.lines[0].quantity).toBe(MAX_QTY);
    const neg = computeQuote(input({ lines: [dosa(["o-mild"], -5)] }));
    expect(neg.lines[0].quantity).toBe(1);
  });
});

describe("computeQuote: totals", () => {
  it("adds delivery fee and 5% tax on the discounted subtotal", () => {
    const q = computeQuote(input({ lines: [dosa(["o-mild"], 2)] })); // 33800
    expect(q.delivery_fee_paise).toBe(settings.delivery_fee_paise);
    expect(q.tax_paise).toBe(Math.round(33800 * 0.05));
    expect(q.total_paise).toBe(q.subtotal_paise - q.discount_paise + q.delivery_fee_paise + q.tax_paise);
    expect(isOrderable(q)).toBe(true);
  });

  it("uses a zone's own fee and makes delivery free above the threshold", () => {
    expect(computeQuote(input({ pincode: "560038", lines: [dosa(["o-mild"], 2)] })).delivery_fee_paise).toBe(2900);
    const big = computeQuote(input({ lines: [dosa(["o-mild"], 4)] })); // 67600
    expect(big.delivery_fee_paise).toBe(0);
    expect(big.free_delivery_gap_paise).toBe(0);
  });

  it("flags PIN codes we don't serve, including paused zones", () => {
    expect(computeQuote(input({ pincode: "110001", lines: [dosa(["o-mild"], 2)] })).issues.map((i) => i.code)).toContain("NOT_SERVICEABLE");
    expect(computeQuote(input({ pincode: "560099", lines: [dosa(["o-mild"], 2)] })).issues.map((i) => i.code)).toContain("NOT_SERVICEABLE");
  });

  it("enforces the minimum order", () => {
    const i = input({ lines: [{ kind: "product", productId: "p-naan", quantity: 1, optionIds: [] }] });
    const q = computeQuote(i);
    expect(q.issues.map((x) => x.code)).toContain("BELOW_MINIMUM");
    expect(isOrderable(q)).toBe(false);
  });

  it("has no delivery fee for pickup, and blocks pickup when it's turned off", () => {
    expect(computeQuote(input({ fulfilment: "pickup", lines: [dosa(["o-mild"], 2)] })).delivery_fee_paise).toBe(0);
    const off = computeQuote(input({ fulfilment: "pickup", settings: { ...settings, pickup_enabled: false }, lines: [dosa(["o-mild"], 2)] }));
    expect(off.issues.map((i) => i.code)).toContain("PICKUP_DISABLED");
  });
});

describe("coupons", () => {
  const lines = [dosa(["o-mild"], 2)]; // 33800

  it("applies a percent coupon with an optional cap", () => {
    expect(computeQuote(input({ lines, coupon: coupon(), couponCode: "tadka10" })).discount_paise).toBe(3380);
    expect(computeQuote(input({ lines, coupon: coupon({ max_discount_paise: 2000 }), couponCode: "TADKA10" })).discount_paise).toBe(2000);
  });

  it("never discounts more than the subtotal", () => {
    const q = computeQuote(input({ lines, coupon: coupon({ discount_type: "fixed", discount_value: 999999 }), couponCode: "TADKA10" }));
    expect(q.discount_paise).toBe(q.subtotal_paise);
    expect(q.total_paise).toBeGreaterThanOrEqual(0);
  });

  it("rejects expired, future, used-up, inactive and below-minimum coupons", () => {
    const cases = [
      coupon({ ends_at: "2026-12-01T00:00:00Z" }),
      coupon({ starts_at: "2027-01-01T00:00:00Z" }),
      coupon({ usage_limit: 5, used_count: 5 }),
      coupon({ is_active: false }),
      coupon({ min_order_paise: 99900 }),
    ];
    for (const c of cases) {
      const q = computeQuote(input({ lines, coupon: c, couponCode: "TADKA10" }));
      expect(q.coupon?.applied).toBe(false);
      expect(q.discount_paise).toBe(0);
    }
  });

  it("limits product-restricted coupons to eligible lines", () => {
    const q = computeQuote(input({ lines, coupon: coupon({ product_ids: ["p-curry"] }), couponCode: "TADKA10" }));
    expect(q.coupon?.applied).toBe(false);
  });

  it("free-delivery coupons zero the fee", () => {
    const q = computeQuote(input({ lines, coupon: coupon({ discount_type: "free_delivery", discount_value: 0 }), couponCode: "FREEDEL" }));
    expect(q.delivery_fee_paise).toBe(0);
    expect(q.free_delivery_gap_paise).toBe(0);
  });
});

describe("combos", () => {
  it("prices the picked dishes minus the combo discount", () => {
    const q = computeQuote(
      input({
        lines: [{ kind: "combo", comboId: "m1", quantity: 1, picks: [{ slot: "main", productId: "p-curry" }, { slot: "bread_rice", productId: "p-naan" }] }],
      }),
    );
    const base = 34900 + 7900;
    expect(q.lines[0].unit_price_paise).toBe(base - Math.round(base * 0.1));
    expect(q.lines[0].is_veg).toBe(false);
  });

  it("rejects picks outside a slot or missing slots", () => {
    const wrong = computeQuote(input({ lines: [{ kind: "combo", comboId: "m1", quantity: 1, picks: [{ slot: "main", productId: "p-naan" }, { slot: "bread_rice", productId: "p-naan" }] }] }));
    expect(wrong.issues[0].code).toBe("INVALID_COMBO");
    const missing = computeQuote(input({ lines: [{ kind: "combo", comboId: "m1", quantity: 1, picks: [{ slot: "main", productId: "p-curry" }] }] }));
    expect(missing.issues[0].code).toBe("INVALID_COMBO");
  });

  it("caps percent combo discounts at 50%", () => {
    expect(comboDiscount({ discount_type: "percent", discount_value: 90 }, 10000)).toBe(5000);
    expect(comboDiscount({ discount_type: "fixed", discount_value: 20000 }, 10000)).toBe(10000);
  });
});

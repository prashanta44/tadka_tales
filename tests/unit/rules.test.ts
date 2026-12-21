import { describe, expect, it } from "vitest";
import { kitchenState } from "@/lib/hours";
import { isTerminal, nextStatuses, timelineSteps } from "@/lib/order-status";
import { checkoutSchema, contactSchema, phoneSchema, safeNext } from "@/lib/validation";
import { contentSchemas, parseBlock } from "@/lib/content-schemas";
import { formatPaise, rupeesToPaise } from "@/lib/money";
import { toCsv } from "@/lib/admin/format";
import { settings } from "./fixtures";
import type { HoursSettings } from "@/types/domain";

const hours = (open: string, close: string, closed = false): HoursSettings => ({
  timezone: "Asia/Kolkata",
  days: [0, 1, 2, 3, 4, 5, 6].map((day) => ({ day, open, close, closed })),
});
const ist = (t: string) => new Date(`2026-12-16T${t}:00+05:30`); // a Wednesday

describe("kitchen hours", () => {
  it("is open inside hours and closed outside", () => {
    expect(kitchenState(hours("11:00", "23:00"), settings, ist("12:00")).open).toBe(true);
    expect(kitchenState(hours("11:00", "23:00"), settings, ist("23:30")).open).toBe(false);
  });
  it("supports closing after midnight", () => {
    expect(kitchenState(hours("18:00", "02:00"), settings, ist("01:00")).open).toBe(true);
    expect(kitchenState(hours("18:00", "02:00"), settings, ist("03:00")).open).toBe(false);
  });
  it("respects the pause switch and closed days", () => {
    expect(kitchenState(hours("00:00", "23:59"), { ...settings, temporarily_closed: true }, ist("12:00")).open).toBe(false);
    expect(kitchenState(hours("11:00", "23:00", true), settings, ist("12:00")).open).toBe(false);
  });
});

describe("order status transitions (mirror of the database rule)", () => {
  it("follows the kitchen flow", () => {
    expect(nextStatuses("placed", "delivery")).toEqual(["confirmed", "cancelled"]);
    expect(nextStatuses("ready", "pickup")).toEqual(["collected"]);
    expect(nextStatuses("ready", "delivery")).toEqual(["out_for_delivery"]);
    expect(nextStatuses("out_for_delivery", "delivery")).toEqual(["delivered"]);
  });
  it("never leaves a terminal status and can't cancel once out for delivery", () => {
    for (const s of ["delivered", "collected", "cancelled"] as const) {
      expect(isTerminal(s)).toBe(true);
      expect(nextStatuses(s, "delivery")).toEqual([]);
    }
    expect(nextStatuses("out_for_delivery", "delivery")).not.toContain("cancelled");
    expect(nextStatuses("preparing", "pickup")).not.toContain("out_for_delivery");
  });
  it("shows the right customer timeline", () => {
    expect(timelineSteps("pickup").at(-1)).toBe("collected");
    expect(timelineSteps("delivery").at(-1)).toBe("delivered");
  });
});

describe("input validation", () => {
  it("normalises Indian mobile numbers and rejects others", () => {
    expect(phoneSchema.parse("+91 98765 43210")).toBe("9876543210");
    expect(phoneSchema.safeParse("12345").success).toBe(false);
    expect(phoneSchema.safeParse("5876543210").success).toBe(false);
  });

  const base = {
    idempotencyKey: "0f8fad5b-d9cb-469f-a165-70867728950e",
    lines: [{ kind: "product", productId: "0f8fad5b-d9cb-469f-a165-70867728950e", quantity: 1, optionIds: [] }],
    fulfilment: "pickup",
    paymentMethod: "cod",
    name: "Asha",
    phone: "9876543210",
  };
  it("accepts a minimal pickup checkout", () => {
    expect(checkoutSchema.safeParse(base).success).toBe(true);
  });
  it("requires an address for delivery", () => {
    expect(checkoutSchema.safeParse({ ...base, fulfilment: "delivery" }).success).toBe(false);
  });
  it("rejects unknown fields such as client-sent prices", () => {
    expect(checkoutSchema.safeParse({ ...base, total_paise: 1 }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...base, lines: [{ ...base.lines[0], price_paise: 1 }] }).success).toBe(false);
  });
  it("rejects a filled-in honeypot", () => {
    expect(contactSchema.safeParse({ name: "Bot", email: "b@example.com", message: "Buy things now please", website: "x" }).success).toBe(false);
  });
  it("only allows same-site redirects after sign-in", () => {
    expect(safeNext("/account/orders")).toBe("/account/orders");
    expect(safeNext("https://evil.example")).toBe("/account");
    expect(safeNext("//evil.example")).toBe("/account");
    expect(safeNext("/\\evil.example")).toBe("/account");
  });
});

describe("CMS content schemas", () => {
  it("rejects javascript: and protocol-relative links", () => {
    const hero = {
      headline: ["Big flavours"],
      body: "",
      primary_cta: { label: "Order", href: "javascript:alert(1)" },
      secondary_cta: { label: "Menu", href: "/menu" },
      dishes: ["masala-dosa"],
      animation: { enabled: true, effect: "float", intensity: "medium" },
    };
    expect(contentSchemas["home.hero"].safeParse(hero).success).toBe(false);
    expect(contentSchemas["home.hero"].safeParse({ ...hero, primary_cta: { label: "Order", href: "//evil.example" } }).success).toBe(false);
    expect(contentSchemas["home.hero"].safeParse({ ...hero, primary_cta: { label: "Order", href: "/menu" } }).success).toBe(true);
  });
  it("hides malformed stored content instead of rendering it", () => {
    expect(parseBlock("faq.main", { items: "<script>" })).toBeNull();
  });
});

describe("money and CSV", () => {
  it("converts rupees to integer paise without float drift", () => {
    expect(rupeesToPaise("249.50")).toBe(24950);
    expect(rupeesToPaise("0.1")).toBe(10);
    expect(formatPaise(34900)).toContain("349");
  });
  it("neutralises spreadsheet formulas in exports", () => {
    expect(toCsv([["=HYPERLINK(\"x\")", "+1", "plain", -5]])).toBe(`"'=HYPERLINK(""x"")",'+1,plain,-5`);
  });
});

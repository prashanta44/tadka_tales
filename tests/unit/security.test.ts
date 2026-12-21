import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { hashAccessToken, newAccessToken, verifyAccessToken } from "@/lib/tokens";
import { verifyCheckoutSignature, verifyWebhookSignature } from "@/lib/payments/razorpay";
import { sniffImage } from "@/lib/admin/media";

describe("guest order access tokens", () => {
  it("are long and random, and only their keyed hash verifies", () => {
    const t = newAccessToken();
    expect(t.length).toBeGreaterThanOrEqual(43);
    expect(newAccessToken()).not.toBe(t);
    const stored = hashAccessToken(t);
    expect(verifyAccessToken(t, stored)).toBe(true);
    expect(verifyAccessToken(t.slice(0, -1) + (t.endsWith("A") ? "B" : "A"), stored)).toBe(false);
    expect(verifyAccessToken("", stored)).toBe(false);
    expect(verifyAccessToken("x".repeat(500), stored)).toBe(false);
  });
});

describe("Razorpay signatures", () => {
  it("accepts a correct checkout signature and rejects a forged one", () => {
    const sig = createHmac("sha256", "unit-test-key-secret").update("order_1|pay_1").digest("hex");
    expect(verifyCheckoutSignature("order_1", "pay_1", sig)).toBe(true);
    expect(verifyCheckoutSignature("order_1", "pay_2", sig)).toBe(false);
    expect(verifyCheckoutSignature("order_1", "pay_1", "00")).toBe(false);
  });
  it("verifies webhooks against the raw body", () => {
    const body = JSON.stringify({ event: "payment.captured" });
    const sig = createHmac("sha256", "unit-test-webhook-secret").update(body).digest("hex");
    expect(verifyWebhookSignature(body, sig)).toBe(true);
    expect(verifyWebhookSignature(body + " ", sig)).toBe(false);
  });
});

describe("upload type sniffing", () => {
  const bytes = (...b: number[]) => new Uint8Array([...b, ...new Array(16).fill(0)]);
  it("recognises real image headers", () => {
    expect(sniffImage(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(sniffImage(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("image/png");
    expect(sniffImage(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ...."))).toBe("image/webp");
  });
  it("rejects SVG, HTML and scripts renamed as images", () => {
    expect(sniffImage(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'))).toBeNull();
    expect(sniffImage(new TextEncoder().encode("<!doctype html><html>....."))).toBeNull();
  });
});

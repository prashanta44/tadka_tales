import { expect, test } from "@playwright/test";

const UUID = "0f8fad5b-d9cb-469f-a165-70867728950e";

test.describe("security", () => {
  test("admin pages redirect signed-out visitors to the admin login", async ({ page }) => {
    for (const path of ["/admin", "/admin/orders", "/admin/products", "/admin/settings"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/admin\/login/);
    }
  });

  test("there is no admin registration page", async ({ request }) => {
    for (const path of ["/admin/register", "/admin/signup"]) {
      expect((await request.get(path, { maxRedirects: 0 })).status()).not.toBe(200);
    }
  });

  test("admin exports refuse anonymous requests", async ({ request }) => {
    for (const path of ["/admin/orders/export", "/admin/customers/export", "/admin/analytics/export?from=2026-01-01&to=2026-01-31"]) {
      const res = await request.get(path, { maxRedirects: 0 });
      expect([302, 307, 403]).toContain(res.status());
    }
  });

  test("security headers and a nonce-based CSP are sent", async ({ request }) => {
    const res = await request.get("/");
    const h = res.headers();
    expect(h["content-security-policy"]).toMatch(/script-src[^;]*'nonce-/);
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["x-powered-by"]).toBeUndefined();
  });

  test("order tracking needs the access token", async ({ request }) => {
    const res = await request.get("/api/orders/TT1001");
    expect(res.status()).toBe(404);
    const bad = await request.get("/api/orders/TT1001?t=guess");
    expect(bad.status()).toBe(404);
  });

  test("the server ignores client-sent prices", async ({ request }) => {
    const res = await request.post("/api/quote", {
      data: { lines: [{ kind: "product", productId: UUID, quantity: 1, optionIds: [], price_paise: 1 }], fulfilment: "pickup" },
    });
    expect(res.status()).toBe(400);
  });

  test("order creation rejects cross-site posts", async ({ request }) => {
    const res = await request.post("/api/orders", { headers: { origin: "https://evil.example" }, data: {} });
    expect(res.status()).toBe(403);
  });

  test("forged payment webhooks are rejected", async ({ request }) => {
    const res = await request.post("/api/payments/razorpay/webhook", {
      headers: { "x-razorpay-signature": "deadbeef", "x-razorpay-event-id": "evt_forged" },
      data: { event: "payment.captured", payload: {} },
    });
    expect(res.status()).toBe(401);
  });

  test("the public API never returns guest access-token hashes", async ({ request }) => {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    test.skip(!url || !key, "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to run database checks");
    const res = await request.get(`${url}/rest/v1/orders?select=access_token_hash`, { headers: { apikey: key!, Authorization: `Bearer ${key}` } });
    expect(res.ok()).toBe(false);
    const coupons = await request.get(`${url}/rest/v1/coupons?select=code`, { headers: { apikey: key!, Authorization: `Bearer ${key}` } });
    expect(coupons.ok() ? await coupons.json() : []).toEqual([]);
  });
});

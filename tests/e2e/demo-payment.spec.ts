import { expect, test, type Page } from "@playwright/test";

/**
 * The simulated online checkout (DEMO_PAYMENTS=true, no Razorpay keys). Needs the kitchen to be
 * open, as it really places orders in the local database.
 */
async function reachPayment(page: Page) {
  await page.goto("/menu/butter-chicken");
  await page.getByRole("button", { name: /add/i }).first().click();
  const sheet = page.getByRole("dialog");
  if (await sheet.isVisible()) await sheet.getByRole("button", { name: /add/i }).last().click();
  await page.goto("/checkout");
  const closed = page.getByRole("alert").filter({ hasText: /closed|opens/i });
  test.skip(await closed.isVisible().catch(() => false), "The kitchen is closed right now");
  await page.getByLabel("Name", { exact: true }).fill("Demo Customer");
  await page.getByLabel("Mobile number").fill("9876543210");
  await page.getByLabel("House, flat and street").fill("12, 80 Feet Road");
  await page.getByLabel("PIN code").fill("560034");
  await page.getByRole("radio", { name: /pay online/i }).check();
  await page.getByRole("button", { name: /^pay ·/i }).click();
  const pay = page.getByRole("dialog", { name: /^pay ₹/i });
  await expect(pay).toBeVisible({ timeout: 15_000 });
  await expect(pay.getByText(/no real money/i)).toBeVisible();
  return pay;
}

test.describe("demo payment", () => {
  // Checkout allows 10 orders per 10 minutes per IP, so the order-placing tests run on one project.
  test.skip(({ isMobile }) => isMobile, "Order-placing checks run on desktop only");

  test("a successful demo payment confirms the order", async ({ page }) => {
    const pay = await reachPayment(page);
    await pay.getByRole("button", { name: /^pay ₹/i }).click();
    await expect(page).toHaveURL(/\/orders\/TT\d+\?t=/, { timeout: 15_000 });
  });

  test("a failed demo payment can be retried", async ({ page }) => {
    const pay = await reachPayment(page);
    await pay.getByRole("button", { name: /simulate a failed payment/i }).click();
    await expect(page.getByRole("alert").filter({ hasText: /didn't go through/i })).toBeVisible({ timeout: 10_000 });
    await page.getByRole("button", { name: /try paying again/i }).click();
    await page.getByRole("dialog", { name: /^pay ₹/i }).getByRole("button", { name: /^pay ₹/i }).click();
    await expect(page).toHaveURL(/\/orders\/TT\d+\?t=/, { timeout: 15_000 });
  });

  test("the demo endpoint refuses made-up orders", async ({ request }) => {
    const res = await request.post("/api/payments/demo/confirm", {
      data: { orderNumber: "TT999999", token: "x".repeat(40), paymentRef: "demo_order_abcdef123456", outcome: "success" },
    });
    expect(res.status()).toBe(404);
  });
});

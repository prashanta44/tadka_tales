import { expect, test } from "@playwright/test";

test.describe("storefront", () => {
  test("homepage shows the hero, menu link and working CTA", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.getByRole("link", { name: /menu/i }).first().click();
    await expect(page).toHaveURL(/\/menu/);
  });

  test("menu filters narrow the list", async ({ page }) => {
    await page.goto("/menu");
    const count = page.locator("[aria-live]").first();
    await expect(count).toContainText(/\d+/);
    await page.getByRole("searchbox").fill("dosa");
    await expect(page.getByText(/masala dosa/i).first()).toBeVisible();
  });

  test("add to cart, change quantity, reach checkout", async ({ page }) => {
    await page.goto("/menu/butter-chicken");
    await page.getByRole("button", { name: /add/i }).first().click();
    // Dishes with options open the customisation sheet.
    const sheet = page.getByRole("dialog");
    if (await sheet.isVisible()) await sheet.getByRole("button", { name: /add/i }).last().click();
    await page.goto("/cart");
    // The cart drawer (a <dialog>) also lists items, so look only in the page body.
    await expect(page.getByRole("main").getByText(/butter chicken/i)).toBeVisible();
    await page.getByRole("button", { name: /increase quantity/i }).first().click();
    await page.getByRole("link", { name: /checkout/i }).click();
    await expect(page).toHaveURL(/\/checkout/);
  });

  test("respects reduced motion: content is visible without animation", async ({ browser }) => {
    const ctx = await browser.newContext({ reducedMotion: "reduce" });
    const page = await ctx.newPage();
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await ctx.close();
  });

  test("unknown pages show the branded 404", async ({ page }) => {
    const res = await page.goto("/no-such-page");
    expect(res?.status()).toBe(404);
    await expect(page.getByText(/went cold/i)).toBeVisible();
  });
});

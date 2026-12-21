import { expect, test, type BrowserContext, type Page } from "@playwright/test";

/**
 * Admin panel smoke tests. They need an owner account: create one locally with
 * `npm run admin:grant -- --email <e> --role owner`, then set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD.
 */
const email = process.env.E2E_ADMIN_EMAIL;
const password = process.env.E2E_ADMIN_PASSWORD;

const PAGES = [
  "/admin",
  "/admin/orders",
  "/admin/products",
  "/admin/categories",
  "/admin/customisations",
  "/admin/combos",
  "/admin/offers",
  "/admin/customers",
  "/admin/content",
  "/admin/media",
  "/admin/delivery",
  "/admin/analytics",
  "/admin/emails",
  "/admin/settings",
  "/admin/audit-logs",
];

async function signIn(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel(/email/i).fill(email!);
  await page.getByLabel(/password/i).fill(password!);
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL((u) => !u.pathname.startsWith("/admin/login"));
}

test.describe("admin", () => {
  test.skip(!email || !password, "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run admin checks");
  // Admin login allows 5 attempts per 15 minutes, so sign in once, on one project, and share it.
  test.skip(({ isMobile }) => isMobile, "Admin checks run on desktop only");
  test.describe.configure({ mode: "serial" });

  let context: BrowserContext;
  let page: Page;
  test.beforeAll(async ({ browser, isMobile }) => {
    if (isMobile || !email || !password) return;
    context = await browser.newContext();
    page = await context.newPage();
    await signIn(page);
  });
  test.afterAll(async () => {
    await context?.close();
  });

  test("every admin page loads", async () => {
    test.setTimeout(120_000);
    for (const path of PAGES) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(200);
      await expect(page.getByText(/went cold|something went wrong/i), path).toHaveCount(0);
    }
  });

  test("an order opens, and a cancelled demo payment can be refunded", async () => {
    test.setTimeout(120_000);
    await page.goto("/admin/orders");
    const paidDemo = await page.locator("a").evaluateAll((as) => as.map((a) => (a as HTMLAnchorElement).pathname).filter((h) => /\/admin\/orders\/[0-9a-f-]{36}$/.test(h)));
    test.skip(paidDemo.length === 0, "No orders yet: run the demo payment tests first");

    // Find a paid demo order that hasn't been cancelled yet.
    let found = false;
    for (const href of paidDemo) {
      await page.goto(href);
      await expect(page.getByRole("heading", { name: /^Order TT\d+/ })).toBeVisible();
      const demo = await page.getByText(/demo payment \(no real money\)/i).count();
      const paid = await page.getByText("Paid", { exact: true }).count();
      const open = await page.getByRole("button", { name: "Cancel order" }).count();
      if (demo && paid && open) {
        found = true;
        break;
      }
    }
    test.skip(!found, "No open demo-paid order to refund");

    page.on("dialog", (d) => d.accept());
    await page.getByRole("button", { name: "Cancel order" }).click();
    await page.getByLabel(/reason/i).fill("Kitchen test: item unavailable");
    await page.getByRole("button", { name: "Confirm cancel" }).click();
    await page.getByRole("button", { name: /refund in full/i }).click();
    // The page refreshes on success: the refund button goes and the refund id appears.
    await expect(page.getByText(/Refund demo_rfnd_/)).toBeVisible();
    await expect(page.getByRole("button", { name: /refund in full/i })).toHaveCount(0);
  });
});

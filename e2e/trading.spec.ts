import { expect, test } from "@playwright/test";
import { ready, signIn } from "./helpers";

test("signed-out visitors are sent to sign in and returned afterwards", async ({ page }) => {
  await page.goto("/portfolio");
  await expect(page).toHaveURL(/\/login\?next=%2Fportfolio/);
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Portfolio", level: 1 })).toBeVisible();
});

test("the page runs under a strict content security policy without violations", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error") violations.push(m.text());
  });
  const response = await page.goto("/login");
  const csp = response?.headers()["content-security-policy"] ?? "";
  expect(csp).toContain("script-src 'self' 'nonce-");
  expect(csp).not.toContain("unsafe-eval");
  expect(csp).toContain("frame-ancestors 'none'");
  await signIn(page, "/trade/QNBK");
  await expect(page.getByRole("button", { name: "Review Buy QNBK" })).toBeVisible();
  await page.goto("/markets");
  await expect(page.getByRole("grid")).toBeVisible();
  expect(violations).toEqual([]);
});

test("prices stream live", async ({ page }) => {
  await signIn(page, "/trade/QNBK");
  await expect(page.getByRole("status").filter({ hasText: "Live" })).toBeVisible();
  // The order book only exists once the feed is delivering messages.
  await expect(page.getByRole("list", { name: "Buy orders (bids)" }).getByRole("button")).toHaveCount(8);
  await expect(page.getByRole("list", { name: "Recent trades" }).getByRole("listitem").first()).toBeVisible();
});

test("place a market order, see it filled, and find it in order history", async ({ page }) => {
  await signIn(page, "/trade/IQCD");
  await page.getByRole("textbox", { name: "Quantity" }).fill("250");
  await page.getByRole("button", { name: "Review Buy IQCD" }).click();
  const dialog = page.getByRole("dialog", { name: "Review your order" });
  await expect(dialog.getByText("250", { exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: "Confirm Buy" }).click();
  await expect(page.getByText("Order filled")).toBeVisible();
  await expect(dialog).toBeHidden();

  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Orders" }).click();
  await page.getByRole("radio", { name: /History/ }).click();
  const row = page.getByRole("row").filter({ hasText: "IQCD" });
  await expect(row).toContainText("Filled");
  await expect(row).toContainText("250");
});

test("a limit order picked from the book rests, and cancelling it can be undone", async ({ page }) => {
  await signIn(page, "/trade/QNBK");
  // The lowest bid is far enough from the market to stay open.
  await page.getByRole("list", { name: "Buy orders (bids)" }).getByRole("button").last().click();
  await expect(page.getByRole("radio", { name: "Limit" })).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("textbox", { name: "Limit price" })).not.toHaveValue("");
  await page.getByRole("textbox", { name: "Quantity" }).fill("100");
  await page.getByRole("button", { name: "Review Buy QNBK" }).click();
  await page.getByRole("button", { name: "Confirm Buy" }).click();
  await expect(page.getByText("Order placed")).toBeVisible();

  // Navigate inside the app: a full reload would restart the simulated market.
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Orders" }).click();
  await page.getByRole("button", { name: /Cancel order .* for QNBK/ }).click();
  await expect(page.getByText("No open orders")).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("row").filter({ hasText: "QNBK" })).toContainText("Open");
});

test("orders are rejected without a CSRF token", async ({ page }) => {
  await signIn(page);
  const order = { symbol: "QNBK", side: "buy", type: "market", qty: 10 };
  const forged = await page.request.post("/api/orders", { data: order });
  expect(forged.status()).toBe(403);
  const token = (await page.context().cookies()).find((c) => c.name === "mz_csrf")?.value ?? "";
  const genuine = await page.request.post("/api/orders", { data: order, headers: { "x-csrf-token": token } });
  expect(genuine.status()).toBe(200);
  const invalid = await page.request.post("/api/orders", {
    data: { ...order, symbol: "<script>" },
    headers: { "x-csrf-token": token },
  });
  expect(invalid.status()).toBe(422);
});

test("the API refuses signed-out requests", async ({ request }) => {
  expect((await request.get("/api/history/QNBK")).status()).toBe(401);
});

test("the command menu jumps to a symbol using only the keyboard", async ({ page }) => {
  await signIn(page);
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog", { name: "Command menu" })).toBeVisible();
  await page.keyboard.type("ooredoo");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/trade\/ORDS$/);
  await expect(page.getByRole("heading", { name: "ORDS", level: 1 })).toBeVisible();
});

test("the skip link moves focus past the navigation", async ({ page }) => {
  await signIn(page);
  await page.goto("/markets");
  await ready(page);
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to main content" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.locator("#main")).toBeFocused();
});

test("switching to Arabic mirrors the layout and keeps numbers left-to-right", async ({ page }) => {
  await signIn(page, "/trade/QNBK");
  await page.getByRole("textbox", { name: "Quantity" }).fill("100");
  await page.getByRole("button", { name: "التبديل إلى العربية" }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.getByRole("navigation", { name: "الرئيسية" }).getByRole("link", { name: "الأسواق" })).toBeVisible();
  // The language changed in place: what was typed is still there.
  await expect(page.getByRole("textbox", { name: "الكمية" })).toHaveValue("100");
  await expect(page.getByRole("textbox", { name: "الكمية" })).toHaveCSS("direction", "ltr");
  // The sidebar is now on the right-hand side.
  const box = await page.getByRole("navigation", { name: "الرئيسية" }).boundingBox();
  expect(box!.x).toBeGreaterThan(700);
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("the theme choice is remembered across reloads", async ({ page }) => {
  await signIn(page);
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await ready(page);
});

test("a price alert rejects a level the market has already passed", async ({ page }) => {
  await signIn(page, "/alerts?symbol=ORDS");
  await expect(page.getByLabel("Symbol")).toHaveValue("ORDS");
  await page.getByLabel("Price level").fill("1");
  await page.getByRole("button", { name: "Create alert" }).click();
  await expect(page.getByText(/Enter a higher level/)).toBeVisible();
  await page.getByLabel("Price level").fill("14");
  await page.getByRole("button", { name: "Create alert" }).click();
  await expect(page.getByText("Alert created")).toBeVisible();
  await expect(page.getByText("ORDS rises above")).toBeVisible();
});

test("an unknown symbol shows a helpful not-found screen inside the app", async ({ page }) => {
  await signIn(page, "/trade/NOPE");
  await expect(page.getByRole("heading", { name: "We could not find that symbol" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
});

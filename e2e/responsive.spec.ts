import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

test("no screen scrolls sideways", async ({ page }) => {
  await signIn(page);
  // Sign-in is the first thing a visitor sees, so it is checked too.
  for (const path of ["/", "/markets", "/trade/QNBK", "/portfolio", "/orders", "/alerts"]) {
    await page.goto(path);
    await expect(page.locator("#main h1")).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, path).toBeLessThanOrEqual(0);
  }
});

test("navigation adapts to the screen size", async ({ page, isMobile }) => {
  await signIn(page);
  const navs = page.getByRole("navigation", { name: "Main" });
  // Exactly one of the sidebar and the bottom bar is shown at any size.
  await expect(navs.filter({ visible: true })).toHaveCount(1);
  await navs.filter({ visible: true }).getByRole("link", { name: "Markets" }).click();
  await expect(page.getByRole("heading", { name: "Markets", level: 1 })).toBeVisible();
  if (isMobile) {
    // Phones get a card list instead of the data grid.
    await expect(page.getByRole("grid")).toHaveCount(0);
    await expect(page.getByRole("link", { name: /QNBK, QNB Group/ })).toBeVisible();
  } else {
    await expect(page.getByRole("grid")).toBeVisible();
  }
});

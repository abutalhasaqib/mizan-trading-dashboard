import { expect, type Page } from "@playwright/test";

/** The feed only reports "Live" once the page is interactive, so this also waits for hydration. */
export async function ready(page: Page) {
  await expect(page.locator('[data-feed-status="open"]')).toBeVisible();
}

export async function signIn(page: Page, path = "/") {
  await page.goto("/login");
  await page.getByRole("button", { name: "Enter", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Overview", level: 1 })).toBeVisible();
  if (path !== "/") await page.goto(path);
  await ready(page);
}

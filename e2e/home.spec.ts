import { test, expect } from "@playwright/test";
test("muestra la página de planes", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Mis planes" })).toBeVisible();
});

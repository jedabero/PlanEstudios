import { test, expect } from "@playwright/test";
test("muestra la página de planes", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Mis planes" })).toBeVisible();
});

test("dos planes y restauración en otro contexto", async ({
  page,
  browser,
  baseURL,
}) => {
  await page.goto("/");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  async function add(mode: string, title: string) {
    await click(mode);
    await page.getByLabel("Nombre", { exact: true }).fill(title);
    await click("Guardar");
    await expect(page.getByRole("dialog")).toHaveCount(0);
  }
  await add("Nuevo plan", "Maestría");
  await add("Nuevo periodo", "2026-1");
  await add("Nueva asignatura", "Arquitectura");
  const download = page.waitForEvent("download");
  await click("Exportar");
  const path = await (await download).path();
  await click("Mis planes");
  await add("Nuevo plan", "Pregrado");
  await page.reload();
  await expect(page.locator(".card")).toHaveCount(2);
  await page.locator("input[type=file]").setInputFiles({
    name: "error.json",
    mimeType: "application/json",
    buffer: Buffer.from("{}"),
  });
  await expect(page.getByRole("alert")).toBeVisible();
  await expect(page.locator(".card")).toHaveCount(2);
  const other = await browser.newPage({ baseURL });
  await other.goto("/");
  await other.locator("input[type=file]").setInputFiles(path);
  await expect(other.getByText("Arquitectura")).toBeVisible();
  await other.reload();
  await expect(other.locator(".card")).toHaveCount(1);
  await other.close();
});

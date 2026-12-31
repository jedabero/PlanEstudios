import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("restaura el plan sin red y permite abrir vistas no visitadas", async ({
  page,
  context,
}) => {
  await page.goto("./");
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.getByText("Probar ejemplo").click();
  await expect(page.getByRole("progressbar")).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await page.locator(".card").click();
  await page.getByRole("button", { name: "Pensum", exact: true }).click();
  await expect(page.locator(".matrix button")).toHaveCount(4);
  await page.getByRole("button", { name: "Renombrar" }).click();
  await page.getByLabel("Nombre", { exact: true }).fill("Plan offline");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(
    page.getByRole("heading", { name: "Plan offline" }),
  ).toBeVisible();
  await context.setOffline(false);
  await page.reload();
  await expect(page.locator(".card")).toContainText("Plan offline");
});
test("accesibilidad de la biblioteca y del tablero de ejemplo", async ({
  page,
}) => {
  await page.goto("./");
  await expect(page.getByText("Probar ejemplo")).toBeVisible();
  const check = async () => {
    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    expect(violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual(
      [],
    );
  };
  await check();
  await page.getByText("Probar ejemplo").click();
  await expect(page.getByRole("progressbar")).toBeVisible();
  await check();
});
test("abre una base v1 anterior al modo instalable y conserva el perfil", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const request = indexedDB.open("plan-estudios", 10);
    request.onupgradeneeded = () => {
      const db = request.result;
      db.createObjectStore("plans", { keyPath: "id" });
      db.createObjectStore("profile", { keyPath: "id" }).put({
        id: "local",
        name: "Estudiante de prueba",
      });
    };
    request.onsuccess = () => request.result.close();
  });
  await page.goto("./");
  await expect(
    page.getByRole("button", { name: "Estudiante de prueba" }),
  ).toBeVisible();
});
test("conserva el tema al recargar y permite volver al oscuro", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Cambiar a tema claro" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveCSS("color-scheme", "light");
  await page.getByText("Probar ejemplo").click();
  await expect(page.getByRole("progressbar")).toBeVisible();
  const scan = await new AxeBuilder({ page })
    .withRules(["color-contrast"])
    .analyze();
  expect(scan.violations.map((v) => v.nodes.map((n) => n.target))).toEqual([]);
  await page.getByRole("button", { name: "Cambiar a tema oscuro" }).click();
  await expect(page.locator("html")).toHaveCSS("color-scheme", "dark");
});

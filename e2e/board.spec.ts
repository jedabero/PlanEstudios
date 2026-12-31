import { expect, test } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Probar ejemplo" }).click();
  await expect(page.getByRole("progressbar")).toBeVisible();
});
test("arrastra, anticipa el bloqueo y deshace sin perder la nota", async ({
  page,
}) => {
  const first = page.getByRole("article", { name: "Semestre 1" });
  const last = page.getByRole("article", { name: "Semestre 2" });
  const course = first
    .locator(".subject")
    .filter({ hasText: "Programación I" });
  await expect(
    first.getByRole("button", { name: "Mover Matemáticas discretas" }),
  ).toHaveCount(0);
  await course.getByLabel("Arrastrar asignatura").dragTo(last);
  await expect(page.getByRole("dialog")).toContainText("Bloqueada");
  await page.getByText("Confirmar movimiento").click();
  await expect(last.locator(".subject")).toHaveCount(3);
  await page.getByText("Deshacer").click();
  await expect(first.locator(".subject")).toHaveCount(2);
  await expect(first).toContainText("4,5");
  await expect(last).toContainText("Proyección condicionada");
  page.once("dialog", (d) => d.accept());
  await page.getByText("Descartar ejemplo").click();
  await expect(page.getByText("Crea tu primer plan")).toBeVisible();
});
test("en móvil permite elegir y mover por teclado", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  const period = page.getByLabel("Periodo visible");
  await period.selectOption({ label: "Semestre 2" });
  const move = page.getByRole("button", { name: "Mover Programación II" });
  await move.focus();
  await page.keyboard.press("Enter");
  const destination = page.getByRole("combobox", {
    name: "Periodo de destino",
  });
  await expect(destination).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Deshacer")).toBeVisible();
  await expect(period.locator("option:checked")).toHaveText("Semestre 1");
  await expect(page.locator("article:visible")).toHaveCount(1);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
test("una edición en otra pestaña invalida el movimiento pendiente", async ({
  page,
  context,
}) => {
  await page.getByRole("button", { name: "Mover Programación II" }).click();
  const other = await context.newPage();
  await other.goto("./");
  await other.locator(".card").click();
  await other.getByText("Editar meta").click();
  await other.getByLabel("Total del pensum").fill("20");
  await other.getByText("Guardar meta").click();
  await expect(page.getByRole("dialog")).toContainText("El plan cambió");
  await expect(page.getByText("Confirmar movimiento")).toBeDisabled();
  await page.getByText("Cancelar", { exact: true }).click();
  await expect(page.getByText(/15 %/)).toBeVisible();
  await page.getByRole("button", { name: "Mover Programación II" }).click();
  await expect(page.getByText("Confirmar movimiento")).toBeEnabled();
});
test("el pensum resalta dependencias y el historial cabe en móvil", async ({
  page,
}) => {
  const first = page.getByRole("heading", {
    name: "Programación I",
    exact: true,
  });
  await expect(first).toBeInViewport();
  await page.getByRole("button", { name: "Pensum", exact: true }).click();
  await page
    .locator(".matrix button")
    .filter({ hasText: "Programación II" })
    .click();
  await expect(page.locator(".matrix [data-related=true]")).toHaveText(
    /Programación I/,
  );
  await expect(page.locator(".chain")).toContainText("Prerrequisito");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByRole("button", { name: "Historial", exact: true }).click();
  await expect(page.locator("tbody tr")).toHaveCount(4);
  await expect(page.locator("tbody tr").nth(1)).toContainText("4,5");
  expect(
    await page
      .locator(".history .scroll")
      .evaluate((e) => e.scrollWidth <= e.clientWidth),
  ).toBe(true);
  await page.getByRole("button", { name: "Tablero", exact: true }).click();
  await expect(page.getByLabel("Periodo visible")).toBeVisible();
});
test("mantiene el contexto entre vistas y combina filtros del historial", async ({
  page,
}) => {
  await page
    .getByRole("button", { name: "Programación II", exact: true })
    .click();
  await expect(page.locator(".subject[data-related=true] h3")).toHaveText(
    "Programación I",
  );
  await page.getByRole("button", { name: "Pensum", exact: true }).click();
  await expect(page.locator(".matrix [aria-pressed=true]")).toContainText(
    "Programación II",
  );
  await page.getByText("Limpiar selección").click();
  await expect(page.locator(".chain")).toHaveCount(0);
  await page.getByRole("button", { name: "Historial", exact: true }).click();
  await page.getByRole("combobox", { name: "Estado" }).selectOption("Aprobada");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await page.getByLabel("Filtrar historial").fill("Programación");
  await expect(page.getByText("Sin resultados.")).toBeVisible();
});

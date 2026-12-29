import { test, expect } from "@playwright/test";
test("muestra la página de planes", async ({ page }) => {
  await page.goto("./");
  await expect(page.getByRole("heading", { name: "Mis planes" })).toBeVisible();
});

test("dos planes y restauración en otro contexto", async ({
  page,
  browser,
  baseURL,
}) => {
  await page.goto("./");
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
  await other.goto("./");
  await other.locator("input[type=file]").setInputFiles(path);
  await expect(other.getByText("Arquitectura")).toBeVisible();
  await other.reload();
  await expect(other.locator(".card")).toHaveCount(1);
  await other.close();
});

test("guarda notas, recalcula la aprobación y filtra el historial", async ({
  page,
}) => {
  await page.goto("./");
  const click = (name: string | RegExp) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Nuevo plan");
  await page.getByLabel("Nombre", { exact: true }).fill("Prueba");
  await page.getByLabel("Pensum de partida").selectOption("example");
  await click("Guardar");
  await click(/Editar intento de Programación I$/);
  await page.getByRole("combobox", { name: "Estado" }).selectOption("finished");
  await page.getByLabel(/Nota definitiva/).fill("3.5");
  await click("Guardar");
  await expect(page.locator(".metrics")).toContainText("3,5");
  await click(/Escala de notas/);
  await page.getByLabel("Nota aprobatoria").fill("4");
  await click("Guardar");
  await expect(page.getByText(/Aprueba con 4/)).toBeVisible();
  await page.reload();
  await page.locator(".card").click();
  await click("Historial");
  await page.getByLabel("Filtrar historial").fill("Reprobada");
  await expect(page.locator("tbody tr")).toHaveCount(1);
  await expect(page.locator("tbody")).toContainText("Programación I");
});
test("reordena periodos y distingue obligación de recomendación", async ({
  page,
}) => {
  await page.goto("./");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Nuevo plan");
  await page.getByLabel("Nombre", { exact: true }).fill("Dependencias");
  await page.getByLabel("Pensum de partida").selectOption("example");
  await click("Guardar");
  await expect(page.getByText(/Proyección condicionada/)).toBeVisible();
  await click("Subir Semestre 2");
  await expect(page.getByText(/Bloqueada · Falta/)).toBeVisible();
  const start = async () => {
    await page
      .getByRole("button", { name: /Editar intento de Programación II$/ })
      .click();
    await page.getByRole("combobox", { name: "Estado" }).selectOption("active");
    await click("Guardar");
  };
  await start();
  await expect(page.getByRole("alert")).toContainText("obligatorios");
  await click("Cancelar");
  await click("Requisitos de Programación II");
  await page
    .getByRole("combobox", { name: "Relación con Programación I", exact: true })
    .selectOption("recommended");
  await click("Guardar requisitos");
  await expect(page.getByText(/Recomendación ·/)).toBeVisible();
  await start();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Editar intento de Programación II" }),
  ).toContainText("En curso");
});

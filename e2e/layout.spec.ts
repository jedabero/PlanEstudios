import { expect, test } from "@playwright/test";
import { createPlan, uid } from "../src/domain";
test("diez semestres, conexiones, filtros y orden en ambos tamaños", async ({
  page,
}) => {
  const plan = createPlan("Ingeniería de Software");
  for (let i = 0; i < 10; i++) {
    const term = { id: uid(), name: "Semestre " + (i + 1), summer: false };
    plan.terms.push(term);
    for (let j = 0; j < 5; j++) {
      const course = {
        id: uid(),
        name: "Fundamentos de ingeniería de software " + (i * 5 + j + 1),
        code: "IS" + i + j,
        credits: 3,
      };
      plan.courses.push(course);
      plan.attempts.push({
        id: uid(),
        termId: term.id,
        courseId: course.id,
        status: "planned",
      });
      if (i)
        plan.dependencies.push({
          from: plan.courses[(i - 1) * 5 + j].id,
          to: course.id,
          kind: j ? "required" : "recommended",
        });
    }
  }
  Object.assign(plan.attempts[0], { status: "finished", grade: 3.5 });
  Object.assign(plan.attempts[1], { status: "finished", grade: 4.8 });
  await page.goto("./");
  await page.locator("input[type=file]").setInputFiles({
    name: "plan.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify({ version: 1, plan })),
  });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await expect(page.locator(".subject")).toHaveCount(50);
  await button("Pensum").click();
  await page.locator(".matrix button").nth(20).click();
  await expect(page.locator(".links path[data-kind=recommended]")).toHaveCount(
    2,
  );
  await button("Historial").click();
  await button("Nota").click();
  await expect(page.locator("tbody tr:first-child")).toContainText("3,5");
  await button("Nota").click();
  await expect(page.locator("tbody tr:first-child")).toContainText("4,8");
  await page.setViewportSize({ width: 375, height: 812 });
  await page
    .getByLabel("Ordenar por")
    .selectOption({ label: "Orden del plan" });
  for (const view of ["Historial", "Pensum", "Tablero"]) {
    await button(view).click();
    await expect(
      page.locator(
        { Historial: ".history", Pensum: ".matrix", Tablero: ".board" }[view]!,
      ),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(375);
  }
  await button("Resumen académico").click();
  await expect(page.locator(".metrics")).toBeVisible();
  await button("Acciones del plan").click();
  await expect(button("Exportar")).toBeVisible();
});

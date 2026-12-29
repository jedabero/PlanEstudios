import { expect, test } from "vitest";
import { backup, example, template, uid } from "./domain";
test("copiar un pensum mantiene las referencias sin compartir datos", () => {
  const original = example();
  const copy = template(original, "Mi plan");
  expect(copy.id).not.toBe(original.id);
  expect(copy.dependencies).toEqual(original.dependencies);
  copy.courses[0].name = "Cambio";
  copy.terms.reverse();
  expect(original.courses[0].name).toBe("Programación I");
  expect(copy.courses[0].level).toBe("Semestre 1");
  expect(
    backup.parse(JSON.parse(JSON.stringify({ version: 1, plan: copy }))).plan,
  ).toEqual(copy);
});
test("rechaza versiones desconocidas, referencias rotas e identificadores duplicados", () => {
  const plan = example();
  expect(backup.safeParse({ version: 2, plan }).success).toBe(false);
  const valid = () => backup.safeParse({ version: 1, plan }).success;
  plan.terms.push(plan.terms[0]);
  expect(valid()).toBe(false);
  plan.terms.pop();
  plan.dependencies[0].from = uid();
  expect(valid()).toBe(false);
  plan.dependencies = [];
  plan.attempts[0].termId = uid();
  expect(valid()).toBe(false);
});

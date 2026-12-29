import { test, expect } from "vitest";
import { example, schema, template, uid, backup } from "./domain";
import { records, totals } from "./grades";
test("pondera por créditos e incluye el mínimo aprobatorio", () => {
  const p = example();
  p.courses[0].credits = 4;
  p.courses[1].credits = 1;
  Object.assign(p.attempts[0], { status: "finished", grade: 5 });
  Object.assign(p.attempts[1], { status: "finished", grade: 3 });
  expect(totals(records(p))).toEqual({
    average: 4.6,
    registered: 5,
    earned: 5,
  });
  expect(
    template(p, "Copia").attempts.every(
      (a) => a.status === "planned" && a.grade === undefined,
    ),
  ).toBe(true);
  expect(backup.parse({ version: 1, plan: p }).plan).toEqual(p);
});
test("distingue cero, pendiente, cancelación, matrícula y periodo vacío", () => {
  const p = example();
  p.attempts[0].status = "finished";
  p.attempts[1].status = "cancelled";
  p.attempts[2].status = "active";
  expect(totals([]).average).toBeNull();
  expect(totals(records(p))).toEqual({
    average: null,
    earned: 0,
    registered: 6,
  });
  p.attempts[0].grade = 0;
  expect(totals(records(p)).average).toBe(0);
  p.courses[0].credits = 0;
  expect(totals(records(p)).average).toBeNull();
  p.attempts[1].grade = 2;
  expect(schema.safeParse(p).success).toBe(false);
});
test("conserva los intentos y acredita una sola vez", () => {
  const p = example();
  const a = p.attempts[0];
  a.status = "finished";
  a.grade = 4;
  p.attempts.push({ ...a, id: uid(), termId: p.terms[1].id, grade: 5 });
  expect(totals(records(p))).toEqual({
    registered: 6,
    earned: 3,
    average: 4.5,
  });
  a.grade = 2;
  expect(totals(records(p)).average).toBe(3.5);
  p.settings.max = 4;
  expect(schema.safeParse(p).success).toBe(false);
});

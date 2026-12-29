import { test, expect } from "vitest";
import { example, schema, uid } from "./domain";
import { evaluate } from "./dependencies";

test("dos prerrequisitos, notas y orden de periodos", () => {
  const p = example();
  const [a, b, c] = p.attempts;
  p.dependencies.push({ from: b.courseId, to: c.courseId, kind: "required" });
  const check = () => evaluate(p).get(c.id)!;
  expect(check().conditions).toHaveLength(2);
  a.status = "finished";
  a.grade = 3;
  b.status = "finished";
  b.grade = 2;
  expect(check().blockers).toHaveLength(1);
  b.grade = 4;
  expect(check().blockers).toHaveLength(0);
  p.terms.reverse();
  expect(check().blockers).toHaveLength(2);
  p.dependencies[0].kind = "recommended";
  expect(check().warnings).toHaveLength(1);
});
test("un bloqueo interrumpe la viabilidad de una cadena", () => {
  const p = example();
  const [a, , c, d] = p.attempts;
  const term = { id: uid(), name: "III", summer: false };
  p.terms.push(term);
  d.termId = term.id;
  p.dependencies.push({ from: c.courseId, to: d.courseId, kind: "required" });
  expect(evaluate(p).get(d.id)?.conditions).toHaveLength(1);
  a.status = "cancelled";
  expect(evaluate(p).get(d.id)?.blockers).toHaveLength(1);
  p.dependencies.push({ from: d.courseId, to: a.courseId, kind: "required" });
  expect(schema.safeParse(p).success).toBe(false);
  p.dependencies[2].kind = "recommended";
  expect(schema.safeParse(p).success).toBe(true);
  p.dependencies[2].from = a.courseId;
  expect(schema.safeParse(p).success).toBe(false);
});
test("correquisitos recíprocos y requisito previo de un compañero", () => {
  const p = example();
  const [a, , c, d] = p.attempts;
  p.dependencies.push(
    { from: c.courseId, to: d.courseId, kind: "concurrent" },
    { from: d.courseId, to: c.courseId, kind: "concurrent" },
  );
  expect(schema.safeParse(p).success).toBe(true);
  expect(evaluate(p).get(d.id)?.conditions).toHaveLength(1);
  a.status = "finished";
  a.grade = 5;
  expect(evaluate(p).get(d.id)?.companions).toEqual([c.id]);
  c.status = "cancelled";
  expect(evaluate(p).get(d.id)?.blockers).toHaveLength(1);
});

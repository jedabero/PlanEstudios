import { expect, test } from "vitest";
import { example, uid } from "./domain";
import { previewMove } from "./movement";
test("rechaza movimientos duplicados, sin destino o con historial", () => {
  const p = example();
  const a = p.attempts[0],
    target = p.terms[1].id;
  expect(previewMove(p, a.id, uid())).toBeNull();
  a.status = "finished";
  a.grade = 4;
  expect(previewMove(p, a.id, target)).toBeNull();
  a.status = "planned";
  delete a.grade;
  p.attempts.push({ ...a, id: uid(), termId: target });
  expect(previewMove(p, a.id, target)).toBeNull();
});
test("anticipa y corrige el bloqueo de otra asignatura sin modificar el original", () => {
  const p = example();
  const [first, , second] = p.attempts;
  const moved = previewMove(p, first.id, second.termId)!;
  expect(
    moved.changes.find((c) => c.id === second.id)?.check.blockers,
  ).toHaveLength(1);
  const restored = previewMove(moved.next, first.id, first.termId)!;
  expect(
    restored.changes.find((c) => c.id === second.id)?.check.blockers,
  ).toEqual([]);
  expect(restored.next).toEqual(p);
});

import { evaluate } from "./dependencies";
import type { Plan } from "./domain";
export function loadCredits(p: Plan, term: string) {
  return p.attempts
    .filter((a) => a.termId === term && a.status !== "cancelled")
    .reduce(
      (total, a) => total + p.courses.find((c) => c.id === a.courseId)!.credits,
      0,
    );
}
export function previewMove(p: Plan, id: string, target: string) {
  const attempt = p.attempts.find((a) => a.id === id);
  if (
    attempt?.status !== "planned" ||
    target === attempt.termId ||
    !p.terms.some((t) => t.id === target)
  )
    return null;
  if (
    p.attempts.some(
      (a) => a.courseId === attempt.courseId && a.termId === target,
    )
  )
    return null;
  const next = {
    ...p,
    attempts: p.attempts.map((a) =>
      a.id === id ? { ...a, termId: target } : a,
    ),
  };
  const before = evaluate(p),
    after = evaluate(next);
  const changes = next.attempts.flatMap((a) => {
    const check = after.get(a.id);
    if (
      !check ||
      (a.id !== id &&
        JSON.stringify(before.get(a.id)) === JSON.stringify(check))
    )
      return [];
    return [
      {
        id: a.id,
        name: p.courses.find((c) => c.id === a.courseId)!.name,
        term: p.terms.find((t) => t.id === a.termId)!.name,
        check,
      },
    ];
  });
  return { next, changes };
}

import type { Plan } from "./domain";
export type Attempt = Plan["attempts"][number];
export const states = {
  planned: "Planificada",
  active: "En curso",
  finished: "Finalizada",
  cancelled: "Cancelada",
} as const;
export function result(
  a: Attempt,
  p: Plan,
):
  | (typeof states)[Exclude<Attempt["status"], "finished">]
  | "Nota pendiente"
  | "Aprobada"
  | "Reprobada" {
  if (a.status !== "finished") return states[a.status];
  if (a.grade === undefined) return "Nota pendiente";
  return a.grade >= p.settings.passing ? "Aprobada" : "Reprobada";
}
export function records(p: Plan) {
  const courses = new Map(p.courses.map((c) => [c.id, c]));
  return p.terms.flatMap((term) =>
    p.attempts
      .filter((a) => a.termId === term.id)
      .map((a) => {
        const course = courses.get(a.courseId)!;
        return { attempt: a, term: term.name, course, outcome: result(a, p) };
      }),
  );
}
export type RecordRow = ReturnType<typeof records>[number];
export function totals(rows: RecordRow[]) {
  const approved = new Set<string>();
  let registered = 0,
    earned = 0,
    points = 0,
    weight = 0;
  for (const { attempt: a, course: c, outcome } of rows) {
    if (a.status === "active" || a.status === "finished")
      registered += c.credits;
    if (a.status !== "finished" || a.grade === undefined) continue;
    weight += c.credits;
    points += c.credits * a.grade;
    if (outcome === "Aprobada" && !approved.has(c.id)) {
      approved.add(c.id);
      earned += c.credits;
    }
  }
  return { registered, earned, average: weight ? points / weight : null };
}
const format = new Intl.NumberFormat("es-CO", {
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
});
export function averageLabel(value: number | null) {
  return value === null ? "Sin promedio" : format.format(value);
}

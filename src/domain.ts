import { validGraph } from "./dependencies";
import { z } from "zod";
export const name = z.string().trim().min(1).max(100);
const id = z.uuid();
const course = z.strictObject({
  id,
  name,
  code: z.string().trim().max(30),
  credits: z.number().int().min(0).max(999),
  level: name.optional(),
});
const term = z.strictObject({ id, name, summer: z.boolean() });
const unique = (ids: string[]) => new Set(ids).size === ids.length;
export const schema = z
  .strictObject({
    id,
    name,
    totalCredits: z.number().int().positive().optional(),
    terms: z.array(term),
    courses: z.array(course),
    attempts: z.array(
      z.strictObject({
        id,
        termId: id,
        courseId: id,
        status: z.enum(["planned", "active", "finished", "cancelled"]),
        grade: z.number().optional(),
      }),
    ),
    dependencies: z.array(
      z.strictObject({
        from: id,
        to: id,
        kind: z.enum([
          "required",
          "recommended",
          "concurrent",
          "suggestedConcurrent",
        ]),
        origin: z.enum(["personal", "institutional"]).optional(),
      }),
    ),
    settings: z
      .strictObject({ min: z.number(), max: z.number(), passing: z.number() })
      .refine((s) => s.min < s.max && s.passing >= s.min && s.passing <= s.max),
  })
  .refine((p) => {
    const courses = new Set(p.courses.map((c) => c.id)),
      terms = new Set(p.terms.map((t) => t.id));
    return (
      p.attempts.every(
        (a) =>
          a.grade === undefined ||
          (a.status === "finished" &&
            a.grade >= p.settings.min &&
            a.grade <= p.settings.max),
      ) &&
      unique([...p.terms, ...p.courses, ...p.attempts].map((x) => x.id)) &&
      unique(p.terms.map((t) => t.name.toLowerCase())) &&
      unique(p.attempts.map((a) => a.termId + a.courseId)) &&
      p.attempts.every((a) => terms.has(a.termId) && courses.has(a.courseId)) &&
      unique(p.dependencies.map((d) => d.from + d.to)) &&
      validGraph(p.dependencies) &&
      p.dependencies.every(
        (d) => d.from !== d.to && courses.has(d.from) && courses.has(d.to),
      )
    );
  });
export type Plan = z.infer<typeof schema>;
export const backup = z.strictObject({ version: z.literal(1), plan: schema });
export const uid = () => crypto.randomUUID();
export function createPlan(title: string, source?: Plan): Plan {
  if (!source)
    return schema.parse({
      id: uid(),
      name: title,
      terms: [],
      courses: [],
      attempts: [],
      dependencies: [],
      settings: { min: 0, max: 5, passing: 3 },
    });
  // Nested IDs are scoped to the plan, which is persisted as a single document.
  return schema.parse({ ...source, id: uid(), name: title });
}
export function template(source: Plan, title: string) {
  const copy = createPlan(title, source);
  for (const c of copy.courses) {
    const first = copy.terms.find((t) =>
      copy.attempts.some((a) => a.courseId === c.id && a.termId === t.id),
    );
    c.level ??= first?.name;
  }
  copy.attempts = copy.attempts.map(({ id, termId, courseId }) => ({
    id,
    termId,
    courseId,
    status: "planned",
  }));
  return copy;
}
export function example() {
  const p = createPlan("Ingeniería de Software");
  for (const [i, names] of [
    ["Programación I", "Matemáticas discretas"],
    ["Programación II", "Bases de datos"],
  ].entries()) {
    const t = { id: uid(), name: "Semestre " + (i + 1), summer: false };
    p.terms.push(t);
    for (const n of names) {
      const c = { id: uid(), name: n, code: "", credits: 3, level: t.name };
      p.courses.push(c);
      p.attempts.push({
        id: uid(),
        termId: t.id,
        courseId: c.id,
        status: "planned",
      });
    }
  }
  p.dependencies.push({
    from: p.courses[0].id,
    to: p.courses[2].id,
    kind: "required",
  });
  return p;
}

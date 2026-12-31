import type { Plan } from "./domain";
type Edge = { from: string; to: string; kind: string };
export function validGraph(edges: Edge[]) {
  const outgoing = new Map<string, string[]>(),
    degree = new Map<string, number>();
  for (const { from, to, kind } of edges) {
    if (kind !== "required") continue;
    const list = outgoing.get(from) ?? [];
    list.push(to);
    outgoing.set(from, list);
    if (!degree.has(from)) degree.set(from, 0);
    degree.set(to, (degree.get(to) ?? 0) + 1);
  }
  const queue = [...degree.keys()].filter((id) => !degree.get(id));
  for (const id of queue) {
    for (const next of outgoing.get(id) ?? []) {
      const count = degree.get(next)! - 1;
      degree.set(next, count);
      if (!count) queue.push(next);
    }
  }
  return queue.length === degree.size;
}
export type Evaluation = {
  blockers: string[];
  conditions: string[];
  warnings: string[];
  companions: string[];
};
export function evaluate(p: Plan) {
  const results = new Map<string, Evaluation>();
  const passed = new Set<string>(),
    possible = new Set<string>();
  const names = new Map(
    p.courses.map((c) => [c.id, c.code ? c.code + " · " + c.name : c.name]),
  );
  const requirements = (id: string) =>
    p.dependencies.filter((d) => d.to === id);
  for (const term of p.terms) {
    const attempts = p.attempts.filter((a) => a.termId === term.id);
    const current = attempts.filter(
      (a) => a.status === "planned" || a.status === "active",
    );
    const same = new Map(current.map((a) => [a.courseId, a]));
    // Remove infeasible members until every remaining simultaneous group is viable.
    function feasible(prior: Set<string>) {
      const candidates = new Set(same.keys());
      let changed = true;
      while (changed) {
        changed = false;
        for (const id of candidates) {
          if (
            requirements(id).some(
              (d) =>
                (d.kind === "required" || d.kind === "concurrent") &&
                !prior.has(d.from) &&
                !(d.kind === "concurrent" && candidates.has(d.from)),
            )
          ) {
            candidates.delete(id);
            changed = true;
          }
        }
      }
      return candidates;
    }
    const now = feasible(passed),
      future = feasible(possible);
    for (const a of current) {
      const check: Evaluation = {
        blockers: [],
        conditions: [],
        warnings: [],
        companions: [],
      };
      const group = new Set([a.courseId]);
      for (const target of group) {
        for (const d of requirements(target)) {
          if (passed.has(d.from)) continue;
          const concurrent =
            d.kind === "concurrent" || d.kind === "suggestedConcurrent";
          const peer = concurrent ? same.get(d.from) : undefined;
          const name = names.get(d.from)!;
          const prefix =
            target === a.courseId ? "" : names.get(target) + " requiere ";
          const action =
            prefix +
            name +
            (concurrent
              ? " en el mismo periodo o aprobada antes"
              : " aprobada antes");
          if (d.kind === "recommended" || d.kind === "suggestedConcurrent") {
            if (!peer || !now.has(d.from)) check.warnings.push(action);
          } else if (peer && now.has(d.from)) {
            if (peer.status === "planned" && d.from !== a.courseId)
              check.companions.push(peer.id);
            if (peer.status === "planned") group.add(d.from);
          } else if (possible.has(d.from) || (peer && future.has(d.from)))
            check.conditions.push(action);
          else check.blockers.push(action);
        }
      }
      results.set(a.id, check);
    }
    for (const id of future) possible.add(id);
    for (const a of attempts) {
      if (a.status !== "finished") continue;
      if (a.grade === undefined) possible.add(a.courseId);
      else if (a.grade >= p.settings.passing) {
        passed.add(a.courseId);
        possible.add(a.courseId);
      }
    }
  }
  return results;
}
export function isRelated(plan: Plan, selected: string, id: string) {
  return plan.dependencies.some(
    (d) =>
      (d.from === selected && d.to === id) ||
      (d.to === selected && d.from === id),
  );
}

import { useRef, useEffect, useState } from "react";
import type { Plan } from "./domain";
import type { RecordRow } from "./grades";
import { Connections } from "./Connections";
export default function Curriculum({
  plan,
  rows,
  rules,
  selected,
  select,
}: {
  selected: string;
  select: (id: string) => void;
  plan: Plan;
  rows: RecordRow[];
  rules: (id: string) => void;
}) {
  const matrix = useRef<HTMLDivElement>(null);
  const edges = plan.dependencies.filter(
    (d) => d.from === selected || d.to === selected,
  );
  return (
    <section className="curriculum" data-focused={!!selected}>
      <Connections
        plan={plan}
        selected={selected}
        select={select}
        rules={rules}
      />
      <div className="matrix" ref={matrix}>
        {selected && <Links matrix={matrix} edges={edges} />}
        {plan.terms.map((t) => (
          <section key={t.id}>
            <h3>{t.name}</h3>
            {rows
              .filter((r) => r.attempt.termId === t.id)
              .map(({ course: c, attempt: a, outcome }) => (
                <button
                  key={a.id}
                  aria-pressed={selected === c.id}
                  data-course={c.id}
                  data-related={
                    c.id !== selected &&
                    edges.some((d) => d.from === c.id || d.to === c.id)
                  }
                  data-result={outcome}
                  onClick={() => select(c.id)}
                >
                  {c.name}
                  {c.id !== selected &&
                    edges
                      .filter((d) => d.from === c.id || d.to === c.id)
                      .map((d) => {
                        const optional =
                          d.kind === "recommended" ||
                          d.kind === "suggestedConcurrent";
                        return (
                          <span key={d.from + d.to}>
                            {d.from === c.id
                              ? optional
                                ? "→ Recomendada para la selección"
                                : "→ Requisito de la selección"
                              : optional
                                ? "← Tiene la selección como recomendación"
                                : "← Depende de la selección"}
                          </span>
                        );
                      })}
                  <span>
                    {c.credits} cr. · {outcome}{" "}
                    {a.grade?.toLocaleString("es-CO")}
                  </span>
                </button>
              ))}
          </section>
        ))}
      </div>
    </section>
  );
}

function Links({
  matrix,
  edges,
}: {
  matrix: React.RefObject<HTMLDivElement | null>;
  edges: Plan["dependencies"];
}) {
  const [paths, setPaths] = useState<{ line: string; kind: string }[]>([]);
  useEffect(() => {
    const root = matrix.current!;
    const nodes = Array.from(
      root.querySelectorAll<HTMLElement>("[data-course]"),
    );
    function draw() {
      const origin = root.getBoundingClientRect();
      const boxes = nodes.map((node) => {
        const r = node.getBoundingClientRect();
        return {
          id: node.dataset.course,
          left: r.left - origin.left,
          right: r.right - origin.left,
          y: r.top - origin.top + r.height / 2,
          top: node.parentElement!.getBoundingClientRect().top - origin.top,
        };
      });
      const next = [];
      for (const edge of edges) {
        // Connect the closest pair when the same course has multiple attempts.
        const pairs = boxes
          .filter((a) => a.id === edge.from)
          .flatMap((a) =>
            boxes
              .filter((b) => b.id === edge.to)
              .map((b) => ({
                a,
                b,
                distance: Math.hypot(a.left - b.left, a.y - b.y),
              })),
          );
        const pair = pairs.sort((a, b) => a.distance - b.distance)[0];
        if (!pair) continue;
        const { a, b } = pair;
        const direction = a.left <= b.left ? 1 : -1;
        const start = direction === 1 ? a.right : a.left;
        const end =
          a.left === b.left ? a.right : direction === 1 ? b.left : b.right;
        const x = start + direction * 14;
        const finish = end + (a.left === b.left ? 14 : -direction * 14);
        const route =
          Math.abs(x - finish) < 2
            ? ""
            : " V" + (Math.min(a.top, b.top) + 5) + " H" + finish;
        next.push({
          kind: edge.kind,
          line:
            "M" +
            start +
            " " +
            a.y +
            " H" +
            x +
            route +
            " V" +
            b.y +
            " H" +
            end,
        });
      }
      setPaths(next);
    }
    const observer = new ResizeObserver(draw);
    observer.observe(root);
    nodes.forEach((n) => observer.observe(n));
    draw();
    return () => observer.disconnect();
  }, [matrix, edges]);
  return (
    <svg className="links" aria-hidden="true">
      <defs>
        <marker
          id="tip"
          viewBox="0 0 8 8"
          refX="8"
          refY="4"
          markerWidth="5"
          markerHeight="5"
          orient="auto"
        >
          <path fill="context-stroke" d="M0 0 L8 4 L0 8Z" />
        </marker>
      </defs>
      {paths.map(({ line, kind }, i) => (
        <path
          key={i}
          d={line}
          data-kind={kind}
          fill="none"
          strokeWidth="2"
          markerEnd="url(#tip)"
        />
      ))}
    </svg>
  );
}

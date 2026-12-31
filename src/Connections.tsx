import { useRef, useEffect } from "react";
import { records } from "./grades";
import type { Plan } from "./domain";
import { ArrowRight, Link2 } from "lucide-react";
const labels = {
  required: "Prerrequisito",
  recommended: "Recomendación",
  concurrent: "Correquisito",
  suggestedConcurrent: "Correquisito recomendado",
};
export function Connections({
  plan,
  selected,
  select,
  rules,
}: {
  plan: Plan;
  selected: string;
  select: (id: string) => void;
  rules: (id: string) => void;
}) {
  const panel = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (
      selected &&
      !(
        panel.current?.closest(".curriculum") &&
        window.matchMedia("(min-width:851px)").matches
      )
    )
      panel.current?.scrollIntoView({ block: "nearest" });
  }, [selected]);
  const attempts = records(plan);
  const course = plan.courses.find((c) => c.id === selected);
  const incoming = plan.dependencies.filter((d) => d.to === selected);
  const outgoing = plan.dependencies.filter((d) => d.from === selected);
  return (
    <div ref={panel} className="connections" aria-live="polite">
      {course ? (
        <>
          <div className="row">
            <strong>{course.name}</strong>
          </div>
          {[...incoming, ...outgoing].map((d) => (
            <div className="chain" data-kind={d.kind} key={d.from + d.to}>
              <span>{labels[d.kind]}</span>
              {[d.from, d.to].map((id) => (
                <span key={id}>
                  {id === d.to && <ArrowRight aria-label="para" />}
                  <button disabled={id === selected} onClick={() => select(id)}>
                    {plan.courses.find((c) => c.id === id)?.name}
                  </button>
                  {id !== selected && (
                    <em>
                      {attempts
                        .filter((r) => r.course.id === id)
                        .map((r) => r.term + " · " + r.outcome)
                        .join(" / ")}
                    </em>
                  )}
                </span>
              ))}
            </div>
          ))}
          {!incoming.length &&
            !outgoing.length &&
            "Sin relaciones registradas."}{" "}
          <div className="actions">
            <button onClick={() => rules(selected)}>
              <Link2 />
              Editar requisitos
            </button>
            <button onClick={() => select("")}>Limpiar selección</button>
          </div>
        </>
      ) : (
        <>
          Selecciona una asignatura para ver sus requisitos y las materias que
          dependen de ella.
        </>
      )}
    </div>
  );
}

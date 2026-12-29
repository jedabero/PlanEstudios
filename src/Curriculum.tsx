import { useState } from "react";
import type { Plan } from "./domain";
import type { RecordRow } from "./grades";
import { ArrowRight, Link2 } from "lucide-react";
const labels = {
  required: "Prerrequisito",
  recommended: "Recomendación",
  concurrent: "Correquisito",
  suggestedConcurrent: "Correquisito recomendado",
};
export default function Curriculum({
  plan,
  rows,
  rules,
}: {
  plan: Plan;
  rows: RecordRow[];
  rules: (id: string) => void;
}) {
  const [selected, select] = useState("");
  const course = plan.courses.find((c) => c.id === selected);
  const incoming = plan.dependencies.filter((d) => d.to === selected);
  const outgoing = plan.dependencies.filter((d) => d.from === selected);
  const related = (id: string) =>
    incoming.some((d) => d.from === id) || outgoing.some((d) => d.to === id);
  return (
    <section className="curriculum">
      <div className="connections">
        {course ? (
          <>
            <div className="row">
              <strong>{course.name}</strong>
              <div className="actions">
                <button onClick={() => rules(selected)}>
                  <Link2 />
                  Editar requisitos
                </button>
                <button onClick={() => select("")}>Limpiar selección</button>
              </div>
            </div>
            {[...incoming, ...outgoing].map((d) => (
              <div className="chain" key={d.from + d.to}>
                <span>{labels[d.kind]}</span>
                {[d.from, d.to].map((id) => (
                  <span key={id}>
                    {id === d.to && <ArrowRight aria-label="para" />}
                    <button
                      disabled={id === selected}
                      onClick={() => select(id)}
                    >
                      {plan.courses.find((c) => c.id === id)?.name}
                    </button>
                  </span>
                ))}
              </div>
            ))}
            {!incoming.length &&
              !outgoing.length &&
              "Sin relaciones registradas."}
          </>
        ) : (
          <>
            Selecciona una asignatura para ver sus requisitos y las materias que
            dependen de ella.
          </>
        )}
      </div>
      <div className="matrix">
        {plan.terms.map((t) => (
          <section key={t.id}>
            <h3>{t.name}</h3>
            {rows
              .filter((r) => r.attempt.termId === t.id)
              .map(({ course: c, attempt: a, outcome }) => (
                <button
                  key={a.id}
                  aria-pressed={selected === c.id}
                  data-related={related(c.id)}
                  data-result={outcome}
                  onClick={() => select(c.id)}
                >
                  {c.name}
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

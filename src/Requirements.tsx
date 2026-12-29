import { useState } from "react";
import { type Plan, schema } from "./domain";
import { type Evaluation } from "./dependencies";
import { save } from "./repository";
const types = {
  required: "Prerrequisito obligatorio",
  recommended: "Prerrequisito recomendado",
  concurrent: "Correquisito obligatorio",
  suggestedConcurrent: "Correquisito recomendado",
};
export function Feedback({ check }: { check?: Evaluation }) {
  if (!check) return null;
  const { blockers, conditions, warnings, companions } = check;
  return (
    <div className="feedback">
      {blockers.map((m) => (
        <div className="blocked" key={m}>
          Bloqueada · Falta {m}
        </div>
      ))}
      {conditions.map((m) => (
        <div className="condition" key={m}>
          Proyección condicionada · Falta {m}
        </div>
      ))}
      {warnings.map((m) => (
        <div className="condition" key={m}>
          Recomendación · {m}
        </div>
      ))}
      {!blockers.length && !conditions.length && (
        <div>
          {companions.length ? "Matrícula conjunta" : "Requisitos cumplidos"}
        </div>
      )}
    </div>
  );
}
export function Requirements({
  plan,
  revision,
  to,
  close,
}: {
  plan: Plan;
  revision: number;
  to: string;
  close: () => void;
}) {
  const [edges, setEdges] = useState(plan.dependencies);
  const [error, report] = useState("");
  const [busy, setBusy] = useState(false);
  const courses = plan.courses.filter((c) => c.id !== to);
  const change = (from: string, edge?: Plan["dependencies"][number]) => {
    const rest = edges.filter((d) => d.from !== from || d.to !== to);
    setEdges(edge ? [...rest, edge] : rest);
    report("");
  };
  return (
    <dialog
      className="requirements"
      ref={(d) => {
        if (d && !d.open) d.showModal();
      }}
      onCancel={close}
    >
      <h2>Requisitos de {plan.courses.find((c) => c.id === to)?.name}</h2>
      <p>
        Se aplican a todos los intentos de esta asignatura. Las recomendaciones
        permiten continuar.
      </p>
      {!courses.length && (
        <p>Agrega otra asignatura al plan para crear una relación.</p>
      )}
      {courses.map((c) => {
        const edge = edges.find((d) => d.from === c.id && d.to === to);
        return (
          <fieldset key={c.id}>
            <legend>
              {c.code} {c.name}
            </legend>
            <select
              aria-label={"Relación con " + c.name}
              value={edge?.kind ?? ""}
              onChange={(e) => {
                const kind = e.target.value;
                if (
                  kind === "required" ||
                  kind === "recommended" ||
                  kind === "concurrent" ||
                  kind === "suggestedConcurrent"
                )
                  change(c.id, {
                    from: c.id,
                    to,
                    kind,
                    origin: edge?.origin ?? "personal",
                  });
                else change(c.id);
              }}
            >
              <option value="">Sin requisito</option>
              {Object.entries(types).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
            {edge && (
              <select
                aria-label={"Origen de " + c.name}
                value={edge.origin ?? "institutional"}
                onChange={(e) =>
                  change(c.id, {
                    ...edge,
                    origin:
                      e.target.value === "personal"
                        ? "personal"
                        : "institutional",
                  })
                }
              >
                <option value="personal">Personal</option>
                <option value="institutional">Institucional</option>
              </select>
            )}
          </fieldset>
        );
      })}
      {error && <p role="alert">{error}</p>}
      <div className="actions">
        <button
          disabled={busy}
          className="primary"
          onClick={async () => {
            const next = { ...plan, dependencies: edges };
            if (!schema.safeParse(next).success)
              return report(
                "Los prerrequisitos obligatorios forman un ciclo. Revisa las relaciones.",
              );
            setBusy(true);
            try {
              await save(next, revision);
              close();
            } catch {
              report("No se pudo guardar. Vuelve a abrir los requisitos.");
              setBusy(false);
            }
          }}
        >
          Guardar requisitos
        </button>
        <button onClick={close}>Cancelar</button>
      </div>
    </dialog>
  );
}

import { ChartNoAxesCombined, BookOpen, GraduationCap } from "lucide-react";
import { evaluate } from "./dependencies";
import { Feedback } from "./Requirements";
import { useState } from "react";
import { schema, type Plan } from "./domain";
import { save } from "./repository";
import {
  averageLabel,
  states,
  totals,
  type Attempt,
  type RecordRow,
} from "./grades";
export function Summary({
  rows,
  overall = false,
}: {
  rows: RecordRow[];
  overall?: boolean;
}) {
  const { registered, earned, average } = totals(rows);
  return (
    <div className={overall ? "metrics" : "stats"}>
      <span>
        {overall && <ChartNoAxesCombined aria-hidden="true" />}{" "}
        {overall ? "Promedio acumulado" : "Promedio"}{" "}
        <strong>{averageLabel(average)}</strong>
      </span>
      <span>
        {overall && <BookOpen aria-hidden="true" />} Créditos inscritos{" "}
        <strong>{registered}</strong>
      </span>
      <span>
        {overall && <GraduationCap aria-hidden="true" />} Créditos aprobados{" "}
        <strong>{earned}</strong>
      </span>
    </div>
  );
}
export function AcademicDialog({
  plan,
  revision,
  row,
  close,
}: {
  plan: Plan;
  revision: number;
  row?: RecordRow;
  close: () => void;
}) {
  const [status, setStatus] = useState<Attempt["status"]>(
    row?.attempt.status ?? "planned",
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const activating =
    row && status === "active" && row.attempt.status !== "active";
  const preview = activating
    ? evaluate({
        ...plan,
        attempts: plan.attempts.map((a) =>
          a.id === row.attempt.id
            ? { ...a, status: "active", grade: undefined }
            : a,
        ),
      }).get(row.attempt.id)
    : undefined;
  const companions = plan.attempts.filter((a) =>
    preview?.companions.includes(a.id),
  );
  const { min, max, passing } = plan.settings;
  return (
    <dialog
      ref={(d) => {
        if (d && !d.open) d.showModal();
      }}
      onCancel={close}
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const next = structuredClone(plan);
          if (row) {
            const a = next.attempts.find((a) => a.id === row.attempt.id)!;
            if (preview) {
              if (preview.blockers.length || preview.conditions.length)
                return setError(
                  "Resuelve los requisitos obligatorios antes de pasar a en curso.",
                );
              for (const peer of next.attempts)
                if (preview.companions.includes(peer.id))
                  peer.status = "active";
            }
            a.status = status;
            delete a.grade;
            if (status === "finished" && data.get("grade") !== "")
              a.grade = Number(data.get("grade"));
          } else
            next.settings = {
              min: Number(data.get("min")),
              max: Number(data.get("max")),
              passing: Number(data.get("passing")),
            };
          if (!schema.safeParse(next).success)
            return setError(
              "El mínimo debe ser menor que el máximo. La nota aprobatoria y todas las notas existentes deben quedar dentro de la escala.",
            );
          setBusy(true);
          try {
            await save(next, revision);
            close();
          } catch {
            setError(
              "No se pudo guardar. Cierra y vuelve a abrir el formulario para revisar los datos.",
            );
            setBusy(false);
          }
        }}
      >
        <h2>{row?.course.name ?? "Escala de notas"}</h2>
        {row ? (
          <>
            <p>{row.term}</p>
            <label>
              Estado
              <select
                value={status}
                onChange={(e) => {
                  const choice = Object.keys(states).find(
                    (k) => k === e.target.value,
                  );
                  if (
                    choice === "finished" ||
                    choice === "planned" ||
                    choice === "cancelled" ||
                    choice === "active"
                  )
                    setStatus(choice);
                }}
              >
                {Object.entries(states).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <Feedback check={preview} />
            {!!companions.length && (
              <label>
                <input type="checkbox" required /> Pasar también a «En curso»{" "}
                {companions
                  .map(
                    (a) => plan.courses.find((c) => c.id === a.courseId)?.name,
                  )
                  .join(", ")}
                .
              </label>
            )}
            {status === "finished" ? (
              <label>
                Nota definitiva
                <input
                  name="grade"
                  type="number"
                  step="any"
                  min={min}
                  max={max}
                  defaultValue={row.attempt.grade}
                  placeholder="Pendiente"
                />
                De {min} a {max}. Deja el campo vacío si aún no tienes la nota.
              </label>
            ) : (
              row.attempt.grade !== undefined && (
                <p>Al guardar este estado se eliminará la nota definitiva.</p>
              )
            )}
          </>
        ) : (
          <>
            <p>
              Los cambios recalculan la aprobación de todas las asignaturas de
              este plan.
            </p>
            <label>
              Mínimo
              <input
                name="min"
                type="number"
                step="any"
                required
                defaultValue={min}
              />
            </label>
            <label>
              Máximo
              <input
                name="max"
                type="number"
                step="any"
                required
                defaultValue={max}
              />
            </label>
            <label>
              Nota aprobatoria
              <input
                name="passing"
                type="number"
                step="any"
                required
                defaultValue={passing}
              />
            </label>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <button disabled={busy} className="primary">
          Guardar
        </button>
        <button type="button" onClick={close}>
          Cancelar
        </button>
      </form>
    </dialog>
  );
}

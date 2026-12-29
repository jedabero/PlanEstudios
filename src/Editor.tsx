import { useForm } from "@tanstack/react-form";
import { useState } from "react";
import { X } from "lucide-react";
import { createPlan, example, name, template, uid, type Plan } from "./domain";
import { save, saveProfile } from "./repository";
export type Mode =
  | "Nuevo plan"
  | "Renombrar"
  | "Nuevo periodo"
  | "Nueva asignatura"
  | "Perfil local";
type Item = { id: string; plan: Plan; revision: number };
export function Editor({
  mode,
  item,
  items,
  student,
  termId,
  close,
}: {
  mode: Mode;
  item?: Item;
  items: Item[];
  student: string;
  termId: string;
  close: (id?: string) => void;
}) {
  const [error, setError] = useState("");
  const p = item?.plan;
  const form = useForm({
    defaultValues: {
      title:
        mode === "Perfil local"
          ? student
          : mode === "Renombrar"
            ? (p?.name ?? "")
            : "",
      source: "",
      code: "",
      credits: "3",
      summer: false,
      existing: "",
    },
    onSubmit: async ({ value: v }) => {
      try {
        if (mode === "Perfil local") {
          await saveProfile(v.title.trim());
          close();
          return;
        }
        const title = v.title.trim();
        if (!v.existing && !name.safeParse(title).success)
          return setError("Escribe un nombre.");
        if (mode === "Nuevo plan") {
          const source =
            v.source === "example"
              ? example()
              : items.find((i) => i.id === v.source)?.plan;
          const next = source ? template(source, title) : createPlan(title);
          await save(next);
          close(next.id);
          return;
        }
        if (!p) return;
        const next = structuredClone(p);
        if (mode === "Renombrar") next.name = title;
        if (mode === "Nuevo periodo") {
          if (
            next.terms.some((t) => t.name.toLowerCase() === title.toLowerCase())
          )
            return setError("Ya existe un periodo con ese nombre.");
          next.terms.push({ id: uid(), name: title, summer: v.summer });
        }
        if (mode === "Nueva asignatura") {
          const courseId = v.existing || uid();
          if (!v.existing)
            next.courses.push({
              id: courseId,
              name: title,
              code: v.code.trim(),
              credits: Number(v.credits),
            });
          next.attempts.push({
            id: uid(),
            termId,
            courseId,
            status: "planned",
          });
        }
        await save(next, item?.revision);
        close();
      } catch (e) {
        setError(
          e instanceof Error && e.message.startsWith("El plan")
            ? e.message
            : "No se pudo guardar. Revisa los datos y el almacenamiento del navegador.",
        );
      }
    },
  });
  const available = p?.courses.filter(
    (c) => !p.attempts.some((a) => a.courseId === c.id && a.termId === termId),
  );
  return (
    <dialog
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      onCancel={() => close()}
      aria-label={mode}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void form.handleSubmit();
        }}
      >
        <div className="row">
          <h2>{mode}</h2>
          <button type="button" aria-label="Cerrar" onClick={() => close()}>
            <X />
          </button>
        </div>
        {mode === "Nueva asignatura" && !!available?.length && (
          <form.Field name="existing">
            {(f) => (
              <label>
                Asignatura
                <select
                  value={f.state.value}
                  onChange={(e) => f.handleChange(e.target.value)}
                >
                  <option value="">Crear nueva</option>
                  {available.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.code}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </form.Field>
        )}
        <form.Subscribe selector={(s) => s.values.existing}>
          {(existing) =>
            existing ? null : (
              <>
                <form.Field name="title">
                  {(f) => (
                    <label>
                      {mode === "Perfil local" ? "Nombre opcional" : "Nombre"}
                      <input
                        maxLength={100}
                        required={mode !== "Perfil local"}
                        value={f.state.value}
                        onChange={(e) => f.handleChange(e.target.value)}
                      />
                    </label>
                  )}
                </form.Field>
                {mode === "Nueva asignatura" && (
                  <>
                    <form.Field name="code">
                      {(f) => (
                        <label>
                          Código (opcional)
                          <input
                            maxLength={30}
                            value={f.state.value}
                            onChange={(e) => f.handleChange(e.target.value)}
                          />
                        </label>
                      )}
                    </form.Field>
                    <form.Field name="credits">
                      {(f) => (
                        <label>
                          Créditos
                          <input
                            required
                            type="number"
                            min="0"
                            max="999"
                            value={f.state.value}
                            onChange={(e) => f.handleChange(e.target.value)}
                          />
                        </label>
                      )}
                    </form.Field>
                  </>
                )}
              </>
            )
          }
        </form.Subscribe>
        {mode === "Nuevo plan" && (
          <form.Field name="source">
            {(f) => (
              <label>
                Pensum de partida
                <select
                  value={f.state.value}
                  onChange={(e) => f.handleChange(e.target.value)}
                >
                  <option value="">Empezar desde cero</option>
                  <option value="example">
                    Ingeniería de Software · Ejemplo
                  </option>
                  {items.map((i) => (
                    <option key={i.id} value={i.id}>
                      Copiar {i.plan.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </form.Field>
        )}
        {mode === "Nuevo periodo" && (
          <form.Field name="summer">
            {(f) => (
              <label>
                <input
                  type="checkbox"
                  checked={f.state.value}
                  onChange={(e) => f.handleChange(e.target.checked)}
                />{" "}
                Intersemestral
              </label>
            )}
          </form.Field>
        )}
        {error && <p role="alert">{error}</p>}
        <form.Subscribe selector={(s) => s.isSubmitting}>
          {(busy) => (
            <button className="primary" disabled={busy}>
              Guardar
            </button>
          )}
        </form.Subscribe>
      </form>
    </dialog>
  );
}

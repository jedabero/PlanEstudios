import { lazy, Suspense, useState } from "react";
import {
  Columns3,
  ChevronDown,
  Grid2X2,
  List,
  ArrowUp,
  ArrowDown,
  ArrowRightLeft,
  Plus,
  Undo2,
  Clock,
  CheckCircle2,
  XCircle,
  PlayCircle,
  Ban,
  LockKeyhole,
  GripVertical,
} from "lucide-react";
import type { Plan } from "./domain";
import { type RecordRow, totals } from "./grades";
import { evaluate, isRelated } from "./dependencies";
import { Feedback } from "./Requirements";
import { Summary } from "./Academic";
import { loadCredits, previewMove } from "./movement";
import { save } from "./repository";
import { Connections } from "./Connections";
import "./board.css";

const History = lazy(() => import("./History"));
const Curriculum = lazy(() => import("./Curriculum"));
type Props = {
  scale: () => void;
  plan: Plan;
  revision: number;
  rows: RecordRow[];
  add: (id: string) => void;
  rules: (id: string) => void;
  edit: (row: RecordRow) => void;
  reorder: (i: number, step: number) => void;
};
const icons = {
  Planificada: Clock,
  "En curso": PlayCircle,
  Cancelada: Ban,
  Aprobada: CheckCircle2,
  Reprobada: XCircle,
  "Nota pendiente": Clock,
};
export default function Board({
  plan: p,
  scale,
  revision,
  rows,
  add,
  rules,
  edit,
  reorder,
}: Props) {
  const [expanded, expand] = useState(false);
  const [view, setView] = useState("Tablero");
  const [focusCourse, focus] = useState("");
  const [selected, select] = useState("");
  const [drag, dragging] = useState("");
  const [hover, highlight] = useState("");
  const [intent, request] = useState<{
    id: string;
    target: string;
    revision: number;
  }>();
  const [undo, remember] = useState<{
    id: string;
    from: string;
    revision: number;
    name: string;
  }>();
  const [goal, setGoal] = useState(false);
  const [error, report] = useState("");
  const [busy, wait] = useState(false);
  const active = selected || p.terms[0]?.id;
  const checks = evaluate(p);
  const earned = totals(rows).earned;
  const row = rows.find((r) => r.attempt.id === intent?.id);
  const destinations = p.terms.filter((t) => t.id !== row?.attempt.termId);
  const preview = intent && previewMove(p, intent.id, intent.target);
  function begin(id: string, target: string) {
    report("");
    request({ id, target, revision });
  }
  async function write(next: Plan, onSuccess: () => void) {
    wait(true);
    report("");
    try {
      await save(next, revision);
      onSuccess();
    } catch {
      report(
        "No se pudo guardar. Comprueba el almacenamiento o vuelve a abrir el tablero si cambió en otra pestaña.",
      );
    } finally {
      wait(false);
    }
  }
  function close() {
    request(undefined);
    setGoal(false);
    report("");
  }
  return (
    <section aria-label="Tablero de periodos">
      <div className="overview" data-expanded={expanded}>
        <button
          className="summary-toggle"
          aria-expanded={expanded}
          onClick={() => expand(!expanded)}
        >
          Resumen académico <ChevronDown />
        </button>
        <Summary rows={rows} overall />
        <div className="target">
          {p.totalCredits && (
            <>
              <progress
                aria-label="Avance en créditos"
                value={earned}
                max={p.totalCredits}
              />
              <span>
                {Math.floor((earned / p.totalCredits) * 100)} % · {earned} de{" "}
                {p.totalCredits} créditos
              </span>
            </>
          )}
          <button onClick={() => setGoal(true)}>
            {p.totalCredits ? "Editar meta" : "Definir total de créditos"}
          </button>
        </div>
      </div>
      <div className="switcher">
        <div role="group" aria-label="Vista del plan">
          {[
            { name: "Tablero", Icon: Columns3 },
            { name: "Pensum", Icon: Grid2X2 },
            { name: "Historial", Icon: List },
          ].map(({ name, Icon }) => (
            <button
              key={name}
              aria-pressed={view === name}
              onClick={() => setView(name)}
            >
              <Icon />
              {name}
            </button>
          ))}
        </div>
        <button className="scale" onClick={scale}>
          Escala de notas · {p.settings.min} a {p.settings.max} · Aprueba con{" "}
          {p.settings.passing}
        </button>
      </div>
      <div className="toolbar">
        {undo && undo.revision === revision && (
          <div role="status" className="actions">
            {undo.name} se movió
            <button
              disabled={busy}
              onClick={() => {
                const back = previewMove(p, undo.id, undo.from);
                if (back)
                  void write(back.next, () => {
                    select(undo.from);
                    remember(undefined);
                  });
              }}
            >
              <Undo2 />
              Deshacer
            </button>
          </div>
        )}
      </div>
      {!intent && !goal && error && <p role="alert">{error}</p>}
      {view === "Historial" ? (
        <Suspense fallback="Cargando historial…">
          <History rows={rows} />
        </Suspense>
      ) : view === "Pensum" ? (
        <Suspense fallback="Cargando pensum…">
          <Curriculum
            selected={focusCourse}
            select={focus}
            plan={p}
            rows={rows}
            rules={rules}
          />
        </Suspense>
      ) : (
        <>
          {!!p.terms.length && (
            <label className="mobile-term">
              Periodo visible
              <select value={active} onChange={(e) => select(e.target.value)}>
                {p.terms.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          {focusCourse && (
            <Connections
              plan={p}
              selected={focusCourse}
              select={focus}
              rules={rules}
            />
          )}
          <div className="board">
            {p.terms.map((t, i) => {
              const courses = rows.filter((r) => r.attempt.termId === t.id);
              const target =
                !!drag &&
                t.id !==
                  rows.find((r) => r.attempt.id === drag)?.attempt.termId;
              return (
                <article
                  aria-label={t.name}
                  key={t.id}
                  data-current={active === t.id}
                  data-over={target && hover === t.id}
                  onDragOver={(e) => {
                    if (target) {
                      e.preventDefault();
                      highlight(t.id);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (target) begin(drag, t.id);
                    dragging("");
                    highlight("");
                  }}
                >
                  <div className="row">
                    <small>
                      {t.summer ? "INTERSEMESTRAL" : "PERIODO"}{" "}
                      {String(i + 1).padStart(2, "0")}
                    </small>
                    <div className="actions">
                      <button
                        disabled={!i}
                        aria-label={"Subir " + t.name}
                        onClick={() => reorder(i, -1)}
                      >
                        <ArrowUp />
                      </button>
                      <button
                        disabled={i === p.terms.length - 1}
                        aria-label={"Bajar " + t.name}
                        onClick={() => reorder(i, 1)}
                      >
                        <ArrowDown />
                      </button>
                    </div>
                  </div>
                  <h2>{t.name}</h2>
                  <div className="load">
                    {loadCredits(p, t.id)} créditos · {courses.length}{" "}
                    asignaturas
                  </div>
                  <div className="term-strip" aria-hidden="true">
                    {courses.map((r) => (
                      <i
                        key={r.attempt.id}
                        data-result={r.outcome}
                        style={{ flex: r.course.credits }}
                      />
                    ))}
                  </div>
                  {!!courses.length && (
                    <div className="legend">
                      {Array.from(new Set(courses.map((c) => c.outcome))).map(
                        (state) => (
                          <span key={state} data-result={state}>
                            {state} ·{" "}
                            {courses
                              .filter((c) => c.outcome === state)
                              .reduce(
                                (sum, c) => sum + c.course.credits,
                                0,
                              )}{" "}
                            cr.
                          </span>
                        ),
                      )}
                    </div>
                  )}
                  <details className="term-details">
                    <summary>Detalle académico</summary>
                    <Summary rows={courses} />
                  </details>
                  {courses.map((r) => {
                    const { attempt: a, course: c } = r;
                    const movable =
                      a.status === "planned" && p.terms.length > 1;
                    const Icon = icons[r.outcome];
                    return (
                      <section
                        key={a.id}
                        className="subject"
                        data-selected={focusCourse === c.id}
                        data-related={isRelated(p, focusCourse, c.id)}
                        draggable={movable}
                        onDragStart={(e) => {
                          e.dataTransfer.setData("text/plain", a.id);
                          dragging(a.id);
                        }}
                        onDragEnd={() => {
                          dragging("");
                          highlight("");
                        }}
                      >
                        <div className="subject-head">
                          <div className="row">
                            <small>
                              {c.code} {c.credits} cr.
                            </small>
                            {movable ? (
                              <GripVertical aria-label="Arrastrar asignatura" />
                            ) : a.status !== "planned" ? (
                              <LockKeyhole aria-label="Asignatura fija" />
                            ) : null}
                          </div>
                          <h3>
                            <button
                              className="course-title"
                              aria-pressed={focusCourse === c.id}
                              onClick={() =>
                                focus(focusCourse === c.id ? "" : c.id)
                              }
                            >
                              {c.name}
                            </button>
                          </h3>
                        </div>
                        <div className="subject-controls">
                          <button
                            data-result={r.outcome}
                            className={"grade " + a.status}
                            aria-label={
                              r.outcome +
                              " " +
                              (a.grade?.toLocaleString("es-CO") ?? "") +
                              " · Editar intento de " +
                              c.name
                            }
                            onClick={() => edit(r)}
                          >
                            <Icon />
                            {r.outcome} {a.grade?.toLocaleString("es-CO")}
                          </button>
                          <div className="row">
                            <button
                              aria-label={"Requisitos de " + c.name}
                              onClick={() => rules(c.id)}
                            >
                              Requisitos (
                              {
                                p.dependencies.filter((d) => d.to === c.id)
                                  .length
                              }
                              )
                            </button>
                            {movable && (
                              <button
                                aria-label={"Mover " + c.name}
                                onClick={() =>
                                  begin(
                                    a.id,
                                    p.terms.find((d) => d.id !== t.id)!.id,
                                  )
                                }
                              >
                                <ArrowRightLeft />
                                Mover
                              </button>
                            )}
                          </div>
                        </div>{" "}
                        {p.dependencies.some((d) => d.to === c.id) && (
                          <Feedback check={checks.get(a.id)} />
                        )}
                      </section>
                    );
                  })}
                  <button className="add-course" onClick={() => add(t.id)}>
                    <Plus />
                    Nueva asignatura
                  </button>
                </article>
              );
            })}
          </div>
        </>
      )}{" "}
      {(goal || (intent && row)) && (
        <dialog
          ref={(d) => {
            if (d && !d.open) d.showModal();
          }}
          onCancel={close}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (goal) {
                const total = Number(
                  new FormData(e.currentTarget).get("total"),
                );
                void write({ ...p, totalCredits: total || undefined }, close);
              } else if (
                preview &&
                intent &&
                row &&
                intent.revision === revision
              ) {
                const { id, target } = intent;
                void write(preview.next, () => {
                  remember({
                    id,
                    from: row.attempt.termId,
                    revision: revision + 1,
                    name: row.course.name,
                  });
                  select(target);
                  close();
                });
              }
            }}
          >
            {goal ? (
              <>
                <h2>Meta de créditos</h2>
                <label>
                  Total del pensum
                  <input
                    name="total"
                    type="number"
                    min="1"
                    defaultValue={p.totalCredits}
                  />
                </label>
                <p>Deja el campo vacío para ocultar el porcentaje.</p>
              </>
            ) : (
              intent &&
              row && (
                <>
                  <h2>Mover {row.course.name}</h2>
                  <p>Desde {row.term}</p>
                  <label>
                    Periodo de destino
                    <select
                      value={intent.target}
                      onChange={(e) =>
                        request({ ...intent, target: e.target.value })
                      }
                    >
                      {destinations.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <div aria-live="polite">
                    {intent.revision !== revision ? (
                      <p role="alert">
                        El plan cambió. Cierra y vuelve a intentar.
                      </p>
                    ) : preview ? (
                      <>
                        <p>
                          Carga de destino: {loadCredits(p, intent.target)} →{" "}
                          {loadCredits(preview.next, intent.target)} créditos
                        </p>
                        {preview.changes.map((change) => (
                          <div className="impact" key={change.id}>
                            {change.name} · {change.term}
                            <Feedback check={change.check} />
                          </div>
                        ))}
                      </>
                    ) : (
                      <p role="alert">
                        La asignatura ya está en ese periodo. Elige otro
                        destino.
                      </p>
                    )}
                  </div>
                </>
              )
            )}
            {error && <p role="alert">{error}</p>}
            <button
              className="primary"
              disabled={
                busy || (!goal && (!preview || revision !== intent?.revision))
              }
            >
              {goal ? "Guardar meta" : "Confirmar movimiento"}
            </button>
            <button type="button" onClick={close}>
              Cancelar
            </button>
          </form>
        </dialog>
      )}
    </section>
  );
}

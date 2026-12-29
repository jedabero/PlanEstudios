import {
  lazy,
  Suspense,
  Component,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  BookOpen,
  Plus,
  Upload,
  Download,
  UserRound,
  HardDrive,
  Pencil,
  ArrowLeft,
  ArrowUp,
  ArrowDown,
  ArrowUpRight,
} from "lucide-react";
import { readLibrary, save } from "./repository";
import { backup, createPlan, type Plan } from "./domain";
import type { Mode } from "./Editor";
import { evaluate } from "./dependencies";
import { Feedback, Requirements } from "./Requirements";
import { Summary, AcademicDialog } from "./Academic";
import { records, type RecordRow } from "./grades";
const History = lazy(() => import("./History"));
const Editor = lazy(async () => ({
  default: (await import("./Editor")).Editor,
}));

export class Library extends Component<object, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render(): ReactNode {
    return this.state.failed ? (
      <main role="alert">
        No se pudo abrir la biblioteca. Comprueba el acceso al almacenamiento
        local y recarga la página.
      </main>
    ) : (
      <Workspace />
    );
  }
}
function download(p: Plan) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(backup.parse({ version: 1, plan: p }), null, 2)], {
      type: "application/json",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = p.name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function Workspace() {
  const data = useLiveQuery(readLibrary);
  const [selected, select] = useState("");
  const [editor, open] = useState<{ mode: Mode; term?: string }>();
  const [error, report] = useState("");
  const [rules, setRules] = useState<{
    plan: Plan;
    revision: number;
    to: string;
  }>();
  const [academic, edit] = useState<{
    plan: Plan;
    revision: number;
    row?: RecordRow;
  }>();
  const [history, toggle] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  if (!data) return <main>Cargando planes…</main>;
  const { items, student } = data;
  const item = items.find((i) => i.id === selected);
  const p = item?.plan;
  const checks = p ? evaluate(p) : undefined;
  const rows = p ? records(p) : [];
  async function restore(file: File) {
    report("");
    let copy: Plan;
    try {
      const { plan } = backup.parse(JSON.parse(await file.text()));
      copy = createPlan(plan.name, plan);
    } catch {
      return report(
        "Respaldo inválido o versión incompatible. No se importó ningún plan.",
      );
    }
    try {
      await save(copy);
      select(copy.id);
    } catch {
      report("No se pudo guardar la copia en este navegador.");
    }
  }
  async function move(index: number, step: number) {
    if (!item) return;
    const next = structuredClone(item.plan);
    next.terms.splice(index + step, 0, ...next.terms.splice(index, 1));
    try {
      await save(next, item.revision);
      report("");
    } catch {
      report("No se pudo guardar el orden. Inténtalo de nuevo.");
    }
  }
  return (
    <>
      <header>
        <nav className="row">
          <strong>
            <BookOpen /> Plan de estudios
          </strong>
          <button onClick={() => open({ mode: "Perfil local" })}>
            <UserRound />
            {student || "Perfil local"}
          </button>
        </nav>
      </header>
      <main>
        {p && (
          <button
            onClick={() => {
              select("");
              report("");
            }}
          >
            <ArrowLeft /> Mis planes
          </button>
        )}
        <section className="row heading">
          <h1>{p?.name ?? "Mis planes"}</h1>
          <div className="actions">
            {p ? (
              <>
                <button onClick={() => open({ mode: "Renombrar" })}>
                  <Pencil />
                  Renombrar
                </button>
                <button onClick={() => download(p)}>
                  <Download />
                  Exportar
                </button>
                <button
                  className="primary"
                  onClick={() => open({ mode: "Nuevo periodo" })}
                >
                  <Plus />
                  Nuevo periodo
                </button>
              </>
            ) : (
              <>
                <input
                  type="file"
                  hidden
                  accept=".json"
                  ref={input}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (file) void restore(file);
                  }}
                />
                <button onClick={() => input.current?.click()}>
                  <Upload />
                  Importar JSON
                </button>
                <button
                  className="primary"
                  onClick={() => open({ mode: "Nuevo plan" })}
                >
                  <Plus />
                  Nuevo plan
                </button>
              </>
            )}
          </div>
        </section>
        {error && <p role="alert">{error}</p>}
        {p && item && (
          <>
            <Summary rows={rows} overall />
            <div className="row">
              <button onClick={() => edit(item)}>
                Escala de notas · {p.settings.min} a {p.settings.max} · Aprueba
                con {p.settings.passing}
              </button>
              <button aria-expanded={history} onClick={() => toggle(!history)}>
                {history ? "Ocultar historial" : "Ver historial"}
              </button>
            </div>
            {history && (
              <Suspense fallback="Cargando historial…">
                <History key={p.id} rows={rows} />
              </Suspense>
            )}
          </>
        )}
        {rules && <Requirements {...rules} close={() => setRules(undefined)} />}
        {academic && (
          <AcademicDialog {...academic} close={() => edit(undefined)} />
        )}
        {!(p ? p.terms.length : items.length) && (
          <section className="empty">
            <svg viewBox="0 0 220 135" width="210" aria-hidden="true">
              <ellipse cx="110" cy="119" rx="96" ry="8" fill="#d6dfcb" />
              {[
                ["#215b50", 0],
                ["#e69550", -5],
                ["#99bb95", 3],
              ].map(([color, x], i) => (
                <g
                  key={i}
                  transform={
                    "translate(" +
                    x +
                    " " +
                    i * -28 +
                    ") rotate(" +
                    (i === 2 ? -7 : 0) +
                    " 110 94)"
                  }
                >
                  <rect
                    x="38"
                    y="90"
                    width="144"
                    height="29"
                    rx="6"
                    fill={String(color)}
                  />
                  <path
                    d="M55 94v21m6-21v21m103-21v21"
                    stroke="#ffefd1"
                    strokeWidth="2"
                  />
                  <rect
                    x="80"
                    y="100"
                    width="58"
                    height="8"
                    rx="2"
                    fill="#fff6dd"
                  />
                </g>
              ))}
              <path
                d="m147 29 4-11 4 11 10 4-10 4-4 11-4-11-10-4Z"
                fill="#dc7727"
              />
            </svg>
            <h2>{p ? "Organiza tu primer periodo" : "Crea tu primer plan"}</h2>
            <p>
              {p
                ? "Agrega un semestre o un intersemestral para empezar a registrar asignaturas."
                : "Empieza desde cero, usa un pensum de ejemplo o importa un respaldo."}
            </p>
            <button
              className="primary"
              onClick={() => open({ mode: p ? "Nuevo periodo" : "Nuevo plan" })}
            >
              <Plus />
              {p ? "Agregar periodo" : "Crear plan"}
            </button>
          </section>
        )}
        {!p ? (
          <div className="grid">
            {items.map(({ plan }) => (
              <button
                className="card"
                key={plan.id}
                onClick={() => {
                  report("");
                  select(plan.id);
                }}
              >
                <ArrowUpRight />
                <b>{plan.name}</b>
                {plan.terms.length} periodos · {plan.courses.length} asignaturas
              </button>
            ))}
          </div>
        ) : (
          p.terms.map((t, i) => {
            const courses = rows.filter((r) => r.attempt.termId === t.id);
            return (
              <article key={t.id}>
                <div className="row">
                  <div>
                    <small>
                      {t.summer ? "INTERSEMESTRAL" : "PERIODO"} {i + 1} ·{" "}
                      {courses.reduce((s, c) => s + c.course.credits, 0)}{" "}
                      CRÉDITOS EN EL PLAN
                    </small>
                    <h2>{t.name}</h2>
                  </div>
                  <div className="actions">
                    <button
                      disabled={!i}
                      aria-label={"Subir " + t.name}
                      onClick={() => move(i, -1)}
                    >
                      <ArrowUp />
                    </button>
                    <button
                      disabled={i === p.terms.length - 1}
                      aria-label={"Bajar " + t.name}
                      onClick={() => move(i, 1)}
                    >
                      <ArrowDown />
                    </button>
                    <button
                      onClick={() =>
                        open({ mode: "Nueva asignatura", term: t.id })
                      }
                    >
                      <Plus />
                      Nueva asignatura
                    </button>
                  </div>
                </div>
                <Summary rows={courses} />
                {courses.map((r) => (
                  <div className="row course" key={r.attempt.id}>
                    <span>
                      {r.course.code} {r.course.name}
                    </span>
                    <div className="actions">
                      <button
                        aria-label={"Requisitos de " + r.course.name}
                        onClick={() =>
                          item && setRules({ ...item, to: r.course.id })
                        }
                      >
                        Requisitos (
                        {
                          p.dependencies.filter((d) => d.to === r.course.id)
                            .length
                        }
                        )
                      </button>
                      <span>{r.course.credits} créditos</span>
                      <button
                        className="grade"
                        aria-label={"Editar intento de " + r.course.name}
                        onClick={() => item && edit({ ...item, row: r })}
                      >
                        {r.outcome} {r.attempt.grade?.toLocaleString("es-CO")}{" "}
                        <Pencil />
                      </button>
                    </div>
                    <Feedback check={checks?.get(r.attempt.id)} />
                  </div>
                ))}
              </article>
            );
          })
        )}
        <footer>
          <HardDrive />
          Los planes se guardan en este navegador. Exporta un respaldo antes de
          borrar sus datos.
        </footer>
      </main>
      {editor && (
        <Suspense fallback={<p>Abriendo formulario…</p>}>
          <Editor
            mode={editor.mode}
            termId={editor.term ?? ""}
            item={item}
            items={items}
            student={student}
            close={(id) => {
              open(undefined);
              if (id) select(id);
            }}
          />
        </Suspense>
      )}
    </>
  );
}

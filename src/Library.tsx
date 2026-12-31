import {
  lazy,
  useSyncExternalStore,
  Suspense,
  Component,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Plus,
  Ellipsis,
  Upload,
  Download,
  UserRound,
  Sun,
  Moon,
  HardDrive,
  Pencil,
  ArrowLeft,
  ArrowUpRight,
} from "lucide-react";
import { discardDemo, readLibrary, save } from "./repository";
import { example, backup, createPlan, type Plan } from "./domain";
import type { Mode } from "./Editor";
const Board = lazy(() => import("./Board"));
import { Requirements } from "./Requirements";
import { AcademicDialog } from "./Academic";
import { records, type RecordRow } from "./grades";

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

  const input = useRef<HTMLInputElement>(null);
  const mobile = useSyncExternalStore(
    subscribeMobile,
    () => mobileQuery.matches,
  );
  if (!data) return <main>Cargando planes…</main>;
  const { items, student } = data;
  const item = items.find((i) => i.id === selected);
  const p = item?.plan;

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
            <img
              src={import.meta.env.BASE_URL + "matr.svg"}
              width="34"
              height="34"
              alt=""
            />{" "}
            Matr
          </strong>
          <div className="actions">
            <ThemeToggle />
            <button onClick={() => open({ mode: "Perfil local" })}>
              <UserRound />
              {student || "Perfil local"}
            </button>
          </div>
        </nav>
      </header>
      <main className={p ? "workspace" : ""}>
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
        {item?.demo && p && (
          <div className="demo-note">
            <small>Ejemplo</small>
          </div>
        )}
        <section className="row heading">
          <h1>{p?.name ?? "Mis planes"}</h1>
          <div className="actions">
            {p ? (
              <>
                {mobile && (
                  <button
                    aria-label="Acciones del plan"
                    popoverTarget="plan-actions"
                  >
                    <Ellipsis />
                  </button>
                )}
                <div
                  id="plan-actions"
                  popover={mobile ? "auto" : undefined}
                  onClick={(e) => {
                    if (mobile) e.currentTarget.hidePopover();
                  }}
                >
                  <button
                    className="rename"
                    aria-label="Renombrar"
                    title="Renombrar"
                    onClick={() => open({ mode: "Renombrar" })}
                  >
                    <Pencil />
                    {mobile && "Renombrar"}
                  </button>
                  <button onClick={() => download(p)}>
                    <Download />
                    Exportar
                  </button>
                  {item?.demo && (
                    <button
                      onClick={async () => {
                        if (
                          !window.confirm(
                            "¿Descartar el ejemplo y sus cambios?",
                          )
                        )
                          return;
                        try {
                          await discardDemo(p.id, item.revision);
                          select("");
                          report("");
                        } catch {
                          report("El ejemplo cambió. Vuelve a intentarlo.");
                        }
                      }}
                    >
                      Descartar ejemplo
                    </button>
                  )}
                </div>{" "}
                <button
                  className="primary"
                  title="Nuevo periodo"
                  onClick={() => open({ mode: "Nuevo periodo" })}
                >
                  <Plus />
                  Nuevo periodo
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={async () => {
                    const demo = example();
                    demo.name = "Ingeniería de Software";
                    demo.totalCredits = 12;
                    Object.assign(demo.attempts[1], {
                      status: "finished",
                      grade: 4.5,
                    });
                    try {
                      await save(demo, 0, true);
                      select(demo.id);
                      report("");
                    } catch {
                      report("No se pudo guardar el ejemplo.");
                    }
                  }}
                >
                  Probar ejemplo
                </button>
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
          item &&
          !!p.terms.length && (
            <Suspense fallback="Cargando tablero…">
              <Board
                key={p.id}
                scale={() => edit(item)}
                plan={p}
                rows={rows}
                revision={item.revision}
                reorder={move}
                add={(term) => open({ mode: "Nueva asignatura", term })}
                edit={(row) => edit({ ...item, row })}
                rules={(to) => setRules({ ...item, to })}
              />
            </Suspense>
          )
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

function ThemeToggle() {
  const [light, setLight] = useState(
    () => document.documentElement.dataset.theme === "light",
  );
  const label = light ? "Cambiar a tema oscuro" : "Cambiar a tema claro";
  return (
    <button
      className="theme-toggle"
      aria-label={label}
      title={label}
      onClick={() => {
        const theme = light ? "dark" : "light";
        document.documentElement.dataset.theme = theme;
        document
          .querySelector('meta[name="theme-color"]')
          ?.setAttribute("content", light ? "#101014" : "#f5f5fa");
        setLight(!light);
        try {
          localStorage.setItem("matr-theme", theme);
        } catch {
          /* Keep the selection for this session. */
        }
      }}
    >
      {light ? <Moon /> : <Sun />}
    </button>
  );
}

const mobileQuery = window.matchMedia("(max-width:700px)");
function subscribeMobile(update: () => void) {
  mobileQuery.addEventListener("change", update);
  return () => mobileQuery.removeEventListener("change", update);
}

import { ArrowUpDown, ArrowDown, ArrowUp } from "lucide-react";
import {
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  useReactTable,
  flexRender,
  type ColumnDef,
} from "@tanstack/react-table";
import type { RecordRow } from "./grades";
const columns: ColumnDef<RecordRow>[] = [
  { header: "Periodo", accessorKey: "term" },
  {
    header: "Asignatura",
    accessorFn: (r) => [r.course.code, r.course.name].filter(Boolean).join(" "),
  },
  { header: "Créditos", accessorFn: (r) => r.course.credits },
  {
    header: "Estado",
    id: "status",
    filterFn: (row, _, value) => row.original.outcome === value,
    cell: (info) => (
      <span className="outcome" data-result={info.row.original.outcome}>
        {info.getValue<string>()}
      </span>
    ),
    accessorFn: (r) =>
      r.attempt.status === "finished" ? "Finalizada · " + r.outcome : r.outcome,
  },
  {
    header: "Nota",
    accessorFn: (r) => r.attempt.grade,
    sortingFn: "basic",
    sortUndefined: "last",
    cell: (info) =>
      info.row.original.attempt.grade?.toLocaleString("es-CO") ?? "—",
  },
];
export default function History({ rows }: { rows: RecordRow[] }) {
  const table = useReactTable({
    data: rows,
    sortDescFirst: false,
    columns,
    getSortedRowModel: getSortedRowModel(),
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });
  return (
    <article className="history">
      <div className="row">
        <h2>Historial académico</h2>
        <output>
          {table.getRowModel().rows.length} de {rows.length}
        </output>
      </div>
      <div className="history-filters">
        <label>
          Filtrar historial
          <input
            type="search"
            placeholder="Materia, código…"
            onChange={(e) => table.setGlobalFilter(e.target.value)}
          />
        </label>
        <label>
          Estado
          <select
            onChange={(e) =>
              table.getColumn("status")?.setFilterValue(e.target.value)
            }
          >
            <option value="">Todos</option>
            {Array.from(new Set(rows.map((r) => r.outcome))).map((state) => (
              <option key={state}>{state}</option>
            ))}
          </select>
        </label>
      </div>
      <label className="mobile-sort">
        Ordenar por
        <select
          value={
            table.getState().sorting.map((o) => o.id + "|" + o.desc)[0] ?? ""
          }
          onChange={(e) => {
            const [id, desc] = e.target.value.split("|");
            table.setSorting(id ? [{ id, desc: desc === "true" }] : []);
          }}
        >
          <option value="">Orden del plan</option>
          {table.getAllColumns().map((c) =>
            [false, true].map((desc) => (
              <option key={c.id + desc} value={c.id + "|" + desc}>
                {String(c.columnDef.header)} {desc ? "↓" : "↑"}
              </option>
            )),
          )}
        </select>
      </label>
      <div className="scroll">
        <table>
          <thead>
            {table.getHeaderGroups().map((g) => (
              <tr key={g.id}>
                {g.headers.map((h) => (
                  <th
                    key={h.id}
                    aria-sort={
                      h.column.getIsSorted() === "asc"
                        ? "ascending"
                        : h.column.getIsSorted() === "desc"
                          ? "descending"
                          : "none"
                    }
                  >
                    <button onClick={h.column.getToggleSortingHandler()}>
                      {flexRender(h.column.columnDef.header, h.getContext())}
                      {h.column.getIsSorted() === "asc" ? (
                        <ArrowUp />
                      ) : h.column.getIsSorted() === "desc" ? (
                        <ArrowDown />
                      ) : (
                        <ArrowUpDown />
                      )}
                    </button>
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((r) => (
              <tr key={r.id}>
                {r.getVisibleCells().map((c) => (
                  <td key={c.id} data-label={String(c.column.columnDef.header)}>
                    {flexRender(c.column.columnDef.cell, c.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!table.getRowModel().rows.length && <p>Sin resultados.</p>}
    </article>
  );
}

import {
  getCoreRowModel,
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
    accessorFn: (r) => r.course.code + " " + r.course.name,
  },
  { header: "Créditos", accessorFn: (r) => r.course.credits },
  {
    header: "Estado",
    accessorFn: (r) =>
      r.attempt.status === "finished" ? "Finalizada · " + r.outcome : r.outcome,
  },
  {
    header: "Nota",
    accessorFn: (r) => r.attempt.grade?.toLocaleString("es-CO") ?? "—",
  },
];
export default function History({ rows }: { rows: RecordRow[] }) {
  const table = useReactTable({
    data: rows,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });
  return (
    <article className="history">
      <h2>Historial académico</h2>
      <label>
        Filtrar historial
        <input
          type="search"
          placeholder="Asignatura, código, periodo o estado"
          onChange={(e) => table.setGlobalFilter(e.target.value)}
        />
      </label>
      <div className="scroll">
        <table>
          <thead>
            {table.getHeaderGroups().map((g) => (
              <tr key={g.id}>
                {g.headers.map((h) => (
                  <th key={h.id}>
                    {flexRender(h.column.columnDef.header, h.getContext())}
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

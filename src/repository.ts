import Dexie, { type Table } from "dexie";
import { schema, type Plan } from "./domain";
const db = new Dexie("plan-estudios");
db.version(1).stores({ plans: "id", profile: "id" });
const plans: Table<
  { id: string; revision: number; plan: Plan; demo?: boolean },
  string
> = db.table("plans");
const profile: Table<{ id: string; name: string }, string> =
  db.table("profile");
export const readLibrary = () =>
  db.transaction("r", plans, profile, async () => ({
    items: await plans.toArray(),
    student: (await profile.get("local"))?.name ?? "",
  }));
export const saveProfile = (name: string) => profile.put({ id: "local", name });
export async function save(plan: Plan, revision = 0, demo = false) {
  const parsed = schema.parse(plan);
  await db.transaction("rw", plans, async () => {
    const current = await plans.get(plan.id);
    if ((current?.revision ?? 0) !== revision)
      throw new Error(
        "El plan cambió en otra pestaña. Vuelve a abrir el formulario.",
      );
    await plans.put({
      demo: current?.demo ?? demo,
      id: plan.id,
      revision: revision + 1,
      plan: parsed,
    });
  });
}
export function discardDemo(id: string, revision: number) {
  return db.transaction("rw", plans, async () => {
    const current = await plans.get(id);
    if (!current?.demo || current.revision !== revision)
      throw new Error("Ejemplo modificado");
    await plans.delete(id);
  });
}

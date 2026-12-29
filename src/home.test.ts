import { expect, test } from "vitest";
import { readFileSync } from "node:fs";
test("el documento declara el idioma y el punto de montaje", () => {
  const html = readFileSync("index.html", "utf8");
  expect(html).toContain('lang="es"');
  expect(html).toContain('id="root"');
});

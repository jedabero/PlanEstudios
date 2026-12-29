import { test, expect } from "@playwright/test";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { once } from "node:events";

test("una actualización del service worker conserva el plan y sus notas", async ({
  page,
  baseURL,
}) => {
  const base = new URL(baseURL!).pathname;
  const types: Record<string, string> = {
    ".js": "text/javascript",
    ".html": "text/html",
    ".css": "text/css",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".webmanifest": "application/manifest+json",
  };
  let previous = true;
  const server = createServer(async (req, res) => {
    const path = new URL(req.url!, "http://localhost").pathname;
    const file = path.slice(base.length) || "index.html";
    if (!path.startsWith(base) || !/^([\w.-]+\/)*[\w.-]+$/.test(file)) {
      res.writeHead(404).end();
      return;
    }
    try {
      const content = await readFile("dist/" + file);
      res.writeHead(200, {
        "Content-Type": types[extname(file)] ?? "application/octet-stream",
        "Cache-Control": "no-store",
      });
      if (file === "sw.js" && previous) res.write("/* versión anterior */\n");
      res.end(content);
    } catch {
      res.writeHead(404).end();
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    if (!address || typeof address === "string")
      throw new Error("Puerto local no disponible");
    await page.goto("http://127.0.0.1:" + address.port + base);
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.getByText("Probar ejemplo").click();
    await expect(page.locator(".metrics")).toContainText("4,5");
    previous = false;
    await page.reload();
    await page.evaluate(async () => {
      await (await navigator.serviceWorker.ready).update();
    });
    await Promise.all([
      page.waitForEvent("load"),
      page.getByRole("button", { name: "Actualizar", exact: true }).click(),
    ]);
    await page.locator(".card").click();
    await expect(page.locator(".metrics")).toContainText("4,5");
  } finally {
    server.close();
    server.closeAllConnections();
  }
});

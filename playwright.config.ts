import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:4173" + (process.env.VITE_BASE_PATH ?? "/");
export default defineConfig({
  testDir: "e2e",
  use: { baseURL },
  webServer: {
    command: "npm run preview -- --host 127.0.0.1 --strictPort",
    url: baseURL,
  },
});

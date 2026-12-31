import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";
const base = process.env.VITE_BASE_PATH ?? "/";
export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",
      manifest: {
        name: "Matr · Plan de estudios",
        short_name: "Matr",
        lang: "es",
        start_url: base,
        scope: base,
        display: "standalone",
        background_color: "#101014",
        theme_color: "#101014",
        icons: [192, 512].map((size) => ({
          src: "matr-" + size + ".png",
          sizes: size + "x" + size,
          type: "image/png",
        })),
      },
      workbox: {
        cacheId: "matr-plan-estudios",
        globPatterns: ["**/*.{js,css,html,svg,png,woff2,webmanifest}"],
        navigateFallback: "index.html",
        clientsClaim: true,
      },
    }),
  ],
});

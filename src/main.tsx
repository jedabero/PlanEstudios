import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import "./style.css";

const root = createRootRoute();
const home = createRoute({
  getParentRoute: () => root,
  path: "/",
  component: () => (
    <main>
      <small>PLAN DE ESTUDIOS</small>
      <h1>Mis planes</h1>
      <p>
        Aquí podrás organizar tus asignaturas por periodo y consultar tu avance
        académico.
      </p>
    </main>
  ),
});
const router = createRouter({ routeTree: root.addChildren([home]) });
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
);

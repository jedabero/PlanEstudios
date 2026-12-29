import { Updates } from "./Updates";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import {
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import "./style.css";
import { Library } from "./Library";

const root = createRootRoute();
const home = createRoute({
  getParentRoute: () => root,
  path: "/",
  component: () => <Library />,
});
const router = createRouter({
  basepath: import.meta.env.BASE_URL,
  routeTree: root.addChildren([home]),
});
declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <RouterProvider router={router} />
    <Updates />
  </StrictMode>,
);

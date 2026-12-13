import { App } from "./App";
import { Outlet, createRootRouteWithContext, createRoute, createRouter, type RouterHistory } from "@tanstack/react-router";

// The app lives at "/" and keeps its sections in the URL hash (#learn, #quests,
// #vocab, #parent, #parent-login-error) plus ?course= and ?intro= query flags.
// TanStack Router owns that single URL and renders the same App for it; App
// still reads and writes the hash exactly as before, so every existing URL,
// including unknown paths served by the SPA fallback, shows the same screen.
export type RouterContext = { welcome: boolean };

function AppRoute() {
  const { welcome } = rootRoute.useRouteContext();
  return <App welcome={welcome} />;
}

const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: Outlet,
  notFoundComponent: AppRoute,
});

export const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: AppRoute,
});

const routeTree = rootRoute.addChildren([appRoute]);

export function createAppRouter(history?: RouterHistory) {
  return createRouter({
    routeTree,
    history,
    context: { welcome: false },
    defaultPreload: false,
    scrollRestoration: false,
  });
}

export type AppRouter = ReturnType<typeof createAppRouter>;

declare module "@tanstack/react-router" {
  interface Register {
    router: AppRouter;
  }
}

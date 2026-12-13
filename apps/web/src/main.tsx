import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { currentCourse, subscribeCourse } from "./course";
import { applyLocale } from "./i18n";
import { StrictMode, useState, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles.css";
import "./game.css";
import "./features/profile/themes.css";
import "./features/profile/identity.css";

function CourseSession({ welcome }: { welcome: boolean }) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  }));
  return <QueryClientProvider client={queryClient}><App welcome={welcome} /></QueryClientProvider>;
}

function CourseRoot() {
  const selected = useSyncExternalStore(subscribeCourse, currentCourse);
  const [initial] = useState(currentCourse);
  return <CourseSession key={selected} welcome={initial !== selected && !window.location.hash} />;
}

applyLocale();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <CourseRoot />
  </StrictMode>,
);

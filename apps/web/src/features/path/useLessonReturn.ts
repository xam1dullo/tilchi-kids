import { useEffect, useMemo, useReducer } from "react";
import { readLessonReturn } from "../../checkpoint";

// A cover or map can stay open while the child takes a break or plays in another tab.
export function useLessonReturn(key?: string) {
  const [revision, refresh] = useReducer((value: number) => value + 1, 0);
  const state = useMemo(() => key ? readLessonReturn(key) : {}, [key, revision]);
  useEffect(() => {
    if (!key) return;
    const changed = (event: StorageEvent) => {
      if (event.key === null || event.key === key) refresh();
    };
    const timer = state.refreshAt === undefined ? undefined
      : window.setTimeout(refresh, Math.max(0, state.refreshAt - Date.now()));
    window.addEventListener("storage", changed);
    window.addEventListener("pageshow", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("storage", changed);
      window.removeEventListener("pageshow", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [key, state.refreshAt]);
  return state;
}

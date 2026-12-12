export type Course = "en" | "ru";
const key = "tilchi_kids_course";

function selectedCourse(): Course {
  if (typeof window === "undefined") return "en";
  const requested = new URLSearchParams(window.location.search).get("course");
  try {
    if (requested === "en" || requested === "ru") localStorage.setItem(key, requested);
    return localStorage.getItem(key) === "ru" ? "ru" : "en";
  } catch {
    return requested === "ru" ? "ru" : "en";
  }
}

const listeners = new Set<() => void>();
export function subscribeCourse(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export const currentCourse = () => course;

export let course = selectedCourse();
export let speechLocale = course === "ru" ? "ru-RU" : "en-US";
export const courseName = { en: "Ingliz tili", ru: "Rus tili" } as const;

export function switchCourse(next: Course, section = "") {
  if (next === course) return;
  const url = new URL(window.location.href);
  url.searchParams.set("course", next);
  url.hash = section;
  window.history.replaceState(window.history.state, "", url);
  try { localStorage.setItem(key, next); } catch { /* URL still identifies the course. */ }
  course = next;
  speechLocale = next === "ru" ? "ru-RU" : "en-US";
  listeners.forEach(listener => listener());
}

export function coursePath(path: string, selected = course) {
  return selected === "ru" ? path + (path.includes("?") ? "&" : "?") + "course=ru" : path;
}

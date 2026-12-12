export type Course = "en" | "ru";
const key = "tilchi_kids_course";

function selectedCourse(): Course {
  if (typeof window === "undefined") return "en";
  const params = new URLSearchParams(window.location.search);
  const requested = params.get("course");
  if (requested === "en" || requested === "ru") {
    // An invitation previews a language until the learner enters the course.
    if (params.get("intro") !== "1") rememberCourse(requested);
    return requested;
  }
  try {
    return localStorage.getItem(key) === "ru" ? "ru" : "en";
  } catch {
    return "en";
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

export function rememberCourse(selected: Course = course) {
  try { localStorage.setItem(key, selected); } catch { /* URL still identifies the course. */ }
}

export function switchCourse(next: Course, section = "") {
  if (next === course) return;
  const url = new URL(window.location.href);
  url.searchParams.set("course", next);
  url.hash = section;
  window.history.replaceState(window.history.state, "", url);
  course = next;
  if (section || url.searchParams.get("intro") !== "1") rememberCourse();
  speechLocale = next === "ru" ? "ru-RU" : "en-US";
  listeners.forEach(listener => listener());
}

export function coursePath(path: string, selected = course) {
  return selected === "ru" ? path + (path.includes("?") ? "&" : "?") + "course=ru" : path;
}

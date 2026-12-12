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

// Each course owns one page lifetime, including its speech engine and query cache.
export const course = selectedCourse();
export const speechLocale = course === "ru" ? "ru-RU" : "en-US";
export const courseName = { en: "Ingliz tili", ru: "Rus tili" } as const;

export function switchCourse(next: Course, section = "") {
  if (next === course) return;
  const url = new URL(window.location.href);
  url.searchParams.set("course", next);
  url.hash = section;
  window.location.assign(url);
}

export function coursePath(path: string) {
  return course === "ru" ? path + (path.includes("?") ? "&" : "?") + "course=ru" : path;
}

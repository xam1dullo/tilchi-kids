import { useState } from "react";
import { course, courseName } from "../../course";
import "./share-course.css";

export function ShareCourse({ t }: { t: (text: string) => string }) {
  const [result, setResult] = useState<"copied" | "manual" | null>(null);
  // Never forward a visitor's current URL, tracking parameters or lesson state.
  const url = `https://kids.tilchi.uz/?intro=1&course=${course}`;

  async function share() {
    setResult(null);
    if (navigator.share) {
      try {
        await navigator.share({ title: "Tilchi Kids", text: t(courseName[course]), url });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setResult("copied");
    } catch {
      setResult("manual");
    }
  }

  return (
    <div className="share-course">
      <button type="button" className="btn share-course-button" onClick={share}>
        {t("Kurs havolasini ulashish")}
      </button>
      <small role="status">
        {t(result === "copied" ? "Havola nusxalandi." : "Havolada bolaning ismi va natijalari yoʻq.")}
      </small>
      {result === "manual" && (
        <label>
          {t("Havolani quyidan nusxalang.")}
          <input className="input" readOnly value={url} onFocus={(e) => e.target.select()} />
        </label>
      )}
    </div>
  );
}

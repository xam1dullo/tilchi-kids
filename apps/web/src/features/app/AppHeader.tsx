import { IconButton } from "../../components/IconButton";
import {
  IconBook,
  IconProfile,
  IconPath,
  IconQuest,
  IconSpeaker,
  IconSpeakerOff,
} from "../../icons";
import { Wordmark } from "../onboarding/OnboardingView";
import type { Course } from "../../course";

export type AppTab = "learn" | "quests" | "vocab" | "parent";

type Props = {
  tab: AppTab;
  inShell: boolean;
  course: Course;
  busy: boolean;
  muted: boolean;
  t: (text: string) => string;
  onOpenTab: (next: AppTab, focusMap?: boolean) => void;
  onOpenParentTab: () => void;
  onCourseChange: (next: Course) => void;
  onToggleMuted: () => void;
};

export function AppHeader({
  tab,
  inShell,
  course,
  busy,
  muted,
  t,
  onOpenTab,
  onOpenParentTab,
  onCourseChange,
  onToggleMuted,
}: Props) {
  return (
    <header className="game-header">
      <Wordmark />
      <nav className="rail" aria-label={t("Asosiy navigatsiya")}>
        <button
          type="button"
          aria-current={tab === "learn" && inShell ? "page" : undefined}
          className={`nav-item ${tab === "learn" && inShell ? "nav-item-active" : ""}`}
          onClick={() => onOpenTab("learn", tab === "learn" && inShell)}
        >
          <IconPath />
          <span>{t("Xarita")}</span>
        </button>
        <button
          type="button"
          aria-current={tab === "quests" && inShell ? "page" : undefined}
          className={`nav-item ${tab === "quests" && inShell ? "nav-item-active" : ""}`}
          onClick={() => onOpenTab("quests")}
        >
          <IconQuest />
          <span>{t("Bogʻ")}</span>
        </button>
        <button
          type="button"
          aria-current={tab === "vocab" && inShell ? "page" : undefined}
          className={`nav-item ${tab === "vocab" && inShell ? "nav-item-active" : ""}`}
          onClick={() => onOpenTab("vocab")}
        >
          <IconBook />
          <span>{t("Lugʻat")}</span>
        </button>
        <button
          type="button"
          aria-current={tab === "parent" && inShell ? "page" : undefined}
          className={`nav-item ${tab === "parent" && inShell ? "nav-item-active" : ""}`}
          onClick={onOpenParentTab}
        >
          <IconProfile />
          <span>{t("Profil")}</span>
        </button>
      </nav>
      <select
        className="course-select"
        value={course}
        aria-label={t("Oʻrganiladigan til")}
        disabled={busy}
        onChange={(e) => onCourseChange(e.target.value === "ru" ? "ru" : "en")}
      >
        <option value="en">{t("Ingliz kursi")}</option>
        <option value="ru">{t("Rus kursi")}</option>
      </select>
      <div className="header-actions">
        <IconButton
          label={t(muted ? "Ovozni yoqish" : "Ovozni oʻchirish")}
          aria-pressed={muted}
          onClick={onToggleMuted}
        >
          {muted ? <IconSpeakerOff size={20} /> : <IconSpeaker size={20} />}
        </IconButton>
      </div>
    </header>
  );
}

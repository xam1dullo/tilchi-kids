import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import type { PathResponse } from "../../api";
import type { Checkpoint } from "../../checkpoint";
import { ParentView } from "./ParentView";

const guest: PathResponse = {
  course: "en", signedIn: false, googleEnabled: true, freeDailyLimit: 3, remainingFreeLessons: 3,
  quests: [], achievements: [],
  topics: [{
    id: "colors", order: 1, titleUz: "Ranglar", titleEn: "Colors", descriptionUz: "", artUrl: "",
    lessons: [{ id: "colors-1", order: 1, titleUz: "Ranglar bogʻi", gameType: "listen_pick", itemCount: 5, completed: false }],
  }],
  profile: {
    id: "guest-id", childName: "Test", parentName: "", dailyGoalMin: 15, plan: "free",
    xp: 0, dailyXp: 0, dailyCorrect: 0, streakDays: 0, dailyLessonsUsed: 0,
    completedLessonIds: [], mistakeWordIds: [], albumIds: [],
  },
};
const pause: Checkpoint = {
  lessonId: "colors-1", attemptId: "att-123", started: Date.now(), itemIds: ["1", "2", "3", "4", "5"],
  step: 2, combo: 1, drops: 1, reviewIds: ["2"], inReview: false, opened: [], correct: false,
};

function render(data: PathResponse, checkpoint?: Checkpoint) {
  const noop = () => {};
  return renderToStaticMarkup(<ParentView locale="uz-lat" data={data} t={(s) => s} vocab={[]} checkpoint={checkpoint}
    loginResult="" childInput="" goalInput={15} parentNotice={null} copiedReport={false} busy={false}
    onOpenMap={noop} onChangeChildInput={noop} onChangeGoalInput={noop} onSaveSettings={noop}
    onLogout={noop} onDeleteData={noop} onSetCopiedReport={noop} onSetParentNotice={noop}
  />);
}

it("distinguishes pending questions and review rounds from completed results", () => {
  const pending = render(guest, pause);
  expect(pending).toContain("Tugallanmagan dars");
  expect(pending).toContain("Ranglar bogʻi");
  expect(pending).toContain("Dars qadami 3/5 · 1 tomchi");
  expect(pending).not.toMatch(/Telegram orqali ulashish|Oxirgi oʻyin natijasi|att-123/);
  expect(pending.match(/Xaritani ochish/g)).toHaveLength(1);
  const review = render(guest, { ...pause, inReview: true, step: 0 });
  expect(review).toContain("Takrorlash 1/1");
});

it("does not invent weekly history from lifetime results, and allows guest sharing with actual data", () => {
  const prior = { ...guest.profile, xp: 90, completedLessonIds: ["colors-1"] };
  const legacy = render({ ...guest, profile: prior });
  expect(legacy).toContain("Oxirgi 7 kun uchun hali maʼlumot yoʻq");
  expect(legacy).not.toContain("Telegram orqali ulashish");
  const day = new Date(Date.now() + 5 * 3_600_000).toISOString().slice(0, 10);
  const weeklyDays = [{ day, lessons: 1, independent: 3, assisted: 1, missed: 0, recalled: 1, wordIds: ["red", "blue"] }];
  const current = render({ ...guest, profile: { ...prior, weeklyDays } });
  expect(current).toContain("Haftalik hisobot");
  expect(current).toContain("2 ta turli soʻz");
  expect(current).toContain("Telegram orqali ulashish");
  expect(current.indexOf("Haftalik hisobot")).toBeLessThan(current.indexOf("Google orqali kirish"));
});

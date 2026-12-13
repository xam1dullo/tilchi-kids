import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import type { PathResponse } from "./api";
import { ParentView } from "./features/parent/ParentView";
import { LearnerSetup, validateNickname } from "./features/profile/LearnerSetup";
import { validateChildName } from "./features/parent/ParentView";

const signedIn: PathResponse = {
  course: "en", signedIn: true, googleEnabled: true, freeDailyLimit: 3, remainingFreeLessons: 3,
  quests: [], achievements: [], topics: [],
  profile: {
    id: "parent-id", childName: "Quyosh", parentName: "", dailyGoalMin: 20, plan: "free",
    xp: 0, dailyXp: 0, dailyCorrect: 0, streakDays: 0, dailyLessonsUsed: 0,
    completedLessonIds: [], mistakeWordIds: [], albumIds: [],
  },
};

it("renders the parent settings form with the current draft values", () => {
  const noop = () => {};
  const html = renderToStaticMarkup(
    <ParentView locale="uz-lat" data={signedIn} t={(s) => s} vocab={[]} loginResult="" childInput="Quyosh"
      goalInput={20} parentNotice={null} copiedReport={false} busy={false} onChangeChildInput={noop}
      onChangeGoalInput={noop} onSaveSettings={noop} onLogout={noop} onDeleteData={noop}
      onSetCopiedReport={noop} onSetParentNotice={noop} />,
  );
  expect(html).toContain("Mashq sozlamalari");
  expect(html).toContain('class="parent-form"');
  expect(html).toContain('value="Quyosh"');
  expect(html).toMatch(/<option[^>]*value="20"[^>]*selected/);
  expect(html).toContain('maxLength="40"');
});

it("renders the learner setup nickname field from the form state", () => {
  const html = renderToStaticMarkup(
    <LearnerSetup t={(s) => s} onSave={() => {}} onSkip={() => {}} onPreview={() => {}} />,
  );
  expect(html).toContain('id="learner-nickname"');
  expect(html).toContain('aria-describedby="learner-hint"');
  expect(html).toContain("Tanishamiz!");
});

it("validates nicknames and child names with the existing rules", () => {
  expect(validateNickname("")).toBeUndefined();
  expect(validateNickname("Quyosh")).toBeUndefined();
  expect(validateNickname(" ikki soz ")).toBe("invalid_nickname");
  expect(validateNickname("abc1")).toBe("invalid_nickname");
  expect(validateChildName("   ")).toBe("required");
  expect(validateChildName("Quyosh")).toBeUndefined();
});

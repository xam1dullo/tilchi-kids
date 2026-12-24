import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import type { PathResponse } from "../../api";
import type { Checkpoint } from "../../checkpoint";
import { translate, type UiLocale } from "../../i18n";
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

function render(data: PathResponse, checkpoint?: Checkpoint, locale: UiLocale = "uz-lat") {
  const noop = () => {};
  return renderToStaticMarkup(<ParentView locale={locale} data={data} t={(s) => translate(s, locale)} vocab={[]} checkpoint={checkpoint}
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

it("shows the 1-minute home practice card with learned count and weak words", () => {
  const html = renderToStaticMarkup(
    <ParentView
      locale="uz-lat"
      data={guest}
      t={(s) => s}
      vocab={[
        { id: "w1", topicId: "colors", en: "red", uz: "qizil", phoneticUz: "red", visual: "red", exampleEn: "Red apple.", exampleUz: "Qizil olma.", learned: true, needsReview: true },
        { id: "w2", topicId: "colors", en: "blue", uz: "koʻk", phoneticUz: "blu", visual: "blue", exampleEn: "Blue sky.", exampleUz: "Koʻk osmon.", learned: true, needsReview: false },
      ]}
      loginResult="" childInput="" goalInput={15} parentNotice={null} copiedReport={false} busy={false}
      onOpenMap={() => {}} onChangeChildInput={() => {}} onChangeGoalInput={() => {}} onSaveSettings={() => {}}
      onLogout={() => {}} onDeleteData={() => {}} onSetCopiedReport={() => {}} onSetParentNotice={() => {}}
    />,
  );
  expect(html).toContain("Uyda 1 daqiqa birga qaytarish");
  expect(html).toContain("Oʻrganilgan soʻzlar: 2 ta");
  expect(html).toContain("red");
  expect(html).toContain("qizil");
});

it("renders the Duolingo 3D Profile hero, 2x2 stats grid, and achievement badges", () => {
  const html = render({
    ...guest,
    profile: { ...guest.profile, childName: "Ali", xp: 120, streakDays: 3, completedLessonIds: ["colors-1"] },
  });
  expect(html).toContain("Ali");
  expect(html).toContain("Seriya");
  expect(html).toContain("Oʻrganilgan soʻzlar");
  expect(html).toContain("Tugatilgan darslar");
  expect(html).toContain("Yutuq nishonlari");
  expect(html).toContain("Birinchi qadam");
  expect(html).toContain("3 kunlik seriya");
  expect(html).toContain("Bilimdon");
  expect(html).toContain("Ota-ona va sozlamalar");
  expect(html).toContain('data-badge="storyteller"');
});

it("keeps parent-zone collapsed by default and asks for the parent check on notice or login error", () => {
  const closedHtml = render(guest);
  expect(closedHtml).toContain('<details class="parent-zone">');

  const openHtml = renderToStaticMarkup(
    <ParentView
      locale="uz-lat"
      data={guest}
      t={(s) => s}
      vocab={[]}
      loginResult="" childInput="" goalInput={15} parentNotice="Saqlandi" copiedReport={false} busy={false}
      onOpenMap={() => {}} onChangeChildInput={() => {}} onChangeGoalInput={() => {}} onSaveSettings={() => {}}
      onLogout={() => {}} onDeleteData={() => {}} onSetCopiedReport={() => {}} onSetParentNotice={() => {}}
    />,
  );
  expect(openHtml).toContain("Ota-onalar uchun tekshiruv");
  expect(openHtml).toContain('<details class="parent-zone">');
  expect(openHtml).not.toContain('<details class="parent-zone" open="">');

  for (const html of [closedHtml, openHtml]) {
    const locked = html.match(/<details class="parent-zone"><summary.*?<\/summary>(.*)<\/details>/)?.[1] ?? "";
    expect(locked).toContain('href="https://tilchi.uz/"');
    expect(html.match(/href="https:\/\/tilchi\.uz/g)).toHaveLength(1);
  }
});

it("keeps learning evidence outside the parent settings gate", () => {
  const html = render(guest);
  const evidence = html.indexOf("Oʻrganish dalillari");
  const zone = html.indexOf('class="parent-zone"');
  expect(evidence).toBeGreaterThan(-1);
  expect(zone).toBeGreaterThan(evidence);
  expect(html).not.toContain("Ota-onalar uchun tekshiruv");
});

it("renders real learning evidence with topic mastery and next step inside parent-zone", () => {
  const html = renderToStaticMarkup(
    <ParentView
      locale="uz-lat"
      data={{
        ...guest,
        profile: {
          ...guest.profile,
          completedLessonIds: ["colors-1"],
          weeklyDays: [{ day: "2026-12-13", lessons: 1, independent: 4, assisted: 1, missed: 0, recalled: 0, wordIds: ["w1"] }],
        },
      }}
      t={(s) => s}
      vocab={[
        { id: "w1", topicId: "colors", en: "red", uz: "qizil", phoneticUz: "red", visual: "red", exampleEn: "Red.", exampleUz: "Qizil.", learned: true, needsReview: false },
      ]}
      loginResult="" childInput="" goalInput={15} parentNotice={null} copiedReport={false} busy={false}
      onOpenMap={() => {}} onChangeChildInput={() => {}} onChangeGoalInput={() => {}} onSaveSettings={() => {}}
      onLogout={() => {}} onDeleteData={() => {}} onSetCopiedReport={() => {}} onSetParentNotice={() => {}}
    />,
  );
  expect(html).toContain("Oʻrganish dalillari");
  expect(html).toContain("80% (4/5)");
  expect(html).toContain("1/1 dars");
  expect(html).toContain("Keyingi 1 ta qadam");
});

it("shows 1-click lesson CTA inside LearningEvidence for next_lesson and paused checkpoint", () => {
  const nextHtml = render(guest);
  expect(nextHtml).toContain("Darsga oʻtish");
  const resumeHtml = render(guest, pause);
  expect(resumeHtml).toContain("Darsni davom ettirish");
});

it.each<[UiLocale, string]>([
  ["uz-lat", "Tilchi asosiy sayti: tilchi.uz"],
  ["uz-cyr", "Тилчи асосий сайти: tilchi.uz"],
  ["en", "Tilchi main website: tilchi.uz"],
  ["ru", "Основной сайт Tilchi: tilchi.uz"],
])("names the main site link in %s", (locale, text) => {
  const link = render(guest, undefined, locale).match(/<a [^>]*href="https:\/\/tilchi\.uz\/[^>]*>.*?<\/a>/)?.[0];
  expect(link?.replace(/<[^>]+>/g, "")).toBe(text);
});

it("puts the main site link right after the privacy policy and opens it in the same window", () => {
  const links = render(guest).match(/<a [^>]*>/g) ?? [];
  const privacy = links.findIndex((link) => link.includes('href="/privacy.html"'));
  expect(privacy).toBeGreaterThan(-1);
  expect(links[privacy + 1]).toContain('href="https://tilchi.uz/"');
  expect(links[privacy + 1]).not.toContain("target=");
});

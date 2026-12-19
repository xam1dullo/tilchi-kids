import { course } from "../../course";
import { Orchard } from "../path/Orchard";
import { weekNumber, weeklyWords } from "./weeklyWords";
import { Weekly } from "./Weekly";
import { StreakCalendar } from "./StreakCalendar";
import { StoriesView } from "../stories/StoriesView";
import { Hero } from "../profile/Hero";
import "./quests.css";
import { useRef, useState } from "react";
import { StickerPractice } from "./StickerPractice";
import type { PathResponse, VocabEntry } from "../../api";
import { WordVisual } from "../../components/WordVisual";
import { IconCards, IconCheck, IconCrown, IconDrop, IconLock, IconQuest, IconStar } from "../../icons";

const STICKER_BATCH = 12;

type Props = {
  t: (text: string) => string;
  data: PathResponse;
  vocab: VocabEntry[];
  busy: boolean;
  muted: boolean;
  dueCount: number;
  onStartLesson: (lessonId: string) => void;
  onStartTraining: (topicId?: string) => void;
};

export function QuestsView({
  t,
  data,
  vocab,
  busy,
  muted,
  dueCount,
  onStartLesson,
  onStartTraining,
}: Props) {
  const [selected, setSelected] = useState<string>();
  const grid = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const [albumLimit, setAlbumLimit] = useState(STICKER_BATCH);
  const [albumTopicId, setAlbumTopicId] = useState<string>("all");
  const { profile } = data;
  const albumIds = new Set(profile.albumIds ?? []);
  const week = weekNumber(Date.now());
  const challenge = weeklyWords(vocab, week);
  const storageKey = `tilchi_kids_weekly:${course}:${profile.id}`;
  const unlocked = vocab.filter((word) => albumIds.has(word.id) || word.learned);

  const allLessons = data.topics.flatMap((topic) => topic.lessons);
  const mistakeTopicId = profile.mistakeWordIds.length
    ? vocab.find((w) => profile.mistakeWordIds.includes(w.id))?.topicId
    : undefined;
  const lastLesson =
    allLessons.find((lesson) => lesson.id === profile.lastPractice?.lessonId) ??
    data.topics.find((topic) => topic.id === mistakeTopicId)?.lessons[0];
  const reviewLesson = lastLesson?.completed ? lastLesson :
    allLessons.slice().reverse().find((lesson) => lesson.completed);
  const reviewTopic = data.topics.find((topic) =>
    topic.lessons.some((l) => l.id === reviewLesson?.id),
  );
  const albumSize = albumTopicId === "all" ? vocab.length : vocab.filter(w => w.topicId === albumTopicId).length;
  const filteredAlbum =
    albumTopicId === "all"
      ? unlocked
      : unlocked.filter((w) => w.topicId === albumTopicId);

  const sticker = filteredAlbum.find((word) => word.id === selected);

  return (
    <div className="garden-page">
      <Orchard key={profile.id} profile={profile} t={t} customize />
      <StreakCalendar profile={profile} streakCanRecover={Boolean(data.streakCanRecover)} t={t} />
      <StoriesView t={t} muted={muted} storageKey={`tilchi_kids_stories:${course}:${profile.id}`} completedStoryIds={data.completedStoryIds} />
      {challenge.length > 0 && (
        <Weekly
          key={`${storageKey}:${week}`}
          t={t}
          words={vocab}
          muted={muted}
          week={week}
          storageKey={storageKey}
          weekly={data.weekly}
        />
      )}
      <div className="garden-training">
        <section className="garden-section">
          <div className="row-between">
            <h2>{t("Kunlik vazifalar")}</h2>
            <strong className="num">{data.quests.filter(q => q.done).length}/{data.quests.length}</strong>
          </div>
          {data.quests.map(q => (
            <div key={q.id} className="quest-row" data-done={q.done}>
              <span className="quest-symbol">
                {q.done ? <IconCheck /> : q.id === "q-lessons" ? <IconDrop /> :
                  q.id === "q-xp" ? <IconStar filled /> : <IconQuest />}
              </span>
              <div className="row-between">
                <p>{t(q.titleUz)}</p>
                <strong className="num">{q.current}/{q.target}</strong>
              </div>
              <div className="track" role="progressbar" aria-label={t(q.titleUz)}
                aria-valuenow={q.current} aria-valuemax={q.target}>
                <div className="fill" style={{ width: `${Math.min(100, (q.current / q.target) * 100)}%` }} />
              </div>
            </div>
          ))}
          {data.quests.length > 0 && data.quests.every((q) => q.done) && (
            <div className="quest-chest" role="status">
              <Hero id="rabbit" size={44} />
              <div>
                <strong>{t("Bugungi hamma vazifa bajarildi!")}</strong>
                <span>{t("Barakalla, bogʻing bugun yanada kuchaydi.")}</span>
              </div>
              <IconCrown size={22} />
            </div>
          )}
        </section>
        <section className="garden-recall">
          <div className="row-between">
            <h2>{t("Eslab koʻramiz")}</h2>
            {dueCount > 0 && (
              <span className="num">
                {dueCount} {t("karta")}
              </span>
            )}
          </div>
          <p>
            {t(
              "Kartani ochmasdan oldin soʻzni aytib koʻr.",
            )}
          </p>
          <div className="row">
            <button
              type="button"
              disabled={busy}
              className="btn btn-green"
              onClick={() => onStartTraining()}
            >
              <IconCards size={20} />
              <span>{t("Fleshkartalar")}</span>
            </button>
            {reviewLesson && (
              <button
                type="button"
                disabled={busy}
                className="btn btn-blue"
                onClick={() => onStartLesson(reviewLesson.id)}
              >
                {reviewTopic
                  ? t(`${reviewTopic.titleUz}: qayta mashq`)
                  : t("Mashq qilish")}
              </button>
            )}
          </div>
        </section>
      </div>

      <section className="garden-section">
        <div className="row-between">
          <h2>{t("Stikerlarim")}</h2>
          <strong className="num">
            {filteredAlbum.length}/{albumSize}
          </strong>
        </div>
        {filteredAlbum.length > 0 && <p>{t("Stikerni tanla, soʻzni tingla va maʼnosini top.")}</p>}
        <div className="topic-filter">
          <label htmlFor="album-topic">{t("Albom mavzusi")}</label>
          <select
            id="album-topic"
            className="input"
            value={albumTopicId}
            onChange={(event) => {
              setSelected(undefined);
              setAlbumLimit(STICKER_BATCH);
              setAlbumTopicId(event.target.value);
            }}
          >
            <option value="all">{t("Barcha mavzular")}</option>
            {data.topics.map((topic) => (
              <option key={topic.id} value={topic.id}>{t(topic.titleUz)}</option>
            ))}
          </select>
        </div>
        {!filteredAlbum.length && (
          <div className="album-empty" role="status">
            <IconLock />
            <p>{t("Stiker olish uchun bekatni tugatib, sandiqni och.")}</p>
          </div>
        )}
        {sticker && (
          <StickerPractice
            muted={muted}
            key={sticker.id}
            t={t}
            word={sticker}
            vocab={vocab}
            onClose={() => {
              setSelected(undefined);
              requestAnimationFrame(() => trigger.current?.focus());
            }}
          />
        )}
        <div className="album-grid" ref={grid} hidden={!!sticker || !filteredAlbum.length}>
          {filteredAlbum.slice(0, albumLimit).map((w) => {
            return (
              <button
                key={`alb-${w.id}`}
                type="button"
                className="album-card"
                onClick={(event) => {
                  trigger.current = event.currentTarget;
                  setSelected(w.id);
                }}
              >
                <span className="visual-lg">
                  <WordVisual visual={w.visual} imageUrl={w.imageUrl} />
                </span>
                <span lang={course}>{w.en}</span>
              </button>
            );
          })}
        </div>
        {!sticker && filteredAlbum.length > albumLimit && (
          <button type="button" className="btn album-more" onClick={() => {
            setAlbumLimit(albumLimit + STICKER_BATCH);
            requestAnimationFrame(() => grid.current?.querySelectorAll("button")[albumLimit]?.focus());
          }}>
            {t("Yana koʻrsatish")} ({albumLimit}/{filteredAlbum.length})
          </button>
        )}
      </section>

      <section className="garden-section">
        <div className="row-between">
          <h2>{t("Nishonlarim")}</h2>
          <strong className="num">{data.achievements.filter(a => a.unlocked).length}/{data.achievements.length}</strong>
        </div>
        <div className="garden-badges">
          {data.achievements.map((a) => (
            <div
              key={a.id}
              data-earned={a.unlocked}
            >
              <span>{a.unlocked ? <IconCrown size={24} /> : <IconLock size={24} />}</span>
              <strong>{t(a.titleUz)}</strong>
              <span>{t(a.unlocked ? "Ochildi" : "Yopiq")}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

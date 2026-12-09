import { useState } from "react";
import type { PathResponse, VocabEntry } from "../../api";
import { WordVisual } from "../../components/WordVisual";
import { IconCards, IconLock } from "../../icons";
import { speakEnglish } from "../../sound";

type Props = {
  t: (text: string) => string;
  data: PathResponse;
  vocab: VocabEntry[];
  busy: boolean;
  dueCount: number;
  onStartLesson: (lessonId: string) => void;
  onStartTraining: (topicId?: string) => void;
};

export function QuestsView({
  t,
  data,
  vocab,
  busy,
  dueCount,
  onStartLesson,
  onStartTraining,
}: Props) {
  const [albumTopicId, setAlbumTopicId] = useState<string>("all");
  const { profile } = data;
  const albumIds = profile.albumIds ?? [];

  const allLessons = data.topics.flatMap((topic) => topic.lessons);
  const mistakeTopicId = profile.mistakeWordIds.length
    ? vocab.find((w) => profile.mistakeWordIds.includes(w.id))?.topicId
    : undefined;
  const reviewLesson =
    (profile.lastPractice?.lessonId &&
      allLessons.find((l) => l.id === profile.lastPractice?.lessonId)) ||
    (mistakeTopicId &&
      data.topics.find((topic) => topic.id === mistakeTopicId)?.lessons[0]) ||
    allLessons.slice().reverse().find((l) => l.completed) ||
    allLessons[0];
  const reviewTopic = data.topics.find((topic) =>
    topic.lessons.some((l) => l.id === reviewLesson?.id),
  );
  const filteredAlbum =
    albumTopicId === "all"
      ? vocab
      : vocab.filter((w) => w.topicId === albumTopicId);

  return (
    <>
      <section className="card">
        <div className="row-between">
          <h1>{t("Aqlli takrorlash")}</h1>
          {dueCount > 0 && (
            <span className="combo-banner num">
              {dueCount} {t("karta")}
            </span>
          )}
        </div>
        <p>
          {t(
            "Xato qilingan va esdan chiqayotgan soʻzlarni fleshkartalar orqali mustahkamla.",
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

      <section className="card">
        <h2>{t("Kunlik vazifalar")}</h2>
        {data.quests.map((q) => (
          <div key={q.id} className="quest-row">
            <div className="row-between">
              <p>{t(q.titleUz)}</p>
              <strong className="num">
                {q.current}/{q.target}
              </strong>
            </div>
            <div className="track">
              <div
                className="fill"
                style={{
                  width: `${Math.round((q.current / q.target) * 100)}%`,
                }}
              />
            </div>
          </div>
        ))}
      </section>

      <section className="card">
        <h2>{t("Yutuqlar")}</h2>
        <div className="choice-grid">
          {data.achievements.map((a) => (
            <div
              key={a.id}
              className={`choice-tile ${a.unlocked ? "choice-tile-done" : ""}`}
            >
              <span>{t(a.titleUz)}</span>
              <span>{t(a.unlocked ? "Ochildi" : "Yopiq")}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="row-between">
          <h2>{t("Mening kartochkalar albomim")}</h2>
          <strong className="num">
            {albumIds.length}/{vocab.length}
          </strong>
        </div>
        <p>
          {t(
            "Har bir dars oxirida sandiq ochib yangi inglizcha kartochkalar yigʻ!",
          )}
        </p>
        <div className="topic-pills" role="group" aria-label={t("Albom mavzulari")}>
          <button
            type="button"
            aria-pressed={albumTopicId === "all"}
            className="topic-pill"
            onClick={() => setAlbumTopicId("all")}
          >
            {t("Hammasi")}
          </button>
          {data.topics.map((topic) => (
            <button
              key={`alb-t-${topic.id}`}
              type="button"
              aria-pressed={albumTopicId === topic.id}
              className="topic-pill"
              onClick={() => setAlbumTopicId(topic.id)}
            >
              {t(topic.titleUz)}
            </button>
          ))}
        </div>
        <div className="album-grid">
          {filteredAlbum.map((w) => {
            const unlocked = albumIds.includes(w.id) || w.learned;
            return (
              <button
                key={`alb-${w.id}`}
                type="button"
                disabled={!unlocked}
                className={`album-card ${unlocked ? "album-card-unlocked" : "album-card-locked"}`}
                onClick={() =>
                  unlocked && speakEnglish(w.en, false, undefined, w.audioEnUrl)
                }
              >
                <span className="visual-lg">
                  {unlocked ? (
                    <WordVisual visual={w.visual} imageUrl={w.imageUrl} />
                  ) : (
                    <IconLock size={32} />
                  )}
                </span>
                <span lang="en">{unlocked ? w.en : "???"}</span>
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}

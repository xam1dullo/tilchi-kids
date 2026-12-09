import type { PathResponse } from "../../api";
import { IconCheck, IconCrown, IconNext } from "../../icons";

type Props = {
  t: (text: string) => string;
  data: PathResponse;
  busy: boolean;
  onStartLesson: (lessonId: string) => void;
  onStartBoss: (topicId: string) => void;
};

export function LearnPathView({
  t,
  data,
  busy,
  onStartLesson,
  onStartBoss,
}: Props) {
  const { profile } = data;
  const allLessons = data.topics.flatMap((topic) => topic.lessons);
  const nextLesson = allLessons.find((l) => !l.completed) ?? allLessons[0];
  const featuredTopic = data.topics.find((topic) =>
    topic.lessons.some((entry) => entry.id === nextLesson?.id),
  );

  return (
    <>
      {profile && nextLesson && (
        <section className="hero-companion">
          <img
            src={
              featuredTopic?.id === "topic-colors"
                ? "/art/orchard.webp"
                : featuredTopic?.artUrl
            }
            alt=""
            width="960"
            height="640"
            className="hero-art"
          />
          <div className="hero-speech">
            <h1>{t(nextLesson.titleUz)}</h1>
            <p>
              {t(
                featuredTopic?.descriptionUz ??
                  "Eshit, top va ovoz chiqarib ayt.",
              )}
            </p>
            <div className="row">
              <button
                type="button"
                disabled={busy}
                className="btn btn-green"
                onClick={() => onStartLesson(nextLesson.id)}
              >
                {t(nextLesson.completed ? "Qayta mashq qilish" : "Oʻynash")}
              </button>
            </div>
          </div>
        </section>
      )}

      <div className="world-library">
        {data.topics.map((topic) => {
          const doneInUnit = topic.lessons.filter((l) => l.completed).length;
          const unitPct = Math.round(
            (doneInUnit / Math.max(1, topic.lessons.length)) * 100,
          );
          return (
            <section key={topic.id} className="unit">
              <div className="unit-banner">
                <div className="unit-banner-text">
                  <h2>{t(topic.titleUz)}</h2>
                  <span className="unit-kicker" lang="en">
                    {topic.titleEn}
                  </span>
                  <div className="unit-progress">
                    <div className="unit-track">
                      <div
                        className="unit-fill"
                        style={{ width: `${unitPct}%` }}
                      />
                    </div>
                    <span className="unit-kicker num">
                      {doneInUnit}/{topic.lessons.length}
                    </span>
                  </div>
                </div>
                <img
                  src={topic.artUrl}
                  alt=""
                  loading="lazy"
                  width="96"
                  height="96"
                  className="unit-art"
                />
              </div>
              <div className="path-column">
                {topic.lessons.map((lesson) => (
                  <button
                    key={lesson.id}
                    type="button"
                    disabled={busy}
                    aria-current={
                      lesson.id === nextLesson?.id && !lesson.completed
                        ? "step"
                        : undefined
                    }
                    className="node-btn"
                    onClick={() => onStartLesson(lesson.id)}
                  >
                    <span className="node-marker" aria-hidden="true">
                      {lesson.completed ? <IconCheck size={20} /> : lesson.order}
                    </span>
                    <span>{t(lesson.titleUz)}</span>
                    <IconNext size={20} />
                  </button>
                ))}
                <button
                  type="button"
                  disabled={busy}
                  className={`node-btn boss-btn${topic.bossCompleted ? " boss-btn-done" : ""}`}
                  onClick={() => onStartBoss(topic.id)}
                >
                  <span className="node-marker boss-marker" aria-hidden="true">
                    {topic.bossCompleted ? (
                      <IconCheck size={20} />
                    ) : (
                      <IconCrown size={20} />
                    )}
                  </span>
                  <span>{t("Boss sinovi")}</span>
                  <IconNext size={20} />
                </button>
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}

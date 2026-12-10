import type { PathResponse } from "../../api";
import { IconCheck, IconCrown, IconNext, IconPlay } from "../../icons";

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
              featuredTopic?.artUrl === "/art/orchard.webp" || featuredTopic?.id === "topic-colors"
                ? "/art/orchard-story.webp"
                : featuredTopic?.artUrl
            }
            alt=""
            width="1200"
            height="800"
            fetchPriority="high"
            className="hero-art"
          />
          <div className="hero-speech">
            {featuredTopic && <small>{t(featuredTopic.titleUz)}</small>}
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
                <IconPlay size={20} />
                {t(nextLesson.completed ? "Qayta mashq qilish" : "Oʻynash")}
              </button>
            </div>
          </div>
        </section>
      )}

      <section aria-labelledby="world-library-title" className="library-section">
        <h2 id="world-library-title">{t("Oʻyin olamlari")}</h2>
        <div className="world-library">
          {data.topics.map((topic) => {
            const doneInUnit = topic.lessons.filter((l) => l.completed).length;
            const unitPct = Math.round(
              (doneInUnit / Math.max(1, topic.lessons.length)) * 100,
            );
            return (
              <details key={topic.id} className="unit" open={topic.id === featuredTopic?.id}>
                <summary className="unit-banner">
                  <img
                    src={topic.artUrl}
                    alt=""
                    loading="lazy"
                    width="64"
                    height="64"
                    className="unit-art"
                  />
                  <div className="unit-banner-text">
                    <strong>{t(topic.titleUz)}</strong>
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
                  <span className="unit-chevron"><IconNext size={20} /></span>
                </summary>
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
              </details>
            );
          })}
        </div>
      </section>
    </>
  );
}

import type { PathResponse, VocabEntry } from "../../api";
import { IconCards, IconCheck, IconCrown, IconDrop, IconFlame, IconLock, IconMic, IconNext, IconPlay } from "../../icons";
import { RoundStars } from "../lesson/RoundStars";

type Props = {
  t: (text: string) => string;
  data: PathResponse;
  busy: boolean;
  vocab: VocabEntry[];
  selectedTopicId?: string;
  onSelectTopic: (topicId: string) => void;
  onStartMiniGame: (mode: "memory" | "say", topicId: string, words: VocabEntry[]) => void;
  onStartLesson: (lessonId: string) => void;
  onStartBoss: (topicId: string) => void;
};

export function LearnPathView({
  t, data, busy, vocab, selectedTopicId, onSelectTopic, onStartMiniGame, onStartLesson, onStartBoss,
}: Props) {
  const { profile, topics } = data;
  const activeIndex = topics.findIndex((topic) => topic.lessons.some((lesson) => !lesson.completed));
  const activeTopic = topics[activeIndex] ?? topics.at(-1);
  const topic = topics.find((entry) => entry.id === selectedTopicId) ?? activeTopic;
  if (!topic) return null;

  const nextLesson = topic.lessons.find((lesson) => !lesson.completed);
  const finished = topic.lessons.filter((lesson) => lesson.completed).length;
  const playable = topic.id === activeTopic?.id || finished > 0;
  const scores = profile.roundScores ?? {};
  const drops = Object.values(scores).reduce((total, score) => total + score.drops, 0);
  const treeDrops = topic.lessons.reduce((sum, lesson) => sum + (scores[lesson.id]?.drops ?? 0), 0);
  const tree = treeDrops >= 8 ? "Daraxt" : treeDrops >= 4 ? "Koʻchat" : "Nihol";
  const mission = data.quests.find((quest) => quest.id === "q-lessons");
  const isOrchard = topic.id === "topic-colors";
  const art = isOrchard ? "/art/orchard-map.webp" : topic.artUrl;
  const words = vocab.filter((word) => word.topicId === topic.id);
  const tip = isOrchard && finished === 0
    ? "Bogʻimga xush kelibsan! Avval ranglarni topib, niholga tomchi yigʻamiz."
    : nextLesson
      ? `Keyingi bekat «${nextLesson.titleUz}». Ketdik!`
      : "Barcha bekatlardan oʻtding. Endi yakuniy sinovni och!";

  return (
    <>
      <div className="game-meters">
        <span><IconDrop size={20} /> {drops} {t("tomchi")}</span>
        <span><IconFlame size={20} /> {profile.streakDays} {t("kun")}</span>
        <span>{profile.xp} XP</span>
      </div>
      {data.streakCanRecover && (
        <p className="streak-return">{t("Xush kelibsan! Bir oʻyin oʻyna, kunlar seriyang davom etadi.")}</p>
      )}

      <section
        className={`game-island${isOrchard ? " orchard-island" : ""}`}
        style={{ backgroundImage: `url("${art}")` }}
        aria-label={t(topic.titleUz)}
      >
        <div className="island-heading">
          <div>
            <h1>{t(topic.id === "topic-colors" ? "Olma bogʻi" : topic.titleUz)}</h1>
            <p>{finished}/{topic.lessons.length} {t("bekat")}</p>
          </div>
          {mission && topic.id === activeTopic?.id && (
            <div className="island-mission">
              {mission.done ? <IconCheck size={20} /> : <IconDrop size={20} />}
              <strong>{t(mission.done ? "Bogʻ sugʻorildi" : "Bogʻni sugʻor")} {mission.current}/{mission.target}</strong>
            </div>
          )}
        </div>

        <div className="tilchi-dialogue">
          <img src="/art/tilchi-mascot.jpg" alt="Tilchi" width="48" height="48" />
          <p>{t(tip)}</p>
        </div>

        <div className="landmarks">
          <div className="island-tree">
            <span aria-hidden="true">{treeDrops >= 8 ? "🌳" : treeDrops >= 4 ? "🌿" : "🌱"}</span>
            <strong>{t(tree)}</strong>
            <span>{Math.min(treeDrops, 8)}/8 {t("tomchi")}</span>
          </div>
          {words.length > 0 && (
            <div className="island-mini-games">
              {words.length >= 2 && (
                <button
                  type="button"
                  className="btn island-mini-game"
                  disabled={busy}
                  onClick={() => onStartMiniGame("memory", topic.id, words)}
                >
                  <IconCards size={20} />
                  {t("Juftini top")}
                </button>
              )}
              <button
                type="button"
                className="btn island-mini-game"
                disabled={busy}
                onClick={() => onStartMiniGame("say", topic.id, words)}
              >
                <IconMic size={20} />
                {t("Ayt")}
              </button>
            </div>
          )}
        </div>

        <ol className="island-trail">
          {topic.lessons.map((lesson) => {
            const current = playable && lesson.id === nextLesson?.id;
            const locked = !lesson.completed && !current;
            const score = scores[lesson.id];
            return (
              <li key={lesson.id}>
                <button
                  type="button"
                  className="node-btn island-node"
                  disabled={busy}
                  aria-disabled={locked || undefined}
                  aria-current={current ? "step" : undefined}
                  onClick={() => {
                    if (!locked) onStartLesson(lesson.id);
                  }}
                >
                  <span className="island-marker">
                    {locked ? <IconLock /> : lesson.completed ? <IconCheck /> : <IconPlay />}
                  </span>
                  <strong>{t(lesson.titleUz)}</strong>
                  {score && <RoundStars t={t} stars={score.stars} />}
                </button>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              className="node-btn island-node island-boss"
              disabled={busy}
              aria-disabled={Boolean(nextLesson) || undefined}
              onClick={() => {
                if (!nextLesson) onStartBoss(topic.id);
              }}
            >
              <span className="island-marker">{nextLesson ? <IconLock /> : <IconCrown />}</span>
              <strong>{t("Yakuniy sinov")}</strong>
              {topic.bossCompleted && scores[`boss:${topic.id}`] && (
                <RoundStars t={t} stars={scores[`boss:${topic.id}`].stars} />
              )}
            </button>
          </li>
        </ol>
      </section>

      <section className="world-library" aria-label={t("Olamlar")}>
        {topics.map((world, index) => {
          const started = world.lessons.some((lesson) => lesson.completed);
          const locked = activeIndex >= 0 && index > activeIndex && !started;
          return (
            <button
              key={world.id}
              type="button"
              className="world-stop"
              aria-pressed={world.id === topic.id}
              aria-disabled={locked || undefined}
              onClick={() => {
                if (!locked) {
                  onSelectTopic(world.id);
                  window.scrollTo({ top: 0 });
                }
              }}
            >
              <img src={world.artUrl} alt="" width="48" height="48" loading="lazy" />
              <strong>{t(world.titleUz)}</strong>
              {locked ? <IconLock size={20} /> : <IconNext size={20} />}
            </button>
          );
        })}
      </section>
    </>
  );
}

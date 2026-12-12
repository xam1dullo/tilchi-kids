import { returnWords } from "./returnWords";
import { marketWords } from "../lesson/games/MarketGame";
import type { PathResponse, VocabEntry } from "../../api";
import { course } from "../../course";
import { IconCards, IconCheck, IconCrown, IconDrop, IconFlame, IconLock, IconMic, IconNext, IconPlay } from "../../icons";
import { RoundStars } from "../lesson/RoundStars";
import { gardenState } from "./garden";
import { Orchard } from "./Orchard";
import "./world.css";

type Props = {
  t: (text: string) => string;
  data: PathResponse;
  busy: boolean;
  vocab: VocabEntry[];
  selectedTopicId?: string;
  resumeLessonId?: string;
  onSelectTopic: (topicId: string) => void;
  onStartMiniGame: (mode: "memory" | "say" | "market" | "recall", topicId: string, words: VocabEntry[]) => void;
  onStartLesson: (lessonId: string) => void;
  onStartBoss: (topicId: string) => void;
  onStartTraining?: (topicId?: string) => void;
};

export function LearnPathView({
  t, data, busy, vocab, selectedTopicId, resumeLessonId, onSelectTopic, onStartMiniGame,
  onStartLesson, onStartBoss, onStartTraining,
}: Props) {
  const { profile, topics } = data;
  const activeIndex = topics.findIndex((topic) => topic.lessons.some((lesson) => !lesson.completed));
  const activeTopic = topics[activeIndex] ?? topics.at(-1);
  const resumeTopic = topics.find((topic) => topic.lessons.some((l) => l.id === resumeLessonId)
    || `boss:${topic.id}` === resumeLessonId);
  const topic = topics.find((entry) => entry.id === selectedTopicId) ?? resumeTopic ?? activeTopic;
  if (!topic) return <p role="status">{t("Hozircha darslar yoʻq.")}</p>;

  const next = topic.lessons.find((lesson) => !lesson.completed);
  const finished = topic.lessons.filter((lesson) => lesson.completed).length;
  const scores = profile.roundScores ?? {};
  const { drops, stage } = gardenState(profile, null);
  const words = vocab.filter((word) => word.topicId === topic.id);
  const recall = returnWords(profile, vocab, Date.now());
  const fruits = marketWords(vocab);
  const isOrchard = topic.id === "topic-colors";
  const limited = data.remainingFreeLessons === 0;
  const boss = { id: `boss:${topic.id}`, titleUz: "Yakuniy sinov", completed: !!topic.bossCompleted };
  const stops = [...topic.lessons, boss];
  const resume = stops.find((l) => l.id === resumeLessonId);
  const current = resume ?? next ?? boss;
  const practice = limited && !current.completed;
  const reviewWords = vocab.filter((w) => profile.mistakeWordIds.includes(w.id)).slice(0, 2);
  const play = (id: string) => id === boss.id ? onStartBoss(topic.id) : onStartLesson(id);
  const action = practice ? "Takrorlash" : resume ? "Davom etish"
    : current.completed ? "Yana oʻynash" : finished ? "Davom etish" : "Oʻyinni boshlash";
  const detail = practice ? "Bugungi darslar tugadi. Tanish soʻzlarni eslab koʻramiz!"
    : resume ? "Qolgan joyimizdan davom etamiz!"
      : isOrchard && !finished ? "Ranglarni topib, savatni mevalar bilan toʻldir!"
        : !next ? "Hamma bekatlardan oʻtding. Endi oʻzingni sinab koʻr!"
          : topic.descriptionUz;
  return (
    <div className="tilchi-world">
      <section className={`game-island world-hero${isOrchard ? " orchard-island" : ""}`}>
        {isOrchard
          ? <Orchard key={profile.id} profile={profile} t={t} />
          : <img className="world-picture" src={topic.artUrl} alt="" />}
        <div className="garden-copy">
          <strong className="world-kicker">{t(course === "ru" ? "Rus tili" : "Ingliz tili")} · {t(topic.titleUz)}</strong>
          <h1>{t(isOrchard ? "Olma bogʻi" : current.titleUz)}</h1>
          <p>{t(detail)}</p>
          <button
            className="node-btn btn btn-green world-start"
            disabled={busy}
            type="button"
            onClick={() => practice && onStartTraining ? onStartTraining() : play(current.id)}
          >
            {practice ? <IconCards /> : <IconPlay />} {t(action)}
          </button>
          <small>{practice ? t("Yangi darslar ertaga ochiladi.") :
            t(`${current.titleUz} · ${current.id === boss.id ? stops.length : stops.indexOf(current) + 1}/${stops.length}`)}</small>
        </div>
      </section>
      {recall.length > 0 && (
        <section className="world-return">
          <div>
            <h2>{t("Ikki soʻzni eslab koʻr")}</h2>
            <p>{t("Avvalgi darslaringdan ikkita soʻzni tingla va rasmini top.")}</p>
          </div>
          <button className="btn btn-green" type="button" disabled={busy}
            onClick={() => onStartMiniGame("recall", topic.id, recall)}>
            <IconNext />{t("Eslab koʻramiz")}
          </button>
        </section>
      )}
      <section className="world-route">
        <h2>{t("Bekatlar")}</h2>
        <ol>
          {stops.map((lesson) => {
            const isBoss = lesson.id === boss.id;
            const locked = !lesson.completed && (isBoss ? !!next : lesson.id !== next?.id);
            const score = scores[lesson.id];
            return (
              <li key={lesson.id}>
                <button
                  type="button"
                  disabled={busy || locked || (limited && !lesson.completed)}
                  aria-current={lesson.id === current.id ? "step" : undefined}
                  onClick={() => play(lesson.id)}
                >
                  {locked ? <IconLock /> : isBoss ? <IconCrown /> : lesson.completed ? <IconCheck /> : <IconPlay />}
                  <strong>{t(lesson.titleUz)}</strong>
                  {score && <RoundStars t={t} stars={score.stars} />}
                </button>
              </li>
            );
          })}
        </ol>
      </section>
      {words.length > 0 && (
        <section className="world-games">
          <h2>{t("Oʻyin maydoni")}</h2>
          <div>
            {words.length >= 2 && (
              <button type="button" className="btn" disabled={busy} onClick={() => onStartMiniGame("memory", topic.id, words)}>
                <IconCards /> {t("Juftini top")}
              </button>
            )}
            <button type="button" className="btn" disabled={busy} onClick={() => onStartMiniGame("say", topic.id, words)}>
              <IconMic /> {t("Ayt")}
            </button>
            {fruits.length >= 3 && (
              <button type="button" className="btn" disabled={busy} onClick={() => onStartMiniGame("market", topic.id, fruits)}>
                <img src="/art/fruit/cherries.webp" width="24" height="24" alt="" />{t("Tilchi bozori")}
              </button>
            )}
            {onStartTraining && !recall.length && !!reviewWords.length && (
              <button type="button" className="btn" onClick={() => onStartTraining()} disabled={busy}>
                <IconNext /> {t("Eslab koʻr")}
                <span lang={course}>{reviewWords.map((w) => w.en).join(", ")}</span>
              </button>
            )}
          </div>
        </section>
      )}
      <div className="game-meters">
        <span><IconDrop size={20} />{t(stage)} · {drops} {t("tomchi")}</span>
        <span><IconFlame size={20} />{profile.streakDays} {t("kun")}</span>
        <span>{profile.xp} XP</span>
      </div>
      {data.streakCanRecover && <p>{t("Xush kelibsan! Bir darsni tugatsang, kunlar seriyang davom etadi.")}</p>}
      <section className="world-atlas">
        <h2>{t("Sayohat xaritasi")}</h2>
        <p>{t("Bekatlardan oʻtib, yangi mavzularni och.")}</p>
        <div>
          {topics.map((world, index) => {
            const started = world.lessons.some((lesson) => lesson.completed);
            const locked = activeIndex >= 0 && index > activeIndex && !started;
            return (
              <button
                key={world.id}
                type="button"
                aria-pressed={world.id === topic.id}
                disabled={locked}
                onClick={() => {
                  onSelectTopic(world.id);
                  window.scrollTo({ top: 0 });
                }}
              >
                <span className="num">{String(index + 1).padStart(2, "0")}</span>
                <strong>{t(world.titleUz)}</strong>
                {locked ? <IconLock size={18} /> : world.id === topic.id ? <IconCheck size={18} /> : <IconNext size={18} />}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

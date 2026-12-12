import { type CSSProperties, useRef } from "react";
import type { Checkpoint } from "../../checkpoint";
import { pendingRound } from "./nextVisit";
import { returnWords } from "./returnWords";
import { marketWords } from "../lesson/games/MarketGame";
import type { PathResponse, VocabEntry } from "../../api";
import { course } from "../../course";
import { IconCards, IconCheck, IconCrown, IconDrop, IconFlame, IconLock, IconMic, IconNext, IconPath, IconPlay, IconQuest, IconStar } from "../../icons";
import { RoundStars } from "../lesson/RoundStars";
import { gardenState } from "./garden";
import { Orchard } from "./Orchard";
import "./world.css";

// Keep artwork tied to topic IDs when the passport reorders the journey.
const landmarks = [
  "colors", "animals", "numbers", "family", "fruits", "school",
  "food", "body", "nature", "actions", "clothes", "home",
  "weather", "sea", "jobs", "sports", "city", "kitchen",
  "toys", "transport", "seasons", "feelings", "shapes", "vegetables",
].map(id => "topic-" + id);

function Landmark({ id, fallback }: { id: string; fallback: string }) {
  const cell = landmarks.indexOf(id);
  if (cell < 0) return <img loading="lazy" src={fallback} alt="" />;
  const x = cell % 6 * 20;
  const y = Math.floor(cell / 6) * 100 / 3;
  return <span className="atlas-art" style={{ backgroundPosition: x + "% " + y + "%" }} />;
}

type Props = {
  t: (text: string) => string;
  data: PathResponse;
  busy: boolean;
  vocab: VocabEntry[];
  selectedTopicId?: string;
  resumeLessonId?: string;
  checkpoint?: Checkpoint;
  recalledToday?: boolean;
  onSelectTopic: (topicId: string) => void;
  onStartMiniGame: (mode: "memory" | "say" | "market" | "recall", topicId: string, words: VocabEntry[]) => void;
  onStartLesson: (lessonId: string) => void;
  onStartBoss: (topicId: string) => void;
  onStartTraining?: (topicId?: string) => void;
};

// The shared animal cover shows pets. Give the sea route its own first word.
function WhaleCover() {
  return (
    <svg className="world-picture" viewBox="0 0 240 240" aria-hidden="true">
      <path fill="var(--brand)" d="M83 68C50 59 66 35 83 68 M91 64C79 6 112 23 91 64 M99 68C117 30 139 60 99 68" />
      <path fill="var(--brand)" d="M183 118Q189 85 219 88Q222 121 197 134C186 214 25 223 25 137C25 75 97 52 140 108Q173 151 177 133Q146 120 153 94Q175 95 183 118" />
      <path fill="var(--surface-lip)" d="M29 158Q99 189 176 168C145 199 52 212 29 158" />
      <path fill="var(--brand)" d="M92 159Q123 152 135 186Q95 193 92 159" />
      <circle fill="var(--brand-ink)" cx="69" cy="129" r="9" />
      <circle fill="var(--brand)" cx="66" cy="126" r="3" />
      <circle fill="var(--accent)" cx="81" cy="145" r="6" />
      <path fill="none" stroke="var(--brand-ink)" strokeWidth="4" strokeLinecap="round" d="M35 143Q47 154 58 143" />
    </svg>
  );
}

export function LearnPathView({
  t, data, busy, vocab, selectedTopicId, checkpoint, recalledToday, resumeLessonId = checkpoint?.lessonId, onSelectTopic, onStartMiniGame,
  onStartLesson, onStartBoss, onStartTraining,
}: Props) {
  const hero = useRef<HTMLHeadingElement>(null);
  const atlas = useRef<HTMLHeadingElement>(null);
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
  const recall = recalledToday ? [] : returnWords(profile, vocab, Date.now());
  const fruits = marketWords(vocab);
  const isOrchard = topic.id === "topic-colors";
  const limited = data.remainingFreeLessons === 0;
  const boss = { id: `boss:${topic.id}`, titleUz: "Yakuniy sinov", completed: !!topic.bossCompleted };
  const stops = [...topic.lessons, boss];
  const resume = stops.find((l) => l.id === resumeLessonId);
  const current = resume ?? next ?? boss;
  const practice = limited && !current.completed && !!onStartTraining;
  const pending = !practice && resume && checkpoint?.lessonId === resume.id
    ? pendingRound(checkpoint, scores[resume.id]?.drops ?? 0) : undefined;
  const first = isOrchard && next && !finished && !resume && !practice;
  const position = stops.indexOf(current) + 1;
  const introduction = first ? "Olma bogʻi" : current.titleUz;
  const title = practice ? "Bugungi darslar tugadi!" : introduction;
  const reviewWords = vocab.filter((w) => profile.mistakeWordIds.includes(w.id)).slice(0, 2);
  const play = (id: string) => id === boss.id ? onStartBoss(topic.id) : onStartLesson(id);
  const action = practice ? "Takrorlash"
    : resume ? "Davom etish" : current.completed ? "Yana oʻynash"
      : finished ? "Davom etish" : "Oʻyinni boshlash";
  const detail = practice ? "Endi dam olishing yoki tanish soʻzlarni takrorlashing mumkin."
    : pending ? pending.detail
      : resume ? "Qolgan joyimizdan davom etamiz!"
        : first ? "Ranglarni topib, savatni mevalar bilan toʻldir!"
          : !next ? "Hamma bekatlardan oʻtding. Endi oʻzingni sinab koʻr!"
            : recall.length ? "Xush kelibsan! Yangi bekatda yana tomchi yigʻamiz."
              : topic.descriptionUz;
  const note = practice ? `Ertaga «${current.titleUz}» bekati ochiladi.`
    : pending ? pending.note
      : first ? `${current.titleUz} · ${next.itemCount} ta topshiriq`
        : !next ? "Mavzudagi soʻzlarni birga eslaymiz."
          : `${next.itemCount} ta topshiriq`;
  const backToLesson = () => {
    hero.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  };
  const completedTopics = topics.filter((world) => world.lessons.every((lesson) => lesson.completed)).length;
  return (
    <div className="tilchi-world">
      <section className={`game-island world-hero${isOrchard ? " orchard-island" : ""}`}>
        {isOrchard
          ? <Orchard key={profile.id} profile={profile} t={t} />
          : topic.id === "topic-sea" ? <WhaleCover />
          : <img className="world-picture" src={topic.artUrl} alt="" />}
        <div className="garden-copy">
          <button className="world-map-link" type="button" aria-controls="journey-map" onClick={() => {
            atlas.current?.focus({ preventScroll: true });
            atlas.current?.scrollIntoView({ block: "start" });
          }}>
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="currentColor" d="M2 5 8 2v17l-6 3zm8-3 5 3v17l-5-3zm7 3 5-3v17l-5 3z" />
            </svg>
            {t("Sayohat xaritasi")} <IconNext size={18} />
          </button>
          <h1 ref={hero} tabIndex={-1}>{t(title)}</h1>
          {pending && <strong className="world-question num">{t(pending.status)}</strong>}
          <p>{t(detail)}</p>
          <button
            className="node-btn btn btn-green world-start"
            disabled={busy}
            type="button"
            onClick={() => practice ? onStartTraining?.() : play(current.id)}
          >
            {practice ? <IconCards /> : <IconPlay />} {t(action)}
          </button>
          <small>{t(topic.titleUz)} · {t(`${position}-bekat`)} · {t(note)}</small>
        </div>
      </section>
      {recall.length > 0 && (
        <section className="world-return">
          <div>
            <h2>{t("Ikki soʻzni eslab koʻr")}</h2>
            <p>{t("Avvalgi darslaringdan ikkita soʻzni tingla va rasmini top.")}</p>
          </div>
          <button className="btn" type="button" disabled={busy}
            onClick={() => onStartMiniGame("recall", topic.id, recall)}>
            <IconNext />{t("Eslab koʻramiz")}
          </button>
        </section>
      )}
      <section className="world-route">
        <div className="route-heading">
          <h2>{t("Bekatlar")}</h2>
          <div className="game-meters">
            <span><IconDrop size={20} />{t(stage)} · {drops} {t("tomchi")}</span>
            <span><IconFlame size={20} />{profile.streakDays} {t("kun")}</span>
            <span><IconStar filled size={20} />{profile.xp} XP</span>
          </div>
          {data.streakCanRecover && <p>{t("Xush kelibsan! Bir darsni tugatsang, kunlar seriyang davom etadi.")}</p>}
        </div>
        <ol>
          {stops.map((lesson) => {
            const isBoss = lesson.id === boss.id;
            const locked = !lesson.completed && (limited || (isBoss ? !!next : lesson.id !== next?.id));
            const score = scores[lesson.id];
            const here = lesson.id === current.id;
            const label = (
              <>
                <span className="station-marker">
                  {isBoss ? <IconCrown size={30} /> : locked ? <IconLock /> : lesson.completed ? <IconCheck /> : <IconPlay />}
                  {locked && isBoss && <span><IconLock size={16} /></span>}
                </span>
                <strong>{t(lesson.titleUz)}</strong>
                {score && <RoundStars t={t} stars={score.stars} />}
              </>
            );
            return (
              <li key={lesson.id} data-complete={lesson.completed} aria-current={here ? "step" : undefined}>
                <svg className="station-track" viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M0 20 Q100 -12 200 20" vectorEffect="non-scaling-stroke" />
                  <path d="M100 0 V40" vectorEffect="non-scaling-stroke" />
                </svg>
                {locked ? (
                  <div className="world-stop-label">
                    {label}
                    {here && <small>{t("Ertaga")}</small>}
                  </div>
                ) : (
                  <button type="button" className={here ? "world-stop-label" : undefined}
                    disabled={busy} onClick={() => play(lesson.id)}>
                    {label}
                    {here && <small>{t("Shu yerdasan")}</small>}
                  </button>
                )}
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
                <IconCards size={32} /> {t("Juftini top")}
              </button>
            )}
            <button type="button" className="btn" disabled={busy} onClick={() => onStartMiniGame("say", topic.id, words)}>
              <IconMic size={32} /> {t("Ayt")}
            </button>
            {fruits.length >= 3 && (
              <button type="button" className="btn" disabled={busy} onClick={() => onStartMiniGame("market", topic.id, fruits)}>
                <img src="/art/fruit/cherries.webp" width="36" height="36" alt="" />{t("Tilchi bozori")}
              </button>
            )}
            {!practice && onStartTraining && !recall.length && !!reviewWords.length && (
              <button type="button" className="btn" onClick={() => onStartTraining()} disabled={busy}>
                <IconNext /> {t("Eslab koʻr")}
                <span lang={course}>{reviewWords.map((w) => w.en).join(", ")}</span>
              </button>
            )}
          </div>
        </section>
      )}
      <section className="world-atlas" id="journey-map" aria-labelledby="map-title">
        <div className="atlas-heading">
          <h2 id="map-title" tabIndex={-1} ref={atlas}><IconPath />{t("Sayohat xaritasi")}</h2>
          <button type="button" onClick={backToLesson}><IconNext size={18} />{t("Darsga qaytish")}</button>
        </div>
        <p>{t(`${topics.length} ta mavzudan ${completedTopics} tasi tugadi.`)}</p>
        <ol>
          {topics.map((world, index) => {
            const done = world.lessons.filter((lesson) => lesson.completed).length;
            const locked = activeIndex >= 0 && index > activeIndex && !done;
            const complete = done === world.lessons.length;
            const selected = world.id === topic.id;
            // Reverse every other row while retaining the reading and tab order.
            const column = (width: number) => Math.floor(index / width) % 2
              ? width - index % width : index % width + 1;
            return (
              <li key={world.id} data-complete={complete}
                style={{ "--wide": column(4), "--narrow": column(2) } as CSSProperties}>
                <svg className="atlas-road" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M0 0 Q50 130 100 0" vectorEffect="non-scaling-stroke" />
                  <path d="M0 0 C120 0 120 100 0 100" vectorEffect="non-scaling-stroke" />
                </svg>
                <button type="button" aria-pressed={selected} disabled={locked || busy}
                  aria-current={index === activeIndex ? "location" : undefined}
                  onClick={() => {
                    onSelectTopic(world.id);
                    backToLesson();
                  }}>
                  <span className="atlas-landmark" aria-hidden="true">
                    <Landmark id={world.id} fallback={world.artUrl} />
                    <span>{locked ? <IconLock size={18} /> : complete ? <IconCheck size={18} /> : <IconQuest size={18} />}</span>
                  </span>
                  <strong>{index + 1}. {t(world.titleUz)}</strong>
                  <small>{locked ? t("Yopiq") : complete ? t("Tugadi") : t(`${done}/${world.lessons.length} dars`)}</small>
                </button>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

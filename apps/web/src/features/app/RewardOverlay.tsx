import type { LessonDetail, PathResponse, VocabEntry } from "../../api";
import { IconCrown, IconDrop, IconPath, IconPlay } from "../../icons";
import { RoundStars } from "../lesson/RoundStars";
import type { DoneStats } from "../lesson/useLessonSession";
import { Hero } from "../profile/Hero";
import type { Learner } from "../profile/profile";
import { PracticeResult } from "../reward/PracticeResult";
import { RewardScene } from "../reward/RewardScene";

interface RewardOverlayProps {
  doneStats: DoneStats;
  data: PathResponse | undefined;
  lesson: LessonDetail | null;
  learner: Learner | undefined;
  vocab: VocabEntry[];
  muted: boolean;
  busy: boolean;
  errorMsg: string | null;
  t: (text: string) => string;
  onStartLesson: (lessonId: string) => void;
  onOpenMap: () => void;
}

export function RewardOverlay({
  doneStats,
  data,
  lesson,
  learner,
  vocab,
  muted,
  busy,
  errorMsg,
  t,
  onStartLesson,
  onOpenMap,
}: RewardOverlayProps) {
  const card = doneStats.card;
  const profile = data?.profile;
  const next = doneStats.stars && data?.topics.flatMap((topic) => topic.lessons).find((entry) => !entry.completed);
  const pStats = doneStats.practice;
  const pTotal = pStats ? pStats.independent + pStats.assisted + pStats.missed : 0;
  const accuracy = pTotal > 0 && pStats ? Math.round((pStats.independent / pTotal) * 100) : null;
  const isGolden = pTotal > 0 && !!pStats && pStats.independent === pTotal && pStats.missed === 0;
  const bestCombo = doneStats.bestCombo ?? 0;

  return (
    <RewardScene
      hero={learner?.hero}
      nickname={learner?.nickname}
      lesson={lesson ?? undefined}
      t={t}
      muted={muted}
      card={card}
      word={card && vocab.find((word) => word.id === card.id)}
      next={
        next && (data?.remainingFreeLessons == null || data.remainingFreeLessons > 0) ? (
          <button type="button" className="btn btn-green" disabled={busy} onClick={() => onStartLesson(next.id)}>
            <IconPlay size={20} /> {t("Keyingi dars")}
          </button>
        ) : null
      }
      actions={
        <>
          <button type="button" className="btn btn-surface" disabled={busy} onClick={onOpenMap}>
            <IconPath size={20} /> {t("Xaritaga qaytish")}
          </button>
          {errorMsg && <p role="alert">{t(errorMsg)}</p>}
        </>
      }
    >
      {isGolden && (
        <span className="golden-crown-badge">
          <IconCrown size={20} /> {t("Oltin bosqich")}
        </span>
      )}
      {doneStats.stars ? (
        <RoundStars t={t} stars={doneStats.stars} />
      ) : (
        <img src="/art/trophy-win.jpg" alt="" className="trophy-img" width="144" height="144" />
      )}
      {doneStats.stars && lesson && profile && doneStats.practice && doneStats.practice.lessonId === lesson.id ? (
        <PracticeResult
          lesson={lesson}
          profile={profile}
          practice={doneStats.practice}
          drops={doneStats.dropsEarned ?? 0}
          vocab={vocab}
          muted={muted}
          t={t}
        />
      ) : (
        <h1>{t(doneStats.stars ? "Bekatdan oʻtding!" : "Mashq tugadi!")}</h1>
      )}
      <div className="reward-meter">
        <strong>+{doneStats.xpEarned} XP</strong>
        {accuracy !== null && <strong>{accuracy}% {t("aniqlik")}</strong>}
        {bestCombo >= 2 && <strong>{bestCombo}x {t("combo")}</strong>}
        {!!doneStats.dropsEarned && (
          <strong>
            <IconDrop size={20} /> +{doneStats.dropsEarned} {t("tomchi")}
          </strong>
        )}
      </div>
      {doneStats.streakRecovered && <p>{t("Kunlar seriyang tiklandi!")}</p>}
    </RewardScene>
  );
}

interface PaywallCardProps {
  learner: Learner | undefined;
  freeLimit: number;
  busy: boolean;
  t: (text: string) => string;
  onStartTraining: () => void;
  onBack: () => void;
}

export function PaywallCard({ learner, freeLimit, busy, t, onStartTraining, onBack }: PaywallCardProps) {
  return (
    <section className="card">
      <div className="mascot-card">
        <Hero id={learner?.hero ?? "fox"} size={76} />
        <h1>{t(`Bugungi ${freeLimit} ta bepul dars tugadi`)}</h1>
      </div>
      <p>{t("Ertaga yangi darslarni boshlashing mumkin.")}</p>
      <button type="button" className="btn btn-green" disabled={busy} onClick={onStartTraining}>
        {t("Soʻzlarni takrorlash")}
      </button>
      <div className="row">
        <button type="button" className="btn" onClick={onBack}>
          {t("Orqaga")}
        </button>
      </div>
    </section>
  );
}

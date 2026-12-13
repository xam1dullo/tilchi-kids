import { useState } from "react";
import type { PathResponse, VocabEntry } from "../../api";
import type { Checkpoint } from "../../checkpoint";
import { IconNext, IconSpeaker } from "../../icons";
import { buildLearningEvidence } from "./evidence";

type Props = {
  data: PathResponse;
  vocab: VocabEntry[];
  checkpoint?: Checkpoint;
  course: "en" | "ru";
  busy?: boolean;
  t: (text: string) => string;
  onOpenMap?: () => void;
  onSpeakWord: (word: VocabEntry, onFail: () => void) => boolean;
};

export function LearningEvidence({ data, vocab, checkpoint, course, busy = false, t, onOpenMap, onSpeakWord }: Props) {
  const [audioFailed, setAudioFailed] = useState(false);
  const evidence = buildLearningEvidence(data, vocab, checkpoint);
  const { accuracy, nextStep } = evidence;

  function handleSpeak(word: VocabEntry) {
    setAudioFailed(false);
    if (!onSpeakWord(word, () => setAudioFailed(true))) {
      setAudioFailed(true);
    }
  }

  return (
    <section className="family-block family-paper evidence-card" aria-labelledby="parent-evidence-title">
      <h2 id="parent-evidence-title">{t("Oʻrganish dalillari")}</h2>

      <dl className="evidence-metrics num">
        <div>
          <dt>{t("Oʻzlashtirilgan mavzular")}</dt>
          <dd>
            {evidence.masteredTopicCount}/{evidence.totalTopics}
          </dd>
        </div>
        <div>
          <dt>{t("Mustaqil javoblar")}</dt>
          <dd>
            {accuracy.ratePct !== null
              ? `${accuracy.ratePct}% (${accuracy.independent}/${accuracy.total})`
              : t("Hali yoʻq")}
          </dd>
        </div>
        <div>
          <dt>{t("Takrorlash kerak")}</dt>
          <dd>
            {evidence.totalWeakWordCount} {t("ta soʻz")}
          </dd>
        </div>
      </dl>

      {evidence.visibleTopics.length > 0 ? (
        <ul className="evidence-topics">
          {evidence.visibleTopics.map((row) => (
            <li key={row.id} className="evidence-topic-row">
              <div className="evidence-topic-head">
                <strong>{t(row.titleUz)}</strong>
                <span className="num">
                  {row.completedLessons}/{row.totalLessons} {t("dars")}
                  {row.totalWords > 0 ? ` · ${row.learnedWords}/${row.totalWords} ${t("soʻz")}` : ""}
                </span>
              </div>
              <div
                className="evidence-bar"
                role="progressbar"
                aria-valuenow={row.pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={t(row.titleUz)}
              >
                <span className="evidence-bar-fill" style={{ width: `${row.pct}%` }} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="evidence-empty">{t("Birinchi darsdan soʻng mavzular boʻyicha natijalar shu yerda koʻrinadi.")}</p>
      )}

      <div className="evidence-next">
        <h3>{t("Keyingi 1 ta qadam")}</h3>
        {nextStep.kind === "resume" && (
          <>
            <p>
              {t("Tugallanmagan darsni yakunlang:")} «{t(nextStep.lessonTitleUz)}».
            </p>
            {onOpenMap && (
              <button type="button" className="btn btn-green" onClick={onOpenMap} disabled={busy}>
                {t("Darsni davom ettirish")} <IconNext />
              </button>
            )}
          </>
        )}
        {nextStep.kind === "review_words" && (
          <>
            <p>{t("Bugun shu soʻzlarni birga eshitib qaytaring:")}</p>
            <ul className="practice-review">
              {nextStep.words.map((word) => (
                <li key={word.id}>
                  <button type="button" className="btn btn-surface" onClick={() => handleSpeak(word)}>
                    <IconSpeaker />
                    <span lang={course}>{word.en}</span>
                  </button>
                  <span>{t(word.uz)}</span>
                </li>
              ))}
            </ul>
            {audioFailed && <p role="alert">{t("Ovoz ishlamadi. Soʻzni birga oʻqib koʻring.")}</p>}
          </>
        )}
        {nextStep.kind === "next_lesson" && (
          <>
            <p>
              {t("Keyingi dars:")} «{t(nextStep.topicTitleUz)} · {t(nextStep.lessonTitleUz)}».
            </p>
            {onOpenMap && (
              <button type="button" className="btn btn-green" onClick={onOpenMap} disabled={busy}>
                {t("Darsga oʻtish")} <IconNext />
              </button>
            )}
          </>
        )}
        {nextStep.kind === "all_done" && (
          <p>
            {t("Barcha mavzular yakunlandi. Istalgan mavzuni birga takrorlang.")} ({nextStep.learnedCount} {t("ta soʻz")})
          </p>
        )}
        {nextStep.kind === "start_first" && (
          <p>{t("Birinchi darsni boshlang. Natijalar shu yerda koʻrinadi.")}</p>
        )}
      </div>
    </section>
  );
}

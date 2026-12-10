import type React from "react";
import { kidsApi, type PathResponse, type VocabEntry } from "../../api";
import { IconCertificate, IconSpeaker } from "../../icons";
import { speakEnglish } from "../../sound";

type Props = {
  t: (text: string) => string;
  data: PathResponse;
  vocab: VocabEntry[];
  loginResult: string;
  childInput: string;
  goalInput: number;
  parentNotice: string | null;
  copiedReport: boolean;
  busy: boolean;
  onChangeChildInput: (value: string) => void;
  onChangeGoalInput: (value: number) => void;
  onSaveSettings: (e: React.FormEvent) => void;
  onSetCopiedReport: (value: boolean) => void;
  onSetParentNotice: (value: string | null) => void;
  onLogout: () => void;
  onDeleteData: () => void;
};

export function ParentView({
  t,
  data,
  vocab,
  loginResult,
  childInput,
  goalInput,
  parentNotice,
  copiedReport,
  busy,
  onChangeChildInput,
  onChangeGoalInput,
  onSaveSettings,
  onSetCopiedReport,
  onSetParentNotice,
  onLogout,
  onDeleteData,
}: Props) {
  const { profile } = data;
  const learnedWords = vocab.filter((word) => word.learned);
  const practice = profile.lastPractice;
  const reviewLines = (practice?.reviewWordIds ?? []).flatMap((id) => {
    const word = vocab.find((entry) => entry.id === id);
    return word ? [word] : [];
  });
  const reportText = practice
    ? [
        `Tilchi Kids · ${profile.childName}`,
        t(`Oxirgi oʻyin: ${practice.lessonTitleUz}`),
        t(
          `Mustaqil: ${practice.independent}. Yordam bilan: ${practice.assisted}. Topilmagan: ${practice.missed}.`,
        ),
        t(`Qayta mashqda yordamsiz: ${practice.recalled}.`),
        ...reviewLines.map(
          (word) =>
            `${t("Takrorlash")}: ${word.en}. ${t("Birga ayting")}: ${word.exampleEn}`,
        ),
      ].join("\n")
    : "";

  const rank =
    profile.completedLessonIds.length >= 6
      ? "Oltin daraja"
      : profile.completedLessonIds.length >= 2
        ? "Kumush daraja"
        : "Bronza daraja";

  return (
    <section className="card">
      {!data.signedIn ? (
        <>
          <h1>{t("Ota-ona uchun kirish")}</h1>
          <p>
            {t(
              "Natijalarni boshqa qurilmada davom ettirish va sozlamalarni boshqarish uchun kiring.",
            )}
          </p>
          {loginResult === "#parent-login-error" && (
            <p role="alert">
              {t("Google orqali kirib boʻlmadi. Qayta urinib koʻring.")}
            </p>
          )}
          {data.googleEnabled ? (
            <a className="btn btn-blue" href={kidsApi.googleLogin}>
              {t("Google orqali kirish")}
            </a>
          ) : (
            <p role="status">{t("Google orqali kirish hozircha sozlanmagan.")}</p>
          )}
        </>
      ) : (
        <>
          <h1>{t("Ota-ona paneli")}</h1>
          <div className="stat-grid num">
            <div className="stat-cell">
              <span className="stat-value">{profile.xp}</span>
              <span className="stat-key">{t("Jami")} XP</span>
            </div>
            <div className="stat-cell">
              <span className="stat-value">
                {profile.completedLessonIds.length}
              </span>
              <span className="stat-key">{t("Darslar")}</span>
            </div>
            <div className="stat-cell">
              <span className="stat-value">{profile.streakDays}</span>
              <span className="stat-key">{t("Kun")}</span>
            </div>
          </div>
          <form onSubmit={onSaveSettings} className="parent-form">
            <label className="parent-field">
              {t("Bolaning ismi")}
              <input
                className="input"
                value={childInput}
                maxLength={40}
                required
                onChange={(e) => onChangeChildInput(e.target.value)}
              />
            </label>
            <label className="parent-field">
              {t("Kunlik mashq maqsadi")}
              <select
                className="input"
                value={goalInput}
                onChange={(e) => onChangeGoalInput(Number(e.target.value))}
              >
                <option value={10}>{t("10 daqiqa")}</option>
                <option value={15}>{t("15 daqiqa")}</option>
                <option value={20}>{t("20 daqiqa")}</option>
              </select>
            </label>
            <button type="submit" disabled={busy} className="btn btn-blue">
              {t("Saqlash")}
            </button>
          </form>
          {parentNotice && <p>{t(parentNotice)}</p>}

          <div className="tg-report">
            <h2>{t("Oxirgi oʻyin natijasi")}</h2>
            {practice ? (
              <>
                <strong>{t(practice.lessonTitleUz)}</strong>
                <dl className="practice-results num">
                  <div>
                    <dt>{t("Mustaqil")}</dt>
                    <dd>{practice.independent}</dd>
                  </div>
                  <div>
                    <dt>{t("Yordam bilan")}</dt>
                    <dd>{practice.assisted}</dd>
                  </div>
                  <div>
                    <dt>{t("Topilmagan")}</dt>
                    <dd>{practice.missed}</dd>
                  </div>
                </dl>
                <p>{t(`Qayta mashqda yordamsiz: ${practice.recalled}.`)}</p>
                {reviewLines.length > 0 && (
                  <>
                    <h3>{t("Keyingi mashq")}</h3>
                    <ul className="practice-review">
                      {reviewLines.map((word) => (
                        <li key={word.id}>
                          <button
                            type="button"
                            className="btn btn-surface"
                            onClick={() =>
                              speakEnglish(
                                word.exampleEn,
                                false,
                                undefined,
                                word.sentenceAudioEnUrl,
                              )
                            }
                          >
                            <IconSpeaker />
                            <span lang="en">{word.exampleEn}</span>
                          </button>
                          <span>{t(word.exampleUz)}</span>
                        </li>
                      ))}
                    </ul>
                    <p>
                      {t(
                        "Gapni birga ayting, keyin boladan soʻzni boshqa rasmda topishini soʻrang.",
                      )}
                    </p>
                  </>
                )}
                <button
                  type="button"
                  className="btn btn-blue"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(reportText);
                      onSetCopiedReport(true);
                    } catch {
                      onSetParentNotice("Hisobotdan nusxa olib boʻlmadi.");
                    }
                  }}
                >
                  {t(copiedReport ? "Nusxalandi!" : "Telegram uchun nusxalash")}
                </button>
              </>
            ) : (
              <p>{t("Birinchi oʻyin tugagach, javoblar shu yerda koʻrinadi.")}</p>
            )}
          </div>

          <div className="cert-card">
            <IconCertificate size={36} />
            <h2>{t("Tilchi Kids Sertifikati")}</h2>
            <p className="cert-name">{profile.childName}</p>
            <p>
              {t(`${rank} · ${learnedWords.length} ta inglizcha soʻz`)} ·{" "}
              {profile.xp} XP
            </p>
            <button
              type="button"
              className="btn btn-green"
              onClick={() => window.print()}
            >
              {t("Sertifikatni chop etish")}
            </button>
          </div>

          <button
            type="button"
            disabled={busy}
            className="btn btn-surface"
            onClick={onLogout}
          >
            {t("Akkauntdan chiqish")}
          </button>
        </>
      )}

      <p>
        <a href="/privacy">{t("Maxfiylik siyosati")}</a>
      </p>
      <button
        type="button"
        disabled={busy}
        className="btn btn-surface"
        onClick={() => {
          if (window.confirm(t("Bolaning barcha natijalari butunlay oʻchiriladi. Davom etasizmi?"))) onDeleteData();
        }}
      >
        {t("Maʼlumotlarni oʻchirish")}
      </button>
    </section>
  );
}

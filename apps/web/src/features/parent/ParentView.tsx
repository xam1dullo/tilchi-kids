import { useEffect, useState, type FormEvent } from "react";
import { useForm } from "@tanstack/react-form";
import type { AgeBand } from "@tilchi-kids/domain";
import { ConfirmDialog } from "./ConfirmDialog";
import { LanguagePicker } from "../profile/LanguagePicker";
import { AgeBandSelector } from "../profile/AgeBandSelector";
import type { UiLocale } from "../../i18n";
import type { Checkpoint } from "../../checkpoint";
import { AnswerCounts, WeeklySummary } from "./WeeklySummary";
import { ShareCourse } from "./ShareCourse";
import { course, courseName, switchCourse } from "../../course";
import { practiceReport, reviewWords } from "./report";
import "./parent.css";
import { kidsApi, type PathResponse, type VocabEntry } from "../../api";
import { IconCertificate, IconSpeaker, IconMic, IconNext, IconBook, IconLock } from "../../icons";
import { speakEnglish, stopSpeech } from "../../sound";

type Props = {
  speechAllowed?: boolean;
  onChangeSpeech?: (allowed: boolean) => void;
  t: (text: string) => string;
  locale: UiLocale;
  ageBand?: AgeBand;
  onAgeBand?: (band: AgeBand) => void;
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
  onSaveSettings: (e: FormEvent, values?: ParentSettingsValues) => void;
  onSetCopiedReport: (value: boolean) => void;
  onSetParentNotice: (value: string | null) => void;
  onLogout: () => void;
  checkpoint?: Checkpoint;
  onOpenMap?: () => void;
  onDeleteData: () => void;
};

export function ParentView({
  t,
  locale,
  ageBand = "8-9",
  onAgeBand,
  data,
  vocab,
  loginResult,
  childInput,
  goalInput,
  parentNotice,
  copiedReport,
  busy,
  speechAllowed = false,
  onChangeSpeech,
  onChangeChildInput,
  onChangeGoalInput,
  onSaveSettings,
  onSetCopiedReport,
  onSetParentNotice,
  onLogout,
  checkpoint,
  onOpenMap,
  onDeleteData,
}: Props) {
  const { profile } = data;
  const pausedTopic =
    checkpoint &&
    data.topics.find(
      (topic) =>
        topic.lessons.some((lesson) => lesson.id === checkpoint.lessonId) || `boss:${topic.id}` === checkpoint.lessonId,
    );
  const pausedLesson =
    pausedTopic?.lessons.find((lesson) => lesson.id === checkpoint?.lessonId)?.titleUz ??
    (pausedTopic ? `${pausedTopic.titleUz} · Yakuniy sinov` : "");
  const learnedWords = vocab.filter((word) => word.learned);
  const weakParentWords = vocab.filter((word) => word.needsReview || profile.mistakeWordIds.includes(word.id)).slice(0, 3);
  const practice = profile.lastPractice;
  const reviewLines = reviewWords(practice, vocab);
  const language = courseName[course];
  const reportText = practice ? practiceReport(practice, reviewLines, language, t) : "";
  const [copyFailed, setCopyFailed] = useState(false);
  const [audioFailed, setAudioFailed] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pendingCourse, setPendingCourse] = useState<"en" | "ru">();
  const lessons = profile.completedLessonIds.length;
  const rank = lessons >= 6 ? "Oltin daraja" : lessons >= 2 ? "Kumush daraja" : "Bronza daraja";
  useEffect(() => () => stopSpeech(), []);

  function playExample(word: VocabEntry) {
    setAudioFailed(false);
    if (!speakEnglish(word.exampleEn, false, () => setAudioFailed(true), word.sentenceAudioEnUrl)) {
      setAudioFailed(true);
    }
  }

  return (
    <section className="family-view">
      <header className="family-intro">
        <div className="family-heading">
          <div>
            <h1>{t("Ota-ona paneli")}</h1>
            <p>
              {t(language)} · {t(data.signedIn ? "Hisobingizdagi natijalar" : "Mehmon sifatida oʻynayapsiz")}
            </p>
          </div>
          <svg className="family-flight" aria-hidden="true" viewBox="0 0 210 108">
            <circle cx="157" cy="42" r="36" fill="var(--accent)" />
            <path
              fill="var(--white)"
              d="M1 92a15 15 0 0 1 16-15 24 24 0 0 1 46-3 18 18 0 0 1 22 18ZM128 72a14 14 0 0 1 17-14 21 21 0 0 1 40 0 15 15 0 0 1 20 14Z"
            />
            <path fill="var(--brand)" d="M40 38 160 9 111 91 88 62Z" />
            <path fill="var(--ink)" d="m78 57 82-48-64 63-19 10Z" />
            <path fill="var(--surface-lip)" d="m78 57 82-48-72 53-11 20Z" />
          </svg>
        </div>
        {(lessons > 0 || profile.xp > 0 || data.signedIn) && (
          <section className="family-totals">
            <h2>{t("Umumiy natijalar")}</h2>
            <dl className="practice-results num">
              <div>
                <dt>{t("Darslar")}</dt>
                <dd>{lessons}</dd>
              </div>
              <div>
                <dt>{t("Jami")} XP</dt>
                <dd>{profile.xp}</dd>
              </div>
              <div>
                <dt>{t("Ketma-ket kunlar")}</dt>
                <dd>{profile.streakDays}</dd>
              </div>
            </dl>
            {vocab.length > 0 && <span>{t(`${learnedWords.length} ta soʻz darsda toʻgʻri topildi.`)}</span>}
          </section>
        )}
      </header>

      <section className="family-block language-settings" aria-labelledby="language-settings-title">
        <h2 id="language-settings-title">{t("Tillar")}</h2>
        <LanguagePicker locale={locale} t={t} />
        <label className="parent-field">
          {t("Oʻrganiladigan til")}
          <select
            className="lang-select"
            value={course}
            disabled={busy}
            onChange={(e) => {
              const next = e.target.value === "ru" ? "ru" : "en";
              if (
                data.signedIn &&
                profile &&
                (childInput !== profile.childName || goalInput !== profile.dailyGoalMin)
              ) {
                setPendingCourse(next);
                return;
              }
              switchCourse(next, "parent");
            }}
          >
            {(["en", "ru"] as const).map((id) => (
              <option key={id} value={id}>
                {t(courseName[id])}
              </option>
            ))}
          </select>
        </label>
      </section>

      <div className="family-columns">
        <div className="family-stack">
          {checkpoint && (
            <section className="family-block family-paper">
              <h2>{t("Tugallanmagan dars")}</h2>
              {pausedLesson && <strong>{t(pausedLesson)}</strong>}
              <p className="num">
                {t(checkpoint.inReview ? "Takrorlash" : "Dars qadami")} {checkpoint.step + 1}/
                {checkpoint.inReview ? checkpoint.reviewIds.length : checkpoint.itemIds.length}
                {" · "}
                {t(`${checkpoint.drops} tomchi`)}
              </p>
              <p>{t("Shu qurilmada xaritadan davom etish mumkin. Natija dars tugagach hisobotga qoʻshiladi.")}</p>
              {onOpenMap && (
                <button type="button" className="btn btn-green" onClick={onOpenMap} disabled={busy}>
                  {t("Xaritani ochish")} <IconNext />
                </button>
              )}
            </section>
          )}
          {(practice || !checkpoint) && (
            <section className="family-block family-paper">
              {practice ? (
                <>
                  <h2>{t("Oxirgi oʻyin natijasi")}</h2>
                  <strong>{t(practice.lessonTitleUz)}</strong>
                  <AnswerCounts counts={practice} t={t} />
                </>
              ) : (
                <>
                  <h2>{t("Farzandingiz qanday oʻrganadi?")}</h2>
                  <p>
                    {t(
                      "Bola soʻzni tinglab, rasmni topadi. Darsdan soʻng mustaqil javoblar sonini shu yerda koʻrasiz.",
                    )}
                  </p>
                </>
              )}

              <h3>
                <IconBook />
                {t("Uyda birga mashq qiling")}
              </h3>
              {reviewLines.length > 0 ? (
                <>
                  <p>{t("Gapni birga ayting. Soʻng boladan shu soʻzga mos boshqa rasm topishini soʻrang.")}</p>
                  <ul className="practice-review">
                    {reviewLines.map((word) => (
                      <li key={word.id}>
                        <button type="button" className="btn btn-surface" onClick={() => playExample(word)}>
                          <IconSpeaker />
                          <span lang={course}>{word.exampleEn}</span>
                        </button>
                        <span>{t(word.exampleUz)}</span>
                      </li>
                    ))}
                  </ul>
                  {audioFailed && <p role="alert">{t("Ovoz ishlamadi. Gapni birga oʻqib koʻring.")}</p>}
                </>
              ) : practice && practice.independent > 0 && !practice.assisted && !practice.missed ? (
                <p>
                  {t(
                    "Farzandingiz barcha javoblarni mustaqil topdi. Endi u sizga darsdagi bir soʻzni oʻrgatsin. Siz esa shu soʻzga mos rasmni toping.",
                  )}
                </p>
              ) : practice ? (
                <p>
                  {t(
                    "Lugʻatdan bitta tanish soʻzni tanlang. Avval rasmni koʻrsating, keyin soʻzni aytib berishini soʻrang.",
                  )}
                </p>
              ) : (
                <p>
                  {t("Farzandingizga")} <strong lang={course}>{course === "ru" ? "«красный»" : "«red»"}</strong>{" "}
                  {t("deb ayting. Xonadan qizil buyum topishini soʻrang. Keyin rollarni almashtiring.")}
                </p>
              )}

              {!checkpoint && onOpenMap && (
                <button type="button" className="btn btn-green" onClick={onOpenMap} disabled={busy}>
                  {t("Xaritani ochish")} <IconNext />
                </button>
              )}
              {practice && (
                <>
                  <button
                    type="button"
                    className="btn btn-surface"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(reportText);
                        setCopyFailed(false);
                        onSetCopiedReport(true);
                      } catch {
                        onSetCopiedReport(false);
                        setCopyFailed(true);
                      }
                    }}
                  >
                    {t("Telegram uchun nusxalash")}
                  </button>
                  <span role="status">
                    {t(copiedReport ? "Hisobot nusxalandi." : "Hisobotga bolaning ismi kiritilmaydi.")}
                  </span>
                  {copyFailed && (
                    <label className="parent-field">
                      {t("Hisobotni quyidan nusxalang.")}
                      <textarea readOnly rows={6} value={reportText} onFocus={(e) => e.target.select()} />
                    </label>
                  )}
                </>
              )}
            </section>
          )}

          <WeeklySummary rows={profile.weeklyDays} language={language} t={t} />
          <section className="family-block family-paper">
            <h2>{t("Uyda 1 daqiqa birga qaytarish")}</h2>
            <p className="num">
              {t(`Oʻrganilgan soʻzlar: ${learnedWords.length} ta`)}
            </p>
            {weakParentWords.length > 0 ? (
              <>
                <p>{t("Bu hafta qiynalgan 3 ta soʻzni birga eshitib, baland ovozda qaytaring:")}</p>
                <ul className="practice-review">
                  {weakParentWords.map((word) => (
                    <li key={word.id}>
                      <button
                        type="button"
                        className="btn btn-surface"
                        onClick={() => speakEnglish(word.en, false, () => setAudioFailed(true), word.audioEnUrl)}
                      >
                        <IconSpeaker />
                        <span lang={course}>{word.en}</span>
                      </button>
                      <span>{t(word.uz)}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <p>{t("Hozircha qiynalgan soʻzlar yoʻq. Oʻrganilgan soʻzlardan 3 tasini birga aytib koʻring.")}</p>
            )}
          </section>

          {data.signedIn && (
            <section className="cert-card">
              <IconCertificate size={36} />
              <h2>{t("Tilchi Kids Sertifikati")}</h2>
              <p className="cert-name">{profile.childName}</p>
              <p>
                {t(language)} · {t(rank)} · {profile.xp} XP
              </p>
              {vocab.length > 0 && <p>{t(`${learnedWords.length} ta soʻz darsda toʻgʻri topildi.`)}</p>}
              <button type="button" className="btn btn-green" onClick={() => window.print()}>
                {t("Sertifikatni chop etish")}
              </button>
            </section>
          )}
        </div>

        <div className="family-stack family-settings">
          <section className="family-block">
            <AgeBandSelector t={t} value={ageBand} onChange={onAgeBand ?? (() => {})} hint />
          </section>
          <section className="family-block">
            {!data.signedIn ? (
              <>
                <h2>{t("Ota-ona uchun kirish")}</h2>
                <p>{t("Oʻyin uchun hisob shart emas. Boshqa qurilmada davom etish uchun kiring.")}</p>
                {loginResult === "#parent-login-error" && (
                  <p role="alert">{t("Google orqali kirib boʻlmadi. Qayta urinib koʻring.")}</p>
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
                <h2>{t("Mashq sozlamalari")}</h2>
                <ParentSettingsForm
                  t={t}
                  childInput={childInput}
                  goalInput={goalInput}
                  busy={busy}
                  onChangeChildInput={onChangeChildInput}
                  onChangeGoalInput={onChangeGoalInput}
                  onSaveSettings={onSaveSettings}
                />
                <button type="button" disabled={busy} className="btn" onClick={onLogout}>
                  {t("Akkauntdan chiqish")}
                </button>
              </>
            )}
            {parentNotice && <p role="status">{t(parentNotice)}</p>}
          </section>

          <section className="family-block family-paper">
            {onChangeSpeech && (
              <>
                <h2>
                  <IconMic />
                  {t("Talaffuz va maxfiylik")}
                </h2>
                <strong role="status">
                  {t(speechAllowed ? "Tashqi nutq xizmati yoqilgan" : "Tashqi nutq xizmati oʻchiq")}
                </strong>
                <p>
                  {t(
                    "Talaffuzni tekshirish uchun brauzer ovozni tashqi xizmatga yuborishi mumkin. Bu sozlama shu brauzerda ikkala kursga amal qiladi.",
                  )}
                </p>
                <button
                  type="button"
                  className="btn btn-surface"
                  aria-pressed={speechAllowed}
                  onClick={() => onChangeSpeech(!speechAllowed)}
                >
                  {t(speechAllowed ? "Faqat qurilmada yozish" : "Talaffuzni tekshirishga ruxsat berish")}
                </button>
              </>
            )}
            <a className="family-policy" href="/privacy.html">
              <IconLock size={20} />
              {t("Maxfiylik siyosati")}
            </a>
          </section>

          <section className="family-block family-faq">
            <h2>{t("Ota-onalar savollari")}</h2>
            <details>
              <summary>{t("Oʻyin kimga mos?")}</summary>
              <p>
                {t(
                  "Darslar 6 yoshdan 10 yoshgacha boʻlgan bolalarga moʻljallangan. Oʻqishni endi oʻrganayotgan bolaga birinchi darsda yonida oʻtirib yordam bering.",
                )}
              </p>
            </details>
            <details>
              <summary>{t("Nechta dars bepul?")}</summary>
              <p>{t(`Bepul rejada har bir til uchun kuniga ${data.freeDailyLimit} ta yangi dars oʻtish mumkin.`)}</p>
              {data.remainingFreeLessons !== null && (
                <p>{t(`Bugun ${data.remainingFreeLessons} ta yangi dars qoldi.`)}</p>
              )}
            </details>
            <details>
              <summary>{t("Haftalik hisobot qanday hisoblanadi?")}</summary>
              <p>
                {t(
                  "Bugun va undan oldingi 6 kunda tugatilgan darslar hisobga olinadi. Bir darsni qayta tugatsangiz, u ham sanaladi. Bir xil soʻz esa faqat bir marta sanaladi.",
                )}
              </p>
              <p>
                {t(
                  "Haftalarni solishtirish uchun har ikki davrda ham kamida 2 kun mashq qilish va 8 ta savolga javob berish kerak. Mustaqil javoblar ulushi birinchi urinishlar asosida hisoblanadi.",
                )}
              </p>
            </details>
            <details>
              <summary>{t("Mikrofon kerakmi?")}</summary>
              <p>
                {t(
                  "Tinglash va rasm tanlash uchun mikrofon kerak emas. Nutqni tanish uchun ruxsat bersangiz, brauzer ovozni tashqi xizmatga yuborishi mumkin.",
                )}
              </p>
            </details>
            <details>
              <summary>{t("Natijalar qayerda saqlanadi?")}</summary>
              <p>
                {t(
                  "Natijalar serverda saqlanadi. Mehmon profilini brauzerdagi cookie orqali aniqlaymiz. Cookie oʻchirilsa, mehmon profiliga kirish yoʻqolishi mumkin.",
                )}
              </p>
            </details>
          </section>

          <section className="family-block">
            <ShareCourse t={t} />
            <details>
              <summary>{t("Maʼlumotlarni oʻchirish")}</summary>
              <p>{t("Ikkala kursdagi natijalar ham oʻchadi. Ularni tiklab boʻlmaydi.")}</p>
              <button
                type="button"
                disabled={busy}
                className="btn"
                onClick={() => {
                  setConfirmDelete(true);
                }}
              >
                {t("Maʼlumotlarni oʻchirish")}
              </button>
            </details>
          </section>
        </div>
      </div>
      {pendingCourse && (
        <ConfirmDialog
          message={t("Oʻzgarishlar saqlanmagan. Saqlamasdan tilni almashtirasizmi?")}
          confirmLabel={t("Almashtirish")}
          cancelLabel={t("Bekor qilish")}
          onCancel={() => setPendingCourse(undefined)}
          onConfirm={() => {
            const next = pendingCourse;
            setPendingCourse(undefined);
            switchCourse(next, "parent");
          }}
        />
      )}
      {confirmDelete && (
        <ConfirmDialog
          message={t("Har ikki kursdagi barcha natijalar butunlay oʻchiriladi. Davom etasizmi?")}
          confirmLabel={t("Oʻchirish")}
          cancelLabel={t("Bekor qilish")}
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => {
            setConfirmDelete(false);
            onDeleteData();
          }}
        />
      )}
    </section>
  );
}

export type ParentSettingsValues = { childName: string; dailyGoalMin: number };

export function validateChildName(childName: string) {
  return childName.trim() ? undefined : "required";
}

// Parent practice settings on @tanstack/react-form. The draft stays mirrored in
// App (childInput/goalInput) so the unsaved-changes course switch prompt and
// the profile sync keep working exactly as before.
function ParentSettingsForm({
  t,
  childInput,
  goalInput,
  busy,
  onChangeChildInput,
  onChangeGoalInput,
  onSaveSettings,
}: {
  t: (text: string) => string;
  childInput: string;
  goalInput: number;
  busy: boolean;
  onChangeChildInput: (value: string) => void;
  onChangeGoalInput: (value: number) => void;
  onSaveSettings: (e: FormEvent, values?: ParentSettingsValues) => void;
}) {
  const form = useForm({
    defaultValues: { childName: childInput, dailyGoalMin: goalInput },
  });
  useEffect(() => {
    if (form.getFieldValue("childName") !== childInput) form.setFieldValue("childName", childInput);
  }, [childInput, form]);
  useEffect(() => {
    if (form.getFieldValue("dailyGoalMin") !== goalInput) form.setFieldValue("dailyGoalMin", goalInput);
  }, [goalInput, form]);
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (validateChildName(form.getFieldValue("childName"))) return;
        onSaveSettings(event, {
          childName: form.getFieldValue("childName"),
          dailyGoalMin: form.getFieldValue("dailyGoalMin"),
        });
      }}
      className="parent-form"
    >
      <form.Field
        name="childName"
        validators={{ onChange: ({ value }) => validateChildName(value) }}
      >
        {(field) => (
          <label className="parent-field">
            {t("Bolaning ismi yoki taxallusi")}
            <input
              className="input"
              name={field.name}
              value={field.state.value}
              maxLength={40}
              required
              onBlur={field.handleBlur}
              onChange={(e) => {
                field.handleChange(e.target.value);
                onChangeChildInput(e.target.value);
              }}
            />
          </label>
        )}
      </form.Field>
      <form.Field name="dailyGoalMin">
        {(field) => (
          <label className="parent-field">
            {t("Kunlik mashq maqsadi")}
            <select
              className="input"
              name={field.name}
              value={field.state.value}
              onBlur={field.handleBlur}
              onChange={(e) => {
                const next = Number(e.target.value);
                field.handleChange(next);
                onChangeGoalInput(next);
              }}
            >
              {[10, 15, 20].map((n) => (
                <option key={n} value={n}>
                  {t(`${n} daqiqa`)}
                </option>
              ))}
            </select>
          </label>
        )}
      </form.Field>
      <form.Subscribe selector={(state) => state.values.childName}>
        {(childName) => (
          <button type="submit" disabled={busy || !childName.trim()} className="btn btn-blue">
            {t("Saqlash")}
          </button>
        )}
      </form.Subscribe>
    </form>
  );
}

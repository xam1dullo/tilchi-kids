import { useEffect, useId, useRef, useState, type FormEvent } from "react";

type Props = {
  t: (text: string) => string;
  onUnlock: () => void;
  onCancel: () => void;
};

function nextFactor() {
  return 6 + Math.floor(Math.random() * 4);
}

function newChallenge(): [number, number] {
  return [nextFactor(), nextFactor()];
}

// Multiplication of 6 to 9 keeps the check easy for an adult and harder for a young child.
export function ParentGate({ t, onUnlock, onCancel }: Props) {
  const id = useId();
  const [[left, right], setChallenge] = useState(newChallenge);
  const [answer, setAnswer] = useState("");
  const [failed, setFailed] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const answerRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    formRef.current?.scrollIntoView({ block: "center" });
    answerRef.current?.focus({ preventScroll: true });
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (Number(answer.trim()) === left * right && answer.trim() !== "") {
      onUnlock();
      return;
    }
    setFailed(true);
    setAnswer("");
    setChallenge(newChallenge());
  }

  return (
    <form ref={formRef} className="parent-gate" onSubmit={submit} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`}>{t("Ota-onalar uchun tekshiruv")}</h2>
      <p>{t("Davom etish uchun koʻpaytmani yozing.")}</p>
      <label className="parent-field" htmlFor={`${id}-answer`}>
        <span className="parent-gate-problem num">
          {left} × {right} =
        </span>
        <input
          ref={answerRef}
          id={`${id}-answer`}
          className="input parent-gate-answer"
          inputMode="numeric"
          autoComplete="off"
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
        />
      </label>
      {failed && <p role="alert">{t("Javob notoʻgʻri. Qayta urinib koʻring.")}</p>}
      <div className="parent-gate-actions">
        <button type="submit" className="btn btn-green">
          {t("Tekshirish")}
        </button>
        <button type="button" className="btn btn-surface" onClick={onCancel}>
          {t("Bekor qilish")}
        </button>
      </div>
    </form>
  );
}

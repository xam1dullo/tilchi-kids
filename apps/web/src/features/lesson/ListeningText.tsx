import { useState } from "react";
import { course } from "../../course";

type Props = {
  t: (text: string) => string;
  text: string;
  muted: boolean;
  failed: boolean;
  hint?: string;
};

// Even when the browser reports playback, a device may be silent. Reading
// the same question does not consume a hint or change the answer phase.
export function ListeningText({ t, text, muted, failed, hint }: Props) {
  const [requested, setRequested] = useState(false);
  if (!muted && !failed && !requested) {
    return (
      <button type="button" className="btn show-transcript" onClick={() => setRequested(true)}>
        {t("Matnni koʻrsat")}
      </button>
    );
  }
  return (
    <div className="prompt-transcript" role="status">
      {muted
        ? <span>{t("Ovoz oʻchiq. Savolni oʻqi.")}</span>
        : failed && <span>{t("Ovoz ishlamadi. Savolni oʻqi.")}</span>}
      <strong lang={course}>{text}</strong>
      {hint && <span>{t(hint)}</span>}
    </div>
  );
}

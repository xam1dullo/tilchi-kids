import { useState } from "react";
import type { Theme } from "../features/profile/profile";
import "./probe.css";

type ProbeProps = {
  id: number;
  course?: "en" | "ru";
  kind: "recall" | "theme";
  onClose: () => void;
  onFinish: (value: number | Theme) => void;
};

const pictures = [
  <g fill="#e02732">
    <path d="M120 156C144 202 61 183 81 224" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    <path d="M120 12 202 72 120 171 38 72Z" />
    <path d="M38 72H202M120 12V171" stroke="white" strokeOpacity=".42" strokeWidth="4" />
    <path d="M93 176 109 187 125 179 121 201 109 191 93 198Z" />
  </g>,
  <g fill="#1466db">
    <path d="M117 19V153H27ZM129 49 210 153H129Z" stroke="#1466db" strokeLinejoin="round" strokeWidth="6" />
    <path d="M12 168H228L198 204Q191 212 180 212H60Q49 212 42 204Z" />
  </g>,
  <path
    fill="#ffda12"
    stroke="#ffda12"
    strokeWidth="12"
    strokeLinejoin="round"
    d="M120 18 150 83 222 92 169 141 183 213 120 177 57 213 71 141 18 92 90 83Z"
  />,
];

const palette: Theme[] = ["berry", "ocean", "garden"];

export function Probe({ id, course = "en", kind, onClose, onFinish }: ProbeProps) {
  const [index, setIndex] = useState(0);
  const [total, setTotal] = useState(0);
  const [recording, setRecording] = useState(false);

  function record(point: 0 | 1) {
    if (index + 1 === pictures.length) {
      onFinish(total + point);
      return;
    }
    setTotal(total + point);
    setIndex(index + 1);
    setRecording(false);
  }

  return (
    <main className="probe-screen" lang="uz">
      <header className="probe-top">
        <span aria-live="polite">{kind === "recall" && `${index + 1} / ${pictures.length}`}</span>
        <button type="button" onClick={onClose}>
          Toʻxtatish
        </button>
      </header>
      {kind === "theme" ? (
        <section className="probe-content">
          <h1>Qaysi ranglar senga yoqadi?</h1>
          <p>Oʻzingga yoqqan rasmni tanla.</p>
          <div className="probe-options">
            {palette.map((_, position) => {
              const theme = palette[(id + position) % palette.length];
              return (
                <button
                  key={theme}
                  type="button"
                  data-theme={theme}
                  className="probe-example"
                  aria-label={`${position + 1}-rasm`}
                  onClick={() => {
                    if (theme) onFinish(theme);
                  }}
                >
                  <svg viewBox="0 0 180 140" aria-hidden="true">
                    <circle cx="118" cy="45" r="26" fill="var(--leaf-light)" />
                    <path d="M0 94Q52 34 124 95L180 116V140H0Z" fill="var(--paper-deep)" />
                    <path d="M0 136Q101 60 180 88V140H0Z" fill="var(--leaf)" />
                  </svg>
                  <span>Tanlash</span>
                </button>
              );
            })}
          </div>
        </section>
      ) : recording ? (
        <section className="probe-content">
          <h2>Kuzatuvchi uchun</h2>
          <p>Bola rangni yordamsiz toʻgʻri aytdimi?</p>
          <div className="probe-controls">
            <button type="button" onClick={() => record(1)}>
              Ha
            </button>
            <button type="button" onClick={() => record(0)}>
              Yoʻq
            </button>
          </div>
        </section>
      ) : (
        <section className="probe-content">
          <h1>Bu qanday rang?</h1>
          <p>Rangni {course === "ru" ? "rus" : "ingliz"} tilida ovoz chiqarib ayt.</p>
          <svg className="probe-picture" viewBox="0 0 240 240" aria-hidden="true">
            {pictures[index]}
          </svg>
          <button className="probe-record" type="button" onClick={() => setRecording(true)}>
            Kuzatuvchi uchun
          </button>
        </section>
      )}
    </main>
  );
}

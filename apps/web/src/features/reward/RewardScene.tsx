import { useLayoutEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import type { LessonDetail, VocabEntry } from "../../api";
import { WordVisual } from "../../components/WordVisual";
import { course } from "../../course";
import { IconSpeaker, IconStar } from "../../icons";
import { playChest, speakEnglish, stopSpeech } from "../../sound";
import { Hero } from "../profile/Hero";
import type { HeroId } from "../profile/profile";
import { TreasureChest } from "./TreasureChest";
import "./celebration.css";
import "./result.css";

type Props = {
  t: (text: string) => string;
  muted: boolean;
  card?: { id: string; isNew: boolean };
  word?: VocabEntry;
  lesson?: LessonDetail;
  hero?: HeroId;
  nickname?: string;
  children: ReactNode;
  next: ReactNode;
  actions: ReactNode;
};

// Fan out from the lock. Each piece has a different velocity, spin and
// lifetime. The browser interpolates the trajectory without a render loop.
function scatter(layer: HTMLDivElement) {
  const width = layer.clientWidth;
  return Array.from(layer.children, (piece, i) => {
    const direction = i % 2 ? 1 : -1;
    const speed = .39 + (i * 13 % 19) / 37;
    const lift = 1.1 + (i * 7 % 13) / 14;
    const frames = Array.from({ length: 17 }, (_, j) => {
      const time = j / 16;
      const x = width * direction * speed * time;
      const y = width * time * (1.65 * time - lift);
      return {
        transform: `translate(${x}px,${y}px) rotate(${direction * (320 + i * 20) * time}deg) rotateX(${time * 540}deg)`,
        opacity: Math.min(1, (1 - time) * 4),
      };
    });
    return piece.animate(frames, {
      delay: 340 + i % 5 * 23, duration: 860 + i % 7 * 56, fill: "both",
    });
  });
}

type Sticker = Pick<VocabEntry, "en" | "uz" | "visual" | "imageUrl" | "audioEnUrl">;

function lessonSticker(lesson?: LessonDetail, id?: string): Sticker | undefined {
  for (const item of lesson?.items ?? []) {
    if (item.type === "learn_card" && item.wordId === id) {
      return { en: item.wordEn, uz: item.wordUz, visual: item.visual };
    }
    if ("pairs" in item) {
      const match = item.pairs.find(pair => pair.id === id);
      if (match) return match;
    }
  }
}

function CloudBank() {
  return (
    <div className="reward-clouds" aria-hidden="true">
      {["left", "right"].map(side => (
        <svg key={side} viewBox="0 0 240 94" fill="var(--white)">
          <path d="M0 94V25Q30-1 63 21C89-19 152 6 150 49Q185 27 203 65Q232 59 240 94Z" />
        </svg>
      ))}
    </div>
  );
}

function TreasureStage({ word, hero }: { word?: Sticker; hero?: HeroId }) {
  const pieces = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const layer = pieces.current;
    if (!layer || !Element.prototype.animate) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;
    const particles = scatter(layer);
    const cancel = () => particles.forEach(particle => particle.cancel());
    motion.addEventListener?.("change", cancel);
    return () => {
      motion.removeEventListener?.("change", cancel);
      cancel();
    };
  }, []);
  return (
    <div className="treasure-stage" aria-hidden="true">
      <div className="treasure-rays" />
      <div className="treasure-case">
        <div className="treasure-shut"><TreasureChest open={false} /></div>
        <div className="treasure-open"><TreasureChest open /></div>
      </div>
      <div className="treasure-pieces" ref={pieces}>
        {Array.from({ length: 24 }, (_, i) => <i key={i} />)}
      </div>
      <div className="treasure-sticker">
        {word ? <WordVisual visual={word.visual} imageUrl={word.imageUrl} /> : <IconStar size={60} filled />}
      </div>
      {hero && <div className="treasure-hero"><Hero id={hero} size={80} /></div>}
      <div className="treasure-sparks"><i /><i /><i /><i /></div>
    </div>
  );
}

export function RewardScene({ card, word: entry, lesson, hero, nickname, t, muted, next, actions, children }: Props) {
  const word = entry ?? lessonSticker(lesson, card?.id);
  const greeting = t("Tabriklayman!");
  const openingTap = useRef<{ x: number; y: number; time: number } | null>(null);
  const [opened, setOpened] = useState(false);
  const [silent, setSilent] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const cancel = useRef<(() => void) | null>(null);

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
    if (opened) title.current?.focus({ preventScroll: true });
    else if (cancel.current) {
      cancel.current = null;
      trigger.current?.focus();
    }
  }, [opened]);
  useLayoutEffect(() => () => {
    cancel.current?.();
    stopSpeech();
  }, []);

  // A second tap can land on a new control underneath the vanished chest.
  // Keep other controls and keyboard activation available during the reveal.
  function ignoreRepeatTap(event: MouseEvent) {
    const tap = openingTap.current;
    if (tap && event.detail > 0 && event.timeStamp - tap.time <= 300 &&
        Math.hypot(event.clientX - tap.x, event.clientY - tap.y) <= 12) {
      event.preventDefault();
      event.stopPropagation();
    }
  }

  function reveal(event: MouseEvent) {
    if (opened || cancel.current) return;
    openingTap.current = event.detail > 0
      ? { x: event.clientX, y: event.clientY, time: event.timeStamp } : null;
    stopSpeech();
    setSilent(false);
    const stopChime = playChest(muted);
    // Let the final bell decay before reading the sticker. Leaving this
    // screen or tapping the speaker cancels the scheduled pronunciation.
    const reading = word && !muted ? window.setTimeout(() => {
      speakEnglish(word.en, false, () => setSilent(true), word.audioEnUrl);
    }, 1160) : undefined;
    cancel.current = () => {
      window.clearTimeout(reading);
      stopChime();
    };
    setOpened(true);
  }

  function results() {
    cancel.current?.();
    stopSpeech();
    setOpened(false);
  }

  if (!opened || !card) return (
    <main className="round-reward">
      <CloudBank />
      <div className="reward-room">
        {children}
        {card ? (
          <button type="button" ref={trigger} className="btn btn-green chest-trigger" onClick={reveal}>
            <span aria-hidden="true"><TreasureChest open={false} /></span>
            {t("Sandiqni ochish")}
          </button>
        ) : next}
        {actions}
      </div>
    </main>
  );

  return (
    <main className="chest-box" onClickCapture={ignoreRepeatTap} onKeyDown={event => { if (event.key === "Escape") results(); }}>
      <CloudBank />
      <section className="celebration" aria-labelledby="reward-title">
        <header>
          <h1 id="reward-title" tabIndex={-1} ref={title}>
            {nickname ? <>{greeting.replace(/!$/, "")}, <bdi>{nickname}</bdi>!</> : greeting}
          </h1>
          <p role="status">{t(card.isNew ? "Albomga yangi stiker!" : "Bu stiker albomingda bor.")}</p>
        </header>
        <TreasureStage word={word} hero={hero} />
        {word && <div className="reward-word">
          {muted ? <strong lang={course}>{word.en}</strong> :
            <button type="button" onClick={() => {
              cancel.current?.();
              setSilent(false);
              speakEnglish(word.en, false, () => setSilent(true), word.audioEnUrl);
            }}>
              <span lang={course}>{word.en}</span><IconSpeaker size={22} />
            </button>}
          <p>{t(word.uz)}</p>
          {silent && <small role="status">{t("Ovoz ishlamadi. Soʻzni oʻqib koʻr.")}</small>}
        </div>}
        <div className="celebration-actions">
          {next}
          {actions}
          <button className="results-return" type="button" onClick={results}>{t("Natijani koʻrish")}</button>
        </div>
      </section>
    </main>
  );
}

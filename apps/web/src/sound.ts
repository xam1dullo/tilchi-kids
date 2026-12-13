import { speechLocale } from "./course";

let audioCtx: AudioContext | null = null;
let cancelPlayback: (() => void) | null = null;

// Some mobile speech engines accept speak() but never dispatch an event.
// Only time out startup and buffering. A slow sentence may take much longer to play.
const playbackStartTimeoutMs = 2000;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  try {
    if (!audioCtx || audioCtx.state === "closed") audioCtx = new Ctx();
  } catch {
    // A denied audio device must not prevent the next exercise.
    return null;
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playTone(kind: "tap" | "ok" | "bad" | "win", muted: boolean) {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const notes =
    kind === "tap"
      ? [392]
      : kind === "ok"
        ? [523.25, 659.25]
        : kind === "win"
          ? [523.25, 659.25, 783.99, 1046.5]
          : [260, 210];

  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = kind === "bad" ? "triangle" : "sine";
    osc.frequency.setValueAtTime(freq, now + i * 0.09);
    gain.gain.setValueAtTime(kind === "tap" ? 0.045 : 0.12, now + i * 0.09);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + 0.16);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.09);
    osc.stop(now + i * 0.09 + 0.18);
  });
}

const comboScales: readonly (readonly number[])[] = [
  [523.25, 659.25],           // combo 1: C5 -> E5
  [587.33, 739.99],           // combo 2: D5 -> F#5
  [659.25, 830.61],           // combo 3: E5 -> G#5
  [698.46, 880.0],            // combo 4: F5 -> A5
  [783.99, 987.77, 1174.66],  // combo 5+: G5 -> B5 -> D6
];

export function playComboTone(combo: number, muted: boolean) {
  if (muted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const idx = Math.max(0, Math.min(comboScales.length - 1, Math.max(1, combo) - 1));
  const notes = comboScales[idx] ?? comboScales[0];
  if (!notes) return;
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now + i * 0.08);
    gain.gain.setValueAtTime(0.11, now + i * 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.17);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + i * 0.08);
    osc.stop(now + i * 0.08 + 0.19);
  });
}

// Offsets are in seconds on the audio clock. The two short partials make
// the latch click, then a C major arpeggio lands on the sticker reveal.
const chestNotes = [
  // offset, Hz, peak gain, duration
  [0.1, 780, 0.034, 0.052],
  [0.11, 1900, 0.017, 0.068],
  [0.34, 523.25, 0.057, 0.28],
  [0.46, 659.25, 0.052, 0.29],
  [0.59, 783.99, 0.048, 0.28],
  [0.8, 1046.5, 0.055, 0.34],
  [0.8, 2104, 0.011, 0.17],
] as const;

export function playChest(muted: boolean): () => void {
  const active = new Map<OscillatorNode, GainNode>();
  let deadline: ReturnType<typeof setTimeout> | undefined;
  function release(note: OscillatorNode) {
    const gain = active.get(note);
    if (!gain) return;
    active.delete(note);
    note.onended = null;
    note.disconnect();
    gain.disconnect();
    if (!active.size) clearTimeout(deadline);
  }
  function cancel() {
    clearTimeout(deadline);
    for (const note of active.keys()) {
      try {
        note.stop();
      } catch {
        // Construction may have failed before start() or the device closed.
      }
      release(note);
    }
  }

  if (muted) return cancel;
  try {
    const ctx = getCtx();
    if (!ctx) return cancel;
    const now = ctx.currentTime;
    // Suspended contexts can resume much later or never emit ended.
    deadline = setTimeout(cancel, 1150);
    for (const [offset, frequency, peak, duration] of chestNotes) {
      const note = ctx.createOscillator();
      const gain = ctx.createGain();
      active.set(note, gain);
      const start = now + offset;
      note.type = offset < 0.3 ? "triangle" : "sine";
      note.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      note.connect(gain);
      gain.connect(ctx.destination);
      note.onended = () => release(note);
      note.start(start);
      note.stop(start + duration);
    }
  } catch {
    cancel();
  }
  return cancel;
}

const preferredVoicePattern = /google|natural|enhanced|premium|samantha|karen|daniel|milena|yuri/i;
let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesListenerBound = false;

function readSpeechVoices(): readonly SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !window.speechSynthesis?.getVoices) return [];
  if (!voicesListenerBound && typeof window.speechSynthesis.addEventListener === "function") {
    voicesListenerBound = true;
    window.speechSynthesis.addEventListener("voiceschanged", () => {
      cachedVoices = window.speechSynthesis?.getVoices?.() ?? [];
    });
  }
  const live = window.speechSynthesis.getVoices() ?? [];
  if (live.length > 0) cachedVoices = live;
  return cachedVoices;
}

export function pickSpeechVoice(
  locale: string,
  voices: readonly SpeechSynthesisVoice[] = readSpeechVoices(),
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;
  const target = locale.replace("_", "-").toLowerCase();
  const langPrefix = target.split("-")[0];
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;
  for (const voice of voices) {
    const lang = (voice.lang || "").replace("_", "-").toLowerCase();
    if (lang !== target && !lang.startsWith(langPrefix + "-")) continue;
    let score = lang === target ? 10 : 5;
    if (preferredVoicePattern.test(voice.name || "")) score += 4;
    if (voice.localService) score += 2;
    if (voice.default) score += 1;
    if (score > bestScore) {
      bestScore = score;
      best = voice;
    }
  }
  return best;
}

export function stopSpeech() {
  cancelPlayback?.();
}

// The API keeps the historical "En" field names for both courses. A recording
// belongs to the active course, and its fallback must use the same language.
function playSpeech(
  text: string,
  slow: boolean,
  audioUrl?: string | null,
  onFailure?: () => void,
  onFinish?: () => void,
): boolean {
  stopSpeech();
  let audio: HTMLAudioElement | undefined;
  let utterance: SpeechSynthesisUtterance | undefined;
  let startTimeout: ReturnType<typeof setTimeout> | undefined;
  let finishTimeout: ReturnType<typeof setTimeout> | undefined;

  function started() {
    clearTimeout(startTimeout);
    startTimeout = undefined;
  }

  function finish(failed = false) {
    if (cancelPlayback !== cancel) return;
    cancelPlayback = null;
    clearTimeout(startTimeout);
    clearTimeout(finishTimeout);
    if (failed) onFailure?.();
    onFinish?.();
  }

  function cancel(failed = false) {
    finish(failed);
    audio?.pause();
    if (utterance) window.speechSynthesis.cancel?.();
  }

  function synthesize() {
    try {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = speechLocale;
        const voice = pickSpeechVoice(speechLocale);
        if (voice) utterance.voice = voice;
        utterance.rate = slow ? 0.58 : 0.88;
        if (window.speechSynthesis.paused) window.speechSynthesis.resume?.();
        utterance.onstart = started;
        startTimeout = setTimeout(() => cancel(true), playbackStartTimeoutMs);
        utterance.onend = () => finish();
        utterance.onerror = ({ error }) => finish(error !== "canceled" && error !== "interrupted");
        window.speechSynthesis.speak(utterance);
        return true;
      }
    } catch {
      // Some browsers expose the interfaces but disable speech in settings.
    }
    finish(true);
    return false;
  }

  cancelPlayback = cancel;
  if (onFinish) finishTimeout = setTimeout(() => cancel(true), 6000);

  if (audioUrl && typeof Audio !== "undefined") {
    try {
      audio = new Audio(audioUrl);
      audio.playbackRate = slow ? 0.72 : 1;
      const fallback = () => {
        // Both the error event and the play promise can report one failure.
        if (!audio || cancelPlayback !== cancel) return;
        const stalled = audio;
        audio = undefined;
        clearTimeout(startTimeout);
        stalled.onwaiting = stalled.onplaying = stalled.onended = stalled.onerror = null;
        stalled.pause?.();
        synthesize();
      };
      // A recording can start successfully and then stop for lack of data.
      // Repeated waiting events must not extend the same buffering deadline.
      audio.onwaiting = () => {
        if (audio && cancelPlayback === cancel && startTimeout === undefined) {
          startTimeout = setTimeout(fallback, playbackStartTimeoutMs);
        }
      };
      audio.onplaying = started;
      audio.onended = () => finish();
      audio.onerror = fallback;
      startTimeout = setTimeout(fallback, playbackStartTimeoutMs);
      audio.play().catch(fallback);
      return true;
    } catch {
      clearTimeout(startTimeout);
      audio = undefined;
    }
  }
  return synthesize();
}

export function speakEnglish(text: string, slow = false, onFailure?: () => void, audioUrl?: string | null): boolean {
  return playSpeech(text, slow, audioUrl, onFailure);
}

export function speakEnglishAsync(
  text: string,
  slow = false,
  audioUrl?: string | null,
  onFailure?: () => void,
): Promise<void> {
  return new Promise((resolve) => {
    playSpeech(text, slow, audioUrl, onFailure, resolve);
  });
}

type SpeechRecognitionCtor = new () => {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  onaudiostart: (() => void) | null;
  onaudioend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
};

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return Boolean(getSpeechRecognitionCtor());
}

export function normalizeSpokenWord(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFC")
    .replace(/ё/g, "е")
    .replace(/[’‘]/g, "'")
    .replace(/[^a-zа-я0-9\s']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Speech services often transcribe a spoken number as a digit.
const numberAliases = new Map(
  [
    "one один",
    "two два",
    "three три",
    "four четыре",
    "five пять",
    "six шесть",
    "seven семь",
    "eight восемь",
    "nine девять",
    "ten десять",
  ].flatMap((names, i) => names.split(" ").map((name) => [name, String(i + 1)] as const)),
);

export function matchesSpokenWord(transcript: string, target: string): boolean {
  const spoken = normalizeSpokenWord(transcript);
  const expected = normalizeSpokenWord(target);
  if (!spoken || !expected) return false;
  if (` ${spoken} `.includes(` ${expected} `)) return true;
  const digit = numberAliases.get(expected);
  if (digit) return transcript.split("\n").some((value) => value.trim().replace(/[.!?]+$/, "") === digit);
  if (!/^[a-z]+$/.test(expected)) return false;
  const tokens = spoken.split(" ");
  // Allow plural/singular close match for young learners (e.g. "apples" vs "apple")
  return tokens.some((tok) => tok === `${expected}s` || `${tok}s` === expected);
}

export function listenForEnglishWord(callbacks: {
  onResult: (transcript: string) => void;
  onError: (code: string) => void;
  onEnd: () => void;
  onAudioStart?: () => void;
  onAudioEnd?: () => void;
}): { stop: () => void; abort: () => void } | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) return null;
  stopSpeech();
  let recognition: InstanceType<SpeechRecognitionCtor>;
  try {
    recognition = new Ctor();
  } catch {
    callbacks.onError("start_failed");
    callbacks.onEnd();
    return null;
  }
  recognition.lang = speechLocale;
  recognition.interimResults = false;
  recognition.maxAlternatives = 3;
  recognition.continuous = false;

  recognition.onresult = (event) => {
    const first = event.results[0];
    const parts: string[] = [];
    if (first) {
      for (let i = 0; i < first.length; i++) {
        const transcript = first[i]?.transcript;
        if (transcript) parts.push(transcript);
      }
    }
    callbacks.onResult(parts.join("\n"));
  };
  recognition.onerror = (event) => callbacks.onError(event.error);
  recognition.onend = () => callbacks.onEnd();
  recognition.onaudiostart = callbacks.onAudioStart ?? null;
  recognition.onaudioend = callbacks.onAudioEnd ?? null;

  try {
    recognition.start();
  } catch {
    callbacks.onError("start_failed");
    callbacks.onEnd();
    return null;
  }

  return {
    stop: () => recognition.stop(),
    abort: () => {
      recognition.onresult = recognition.onerror = recognition.onend = null;
      recognition.onaudiostart = recognition.onaudioend = null;
      try {
        recognition.abort();
      } catch {
        // Ignore abort errors
      }
    },
  };
}

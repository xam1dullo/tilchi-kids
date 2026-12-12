let audioCtx: AudioContext | null = null;
let currentAudio: HTMLAudioElement | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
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

export function stopSpeech() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

export function speakEnglish(
  text: string,
  slow = false,
  onFailure?: () => void,
  audioUrl?: string | null,
): boolean {
  stopSpeech();
  if (audioUrl && typeof Audio !== "undefined") {
    try {
      const audio = new Audio(audioUrl);
      audio.playbackRate = slow ? 0.72 : 1;
      currentAudio = audio;
      audio.onerror = () => {
        currentAudio = null;
        speakEnglish(text, slow, onFailure, null);
      };
      audio.play().catch(() => {
        currentAudio = null;
        speakEnglish(text, slow, onFailure, null);
      });
      return true;
    } catch {
      // Fall through to Web Speech API
    }
  }
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return false;
  }
  const u = new SpeechSynthesisUtterance(text);
  u.onerror = (event) => {
    if (event.error !== "canceled" && event.error !== "interrupted") onFailure?.();
  };
  u.lang = "en-US";
  u.rate = slow ? 0.58 : 0.88;
  window.speechSynthesis.speak(u);
  return true;
}

export function speakEnglishAsync(
  text: string,
  slow = false,
  audioUrl?: string | null,
): Promise<void> {
  return new Promise((resolve) => {
    stopSpeech();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const timer = setTimeout(finish, 4500);
    const done = () => {
      clearTimeout(timer);
      finish();
    };

    if (audioUrl && typeof Audio !== "undefined") {
      try {
        const audio = new Audio(audioUrl);
        audio.playbackRate = slow ? 0.72 : 1;
        currentAudio = audio;
        audio.onended = done;
        audio.onerror = () => {
          currentAudio = null;
          done();
        };
        audio.play().catch(done);
        return;
      } catch {
        // Fall through
      }
    }

    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      done();
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = slow ? 0.58 : 0.88;
    u.onend = done;
    u.onerror = done;
    window.speechSynthesis.speak(u);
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
    .replace(/[^a-z0-9\s']/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function matchesSpokenWord(transcript: string, target: string): boolean {
  const spoken = normalizeSpokenWord(transcript);
  const expected = normalizeSpokenWord(target);
  if (!spoken || !expected) return false;
  if (spoken === expected) return true;
  const tokens = spoken.split(" ");
  if (tokens.includes(expected)) return true;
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
  recognition.lang = "en-US";
  recognition.interimResults = false;
  recognition.maxAlternatives = 3;
  recognition.continuous = false;

  recognition.onresult = (event) => {
    const first = event.results[0];
    const parts: string[] = [];
    if (first) {
      for (let i = 0; i < first.length; i++) {
        if (first[i]?.transcript) parts.push(first[i].transcript);
      }
    }
    callbacks.onResult(parts.join(" "));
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
      try {
        recognition.abort();
      } catch {
        // Ignore abort errors
      }
    },
  };
}

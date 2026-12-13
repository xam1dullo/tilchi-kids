import { afterEach, describe, expect, it, vi } from "vitest";
import { matchesSpokenWord, normalizeSpokenWord, speakEnglish } from "./sound";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  vi.resetModules();
});

describe("sound helpers", () => {
  it("reports unavailable synthesis in Node", () => {
    const fail = vi.fn();
    expect(speakEnglish("Apple", false, fail)).toBe(false);
    expect(fail).toHaveBeenCalledOnce();
  });

  it("matches English transcripts flexibly for kids", () => {
    expect(normalizeSpokenWord("  Apple! ")).toBe("apple");
    expect(matchesSpokenWord("Red", "red")).toBe(true);
    expect(matchesSpokenWord("I said apple", "Apple")).toBe(true);
    expect(matchesSpokenWord("apples", "apple")).toBe(true);
    expect(matchesSpokenWord("banana", "apple")).toBe(false);
  });

  it("recognizes whole numeric alternatives in both courses", () => {
    expect(matchesSpokenWord("1", "One")).toBe(true);
    expect(matchesSpokenWord("2.", "Два")).toBe(true);
    expect(matchesSpokenWord("then\n10", "Ten")).toBe(true);
    expect(matchesSpokenWord("10", "Десять")).toBe(true);
    for (const partial of ["10", "21", "1.5", "-1", "1 2", "1st"]) {
      expect(matchesSpokenWord(partial, "Один")).toBe(false);
    }
  });

  it("keeps Cyrillic, accepts е for ё and respects word boundaries", () => {
    expect(normalizeSpokenWord(" ЁЖ! ")).toBe("еж");
    expect(matchesSpokenWord("Это жёлтый лимон.", "Желтый")).toBe(true);
    expect(matchesSpokenWord("Это жёлтый лимон.", "жёлтый лимон")).toBe(true);
    expect(matchesSpokenWord("котёнок", "кот")).toBe(false);
    expect(matchesSpokenWord("синий", "жёлтый")).toBe(false);
    expect(matchesSpokenWord("", "мама")).toBe(false);
  });

  it.each([
    ["ru", "ru-RU", "Красный"],
    ["en", "en-US", "Red"],
  ])("uses the %s course for synthesis and recognition", async (course, locale, word) => {
    const speak = vi.fn();
    const start = vi.fn();
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        text: string;
        constructor(text: string) {
          this.text = text;
        }
      },
    );
    vi.stubGlobal("window", {
      location: { search: `?course=${course}` },
      speechSynthesis: { speak, cancel: vi.fn() },
      SpeechRecognition: class {
        start = start;
        abort = vi.fn();
      },
    });
    const sound = await import("./sound");
    sound.speakEnglish(word);
    expect(speak).toHaveBeenCalledWith(expect.objectContaining({ lang: locale, text: word }));
    const session = sound.listenForEnglishWord({ onError: vi.fn(), onEnd: vi.fn(), onResult: vi.fn() });
    expect(start.mock.contexts[0]).toHaveProperty("lang", locale);
    session?.abort();
    expect(start.mock.contexts[0]).toHaveProperty("onresult", null);
  });

  it("falls back once if the media event and play promise both fail", async () => {
    const speak = vi.fn((u) => u.onend());
    vi.stubGlobal("SpeechSynthesisUtterance", class {});
    vi.stubGlobal("window", { location: { search: "" }, speechSynthesis: { speak } });
    vi.stubGlobal(
      "Audio",
      class {
        onerror?: () => void;
        async play() {
          this.onerror?.();
          throw new Error("unavailable");
        }
      },
    );
    const { speakEnglishAsync } = await import("./sound");
    await speakEnglishAsync("Red", false, "/red.mp3");
    expect(speak).toHaveBeenCalledOnce();
  });

  it("does not resume stale playback after the child changes the word", async () => {
    const speak = vi.fn();
    const fail = vi.fn();
    vi.stubGlobal("SpeechSynthesisUtterance", class {});
    vi.stubGlobal("window", { location: { search: "" }, speechSynthesis: { speak } });
    vi.stubGlobal(
      "Audio",
      class {
        pause = vi.fn();
        play = () => Promise.reject(new Error("interrupted"));
      },
    );
    const sound = await import("./sound");
    const completed = sound.speakEnglishAsync("Red", false, "/red.mp3", fail);
    sound.stopSpeech();
    await completed;
    expect(speak).not.toHaveBeenCalled();
    expect(fail).not.toHaveBeenCalled();
  });

  it("ends a stalled playlist when speech events never arrive", async () => {
    vi.useFakeTimers();
    const cancel = vi.fn();
    const fail = vi.fn();
    vi.stubGlobal("SpeechSynthesisUtterance", class {});
    vi.stubGlobal("window", { location: { search: "" }, speechSynthesis: { speak: vi.fn(), cancel } });
    const sound = await import("./sound");
    const completed = sound.speakEnglishAsync("Red", false, null, fail);
    await vi.advanceTimersByTimeAsync(6000);
    await completed;
    expect(fail).toHaveBeenCalledOnce();
    expect(cancel).toHaveBeenCalledOnce();
  });
});

it("does not interrupt a game if access to audio devices is blocked", async () => {
  vi.stubGlobal("window", {
    location: { search: "" },
    AudioContext: class {
      constructor() {
        throw new Error("audio disabled");
      }
    },
  });
  const { playTone } = await import("./sound");
  expect(() => playTone("ok", false)).not.toThrow();
});

describe("speech startup", () => {
  function installVoice() {
    vi.useFakeTimers();
    const speak = vi.fn<(voice: SpeechSynthesisUtterance) => void>();
    const cancel = vi.fn();
    vi.stubGlobal("SpeechSynthesisUtterance", class {});
    vi.stubGlobal("window", { location: { search: "" }, speechSynthesis: { speak, cancel } });
    return { speak, cancel };
  }

  it("shows fallback once if ordinary speech silently stalls", async () => {
    const { speak, cancel } = installVoice();
    const fallback = vi.fn();
    const sound = await import("./sound");
    expect(sound.speakEnglish("Find blue.", false, fallback)).toBe(true);
    await vi.advanceTimersByTimeAsync(2000);
    expect(fallback).toHaveBeenCalledOnce();
    expect(cancel).toHaveBeenCalledOnce();
    speak.mock.calls[0]?.[0].onend?.({} as SpeechSynthesisEvent);
    expect(fallback).toHaveBeenCalledOnce();
  });

  it("does not interrupt a long sentence that already started", async () => {
    const { speak, cancel } = installVoice();
    const sound = await import("./sound");
    const fallback = vi.fn();
    sound.speakEnglish("This sentence takes a long time to say.", true, fallback);
    const utterance = speak.mock.calls[0]?.[0];
    utterance?.onstart?.({} as SpeechSynthesisEvent);
    await vi.advanceTimersByTimeAsync(9000);
    utterance?.onend?.({} as SpeechSynthesisEvent);
    expect(fallback).not.toHaveBeenCalled();
    expect(cancel).not.toHaveBeenCalled();
  });

  it("cancels the first watchdog when moving to a new question", async () => {
    const { cancel } = installVoice();
    const sound = await import("./sound");
    const previous = vi.fn();
    const current = vi.fn();
    sound.speakEnglish("Red", false, previous);
    await vi.advanceTimersByTimeAsync(1000);
    sound.speakEnglish("Blue", false, current);
    await vi.advanceTimersByTimeAsync(1000);
    expect(previous).not.toHaveBeenCalled();
    expect(current).not.toHaveBeenCalled();
    expect(cancel).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(1000);
    expect(current).toHaveBeenCalledOnce();
  });

  it("recovers from a mid-word network stall, but allows short buffering", async () => {
    const { speak } = installVoice();
    vi.stubGlobal("window", { location: { search: "?course=ru" }, speechSynthesis: { speak } });
    const pause = vi.fn();
    const audio = {
      pause,
      play: () => Promise.resolve(),
      onplaying: undefined as (() => void) | undefined,
      onwaiting: undefined as (() => void) | undefined,
    };
    vi.stubGlobal(
      "Audio",
      class {
        constructor() {
          return audio;
        }
      },
    );
    const sound = await import("./sound");
    const fail = vi.fn();
    sound.speakEnglish("Лимон", true, fail, "/lemon.mp3");
    audio.onplaying?.();
    audio.onwaiting?.();
    await vi.advanceTimersByTimeAsync(1000);
    audio.onplaying?.();
    await vi.advanceTimersByTimeAsync(3000);
    expect(speak).not.toHaveBeenCalled();
    audio.onwaiting?.();
    await vi.advanceTimersByTimeAsync(2000);
    expect(pause).toHaveBeenCalledOnce();
    expect(speak).toHaveBeenCalledOnce();
    expect(speak).toHaveBeenCalledWith(expect.objectContaining({ lang: "ru-RU", rate: 0.58 }));
    expect(fail).not.toHaveBeenCalled();
    sound.stopSpeech();
    expect(vi.getTimerCount()).toBe(0);
  });

  it("switches from a stalled recording to speech, then to text", async () => {
    const { speak } = installVoice();
    const pause = vi.fn();
    vi.stubGlobal(
      "Audio",
      class {
        pause = pause;
        play = () => new Promise<void>(() => {});
      },
    );
    const sound = await import("./sound");
    const fallback = vi.fn();
    sound.speakEnglish("Red", false, fallback, "/red.mp3");
    await vi.advanceTimersByTimeAsync(2000);
    expect(pause).toHaveBeenCalledOnce();
    expect(speak).toHaveBeenCalledOnce();
    expect(fallback).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2000);
    expect(fallback).toHaveBeenCalledOnce();
  });
});

describe("chest sounds", () => {
  function installAudio() {
    vi.useFakeTimers();
    const createOscillator = vi.fn(() => ({
      frequency: { setValueAtTime: vi.fn() },
      start: vi.fn(),
      stop: vi.fn(),
      connect: vi.fn(),
      disconnect: vi.fn(),
      onended: null as (() => void) | null,
    }));
    const createGain = vi.fn(() => ({
      gain: {
        setValueAtTime: vi.fn(),
        linearRampToValueAtTime: vi.fn(),
        exponentialRampToValueAtTime: vi.fn(),
      },
      connect: vi.fn(),
      disconnect: vi.fn(),
    }));
    vi.stubGlobal("window", {
      location: { search: "" },
      AudioContext: class {
        currentTime = 10;
        createOscillator = createOscillator;
        createGain = createGain;
      },
    });
    return { createOscillator, createGain };
  }

  it("matches the latch, opening and sticker and releases finished notes", async () => {
    const { createOscillator, createGain } = installAudio();
    const { playChest } = await import("./sound");
    const cancel = playChest(false);
    const notes = createOscillator.mock.results.map((result) => result.value);
    expect(notes.map((note) => note.start.mock.calls[0][0])).toEqual(expect.arrayContaining([10.1, 10.34, 10.8]));
    for (const note of notes) {
      expect(note.stop.mock.calls[0][0]).toBeLessThanOrEqual(11.15);
      note.onended?.();
      expect(note.disconnect).toHaveBeenCalledOnce();
    }
    cancel();
    expect(vi.getTimerCount()).toBe(0);
    for (const { value } of createGain.mock.results) expect(value.disconnect).toHaveBeenCalledOnce();
  });

  it("skips muted playback and cancels pending notes exactly once", async () => {
    const { createOscillator } = installAudio();
    const { playChest } = await import("./sound");
    playChest(true)();
    expect(createOscillator).not.toHaveBeenCalled();
    const cancel = playChest(false);
    cancel();
    cancel();
    for (const { value } of createOscillator.mock.results) {
      expect(value.stop).toHaveBeenLastCalledWith();
      expect(value.disconnect).toHaveBeenCalledOnce();
    }
    expect(vi.getTimerCount()).toBe(0);
  });

  it("does not let suspended audio play after the reveal", async () => {
    const { createOscillator } = installAudio();
    const { playChest } = await import("./sound");
    playChest(false);
    vi.advanceTimersByTime(1150);
    for (const { value } of createOscillator.mock.results) {
      expect(value.disconnect).toHaveBeenCalledOnce();
    }
  });

  it("still lets the child leave when audio devices are blocked", async () => {
    vi.stubGlobal("window", {
      location: { search: "" },
      AudioContext: class {
        constructor() {
          throw new Error("denied");
        }
      },
    });
    const { playChest } = await import("./sound");
    expect(() => playChest(false)()).not.toThrow();
  });
});

describe("voice selection", () => {
  it("picks the highest-quality matching voice for the active course locale", async () => {
    const { pickSpeechVoice } = await import("./sound");
    const voices = [
      { name: "Default RU", lang: "ru-RU", localService: true, default: true },
      { name: "Generic EN", lang: "en-GB", localService: false, default: false },
      { name: "Samantha", lang: "en-US", localService: true, default: false },
      { name: "Milena", lang: "ru-RU", localService: true, default: false },
    ] as unknown as SpeechSynthesisVoice[];
    expect(pickSpeechVoice("en-US", voices)?.name).toBe("Samantha");
    expect(pickSpeechVoice("ru-RU", voices)?.name).toBe("Milena");
    expect(pickSpeechVoice("uz-UZ", voices)).toBeNull();
  });

  it("resumes a paused speechSynthesis engine before speaking", async () => {
    const speak = vi.fn();
    const resume = vi.fn();
    vi.stubGlobal(
      "SpeechSynthesisUtterance",
      class {
        text: string;
        constructor(text: string) {
          this.text = text;
        }
      },
    );
    vi.stubGlobal("window", {
      location: { search: "" },
      speechSynthesis: { paused: true, resume, speak, cancel: vi.fn(), getVoices: () => [] },
    });
    const { speakEnglish } = await import("./sound");
    speakEnglish("Apple");
    expect(resume).toHaveBeenCalledOnce();
    expect(speak).toHaveBeenCalledOnce();
  });

  it("plays rising frequencies as combo increases and stays silent when muted", async () => {
    const freqs: number[] = [];
    class FakeAudioContext {
      state = "running";
      currentTime = 0;
      destination = {};
      createOscillator() {
        return {
          type: "sine",
          frequency: { setValueAtTime: (f: number) => freqs.push(f) },
          connect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
        };
      }
      createGain() {
        return {
          gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
          connect: vi.fn(),
        };
      }
    }
    vi.stubGlobal("window", { location: { search: "" }, AudioContext: FakeAudioContext });
    const { playComboTone } = await import("./sound");
    playComboTone(3, true);
    expect(freqs).toHaveLength(0);
    playComboTone(1, false);
    const firstBase = freqs[0] ?? 0;
    freqs.length = 0;
    playComboTone(5, false);
    expect(freqs.length).toBe(3);
    expect(freqs[0]).toBeGreaterThan(firstBase);
  });
});

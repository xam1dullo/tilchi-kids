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
    vi.stubGlobal("SpeechSynthesisUtterance", class {
      constructor(public text: string) {}
    });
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
    vi.stubGlobal("Audio", class {
      onerror?: () => void;
      async play() {
        this.onerror?.();
        throw new Error("unavailable");
      }
    });
    const { speakEnglishAsync } = await import("./sound");
    await speakEnglishAsync("Red", false, "/red.mp3");
    expect(speak).toHaveBeenCalledOnce();
  });

  it("does not resume stale playback after the child changes the word", async () => {
    const speak = vi.fn();
    const fail = vi.fn();
    vi.stubGlobal("SpeechSynthesisUtterance", class {});
    vi.stubGlobal("window", { location: { search: "" }, speechSynthesis: { speak } });
    vi.stubGlobal("Audio", class {
      pause = vi.fn();
      play = () => Promise.reject(new Error("interrupted"));
    });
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

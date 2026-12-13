import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { GameItem } from "../../api";
import { FruitHarvestGame } from "./games/FruitHarvestGame";
import { RetryHint } from "./RetryHint";
import { LearnWord } from "./LearnWord";
import { ListeningText } from "./ListeningText";
import { LessonRoom } from "./LessonRoom";
import { shuffled } from "./games/shuffled";
import { SayGame } from "./games/SayGame";

const active = vi.hoisted(() => ({ course: "en" as "en" | "ru" }));
vi.mock("../../course", () => active);
const t = (value: string) => value;
const item: GameItem = {
  type: "listen_pick", id: "c1-1", wordId: "w-red",
  promptUz: "Rangni top", speakText: "Find the red fruit.",
  options: [{ id: "blue", label: "Koʻk rezavor", speakText: "Blueberries", visual: "🫐" }],
};

describe("orchard lesson", () => {
  it("fills the basket once per checkpoint and ignores unrelated questions", () => {
    const output = (opened: string[]) => renderToStaticMarkup(<FruitHarvestGame t={t} opened={opened} />);
    expect(output([])).toContain("Rangni top, meva ol!");
    const first = output(["c1-1", "c1-1", "c1-transfer"]);
    expect(first).toContain("Yana 2 ta rang top!");
    expect(first).toContain('aria-label="Qizil olma savatda"');
    expect(output(["c1-1", "c1-2", "c1-3"])).toContain("Savat toʻldi!");
  });

  it.each([
    ["en", "Blue", "Red"],
    ["ru", "Синий", "Красный"],
  ] as const)("explains both colors in %s without transliterating them", (course, picked, target) => {
    active.course = course;
    const feedback = renderToStaticMarkup(<RetryHint item={item} selected="blue" t={t} />);
    expect(feedback).toContain(`lang="${course}">${picked}</span>`);
    expect(feedback).toContain(`lang="${course}">${target}</span>`);
    expect(feedback).toContain("Yana urinib koʻr!");
  });

  it("keeps the example optional and preserves the exercise-specific picture", () => {
    active.course = "ru";
    const intro = renderToStaticMarkup(<LearnWord t={t} item={{
      type: "learn_card", id: "c1-intro", wordId: "w-red", promptUz: "Eshit va qaytar",
      visual: "🍎", wordEn: "Красный", wordUz: "Qizil", phoneticUz: "krasniy",
      exampleEn: "Это красное яблоко.", exampleUz: "Bu qizil olma.",
    }} />);
    expect(intro).toContain("/art/fruit/apple.webp");
    expect(intro).toContain('lang="ru">Красный');
    expect(intro).toMatch(/<details[^>]*>.*Это красное яблоко.*<\/details>/);
    expect(intro).not.toContain("<details open");
  });
});

describe("reading a listening prompt", () => {
  it("offers the question text without a hint when speech is available", () => {
    const output = renderToStaticMarkup(<ListeningText t={t} text="Find blue." muted={false} failed={false} />);
    expect(output).toContain("Matnni koʻrsat");
    expect(output).not.toContain("Find blue.");
  });

  it.each([
    ["ru", "Найди синий цвет.", true, true, "Ovoz oʻchiq."],
    ["en", "Find blue.", false, true, "Ovoz ishlamadi."],
  ] as const)("shows one %s transcript with an appropriate status", (course, prompt, muted, failed, status) => {
    active.course = course;
    const output = renderToStaticMarkup(<ListeningText t={t} text={prompt} muted={muted} failed={failed} />);
    expect(output).toContain(status);
    expect(output).not.toContain("Matnni koʻrsat");
    expect(output).toContain(`lang="${course}">${prompt}</strong>`);
    expect(output.split(prompt)).toHaveLength(2);
  });

  it("uses the current course in SayGame after switching languages without a reload", () => {
    const speak = (muted = false) => renderToStaticMarkup(<SayGame t={t} words={[{
      id: "w-red", topicId: "topic-colors", en: "Red", uz: "Qizil", phoneticUz: "red",
      visual: "🍎", exampleEn: "Red apple", exampleUz: "Qizil olma", learned: false, needsReview: false,
    }]} muted={muted} onExit={vi.fn()} onToggleMute={vi.fn()} />);
    active.course = "ru";
    expect(speak()).toContain("Rangini ruscha ayt.");
    active.course = "en";
    expect(speak()).toContain("Rangini inglizcha ayt.");
    const silent = speak(true);
    expect(silent).toContain("Matnni koʻrsat");
    expect(silent).not.toContain("Soʻzni eshitish");
    expect(silent).not.toContain("Ayt va ovozingni eshit");
  });
});

it("allows every three-card permutation without rearranging the source", () => {
  const cards = Object.freeze([1, 2, 3]);
  const orders = new Set<string>();
  const random = vi.spyOn(Math, "random");
  try {
    for (const first of [0, 0.5, 0.9]) {
      for (const second of [0, 0.9]) {
        random.mockReturnValueOnce(first).mockReturnValueOnce(second);
        orders.add(shuffled(cards).join(""));
      }
    }
  } finally {
    random.mockRestore();
  }
  expect(orders.size).toBe(6);
});

describe("lesson assistance", () => {
  const spelling: GameItem = {
    type: "word_build", id: "spell", wordId: "w-red", promptUz: "Harflardan soʻz yigʻing",
    letters: ["D", "R", "E"], hintUz: "Qizil", visual: "🔴",
  };
  const noop = () => {};
  function render(currentItem: GameItem, inReview = false, correct = false) {
    return renderToStaticMarkup(<LessonRoom
      t={t} lesson={{ id: "test", topicId: "colors", titleUz: "Ranglar", gameType: currentItem.type, items: [currentItem] }}
      vocab={[{
        id: "w-red", topicId: "colors", en: "Red", uz: "Qizil", phoneticUz: "red",
        visual: "🔴", exampleEn: "Red apple", exampleUz: "Qizil olma", learned: false, needsReview: false,
      }]}
      currentItem={currentItem} step={0} totalSteps={1} inReview={inReview} combo={0} roundDrops={0}
      needsRetry={false} checking={false} openedCheckpoints={[]} busy={false} muted
      errorMsg={null} audioFallback={null} hintText={null} modelAnswer={null}
      checkResult={correct ? { correct, feedbackUz: "Topding! Barakalla!" } : null}
      selectedChoice={null} builtLetters={[]} sentenceIndices={[]} selectedEn={null} matchedIds={[]}
      questionRef={{ current: null }} onExit={noop} onToggleMute={noop} onPlayPrompt={noop}
      onSelectChoice={noop} onAddLetter={noop} onRemoveLetterAt={noop} onAddSentenceWord={noop}
      onRemoveSentenceWordAt={noop} onClearSentenceWords={noop} onPairPick={noop}
      onMemorySolved={noop} onHint={noop} onDontKnow={noop} onCheck={noop} onNext={noop}
    />);
  }

  it("separates an unseen spelling model from recall", () => {
    const preview = render(spelling);
    expect(preview).toContain(">RED<");
    expect(preview).not.toContain("Tekshirish");
    expect(preview).not.toContain("Harflar banki");
    const review = render(spelling, true);
    expect(review).not.toContain(">RED<");
    expect(review).toContain("Harflar banki");
  });

  it("advertises modified shortcuts and preserves assisted review feedback", () => {
    expect(render(item)).toContain('aria-keyshortcuts="Alt+1"');
    const result = render(item, true, true);
    expect(result).toContain("Topding! Barakalla!");
    expect(result).not.toContain("Eslab qolding!");
  });

  it("shows Uzbek fallback cue in ListeningText when audio is muted", () => {
    active.course = "en";
    const output = renderToStaticMarkup(
      <ListeningText t={t} text="Find the red fruit." hint="Qizil meva" muted={true} failed={false} />,
    );
    expect(output).toContain("Find the red fruit.");
    expect(output).toContain("Qizil meva");
  });

  it("keeps wrong choice tile distinct from selected state on retry", () => {
    const output = renderToStaticMarkup(
      <LessonRoom
        t={t}
        lesson={{ id: "test", topicId: "colors", titleUz: "Ranglar", gameType: item.type, items: [item] }}
        vocab={[{
          id: "w-red", topicId: "colors", en: "Red", uz: "Qizil", phoneticUz: "red",
          visual: "🔴", exampleEn: "Red apple", exampleUz: "Qizil olma", learned: false, needsReview: false,
        }]}
        currentItem={item}
        step={0}
        totalSteps={1}
        inReview={false}
        combo={0}
        roundDrops={0}
        needsRetry={true}
        checking={false}
        openedCheckpoints={[]}
        busy={false}
        muted
        errorMsg={null}
        audioFallback={null}
        hintText={null}
        modelAnswer={null}
        checkResult={null}
        selectedChoice="blue"
        builtLetters={[]}
        sentenceIndices={[]}
        selectedEn={null}
        matchedIds={[]}
        questionRef={{ current: null }}
        onExit={noop}
        onToggleMute={noop}
        onPlayPrompt={noop}
        onSelectChoice={noop}
        onAddLetter={noop}
        onRemoveLetterAt={noop}
        onAddSentenceWord={noop}
        onRemoveSentenceWordAt={noop}
        onClearSentenceWords={noop}
        onPairPick={noop}
        onMemorySolved={noop}
        onHint={noop}
        onDontKnow={noop}
        onCheck={noop}
        onNext={noop}
      />,
    );
    expect(output).toContain("choice-tile choice-retry");
    expect(output).not.toContain("choice-tile-selected choice-retry");
  });

  it("renders Duolingo sticky feedback banner and combo pill when hudMode is full", () => {
    const output = renderToStaticMarkup(
      <LessonRoom
        t={t}
        lesson={{ id: "test", topicId: "colors", titleUz: "Ranglar", gameType: item.type, items: [item] }}
        vocab={[]}
        hudMode="full"
        optionalTimerEnabled={false}
        currentItem={item}
        step={0}
        totalSteps={1}
        inReview={true}
        roundDrops={3}
        combo={3}
        openedCheckpoints={[]}
        muted={false}
        busy={false}
        checking={false}
        needsRetry={false}
        errorMsg={null}
        audioFallback={null}
        hintText={null}
        modelAnswer={null}
        checkResult={{ correct: true, feedbackUz: "Topding! Bir tomchi!" }}
        selectedChoice="red"
        builtLetters={[]}
        sentenceIndices={[]}
        selectedEn={null}
        matchedIds={[]}
        questionRef={{ current: null }}
        onExit={noop}
        onToggleMute={noop}
        onPlayPrompt={noop}
        onSelectChoice={noop}
        onAddLetter={noop}
        onRemoveLetterAt={noop}
        onAddSentenceWord={noop}
        onRemoveSentenceWordAt={noop}
        onClearSentenceWords={noop}
        onPairPick={noop}
        onMemorySolved={noop}
        onHint={noop}
        onDontKnow={noop}
        onCheck={noop}
        onNext={noop}
      />,
    );
    expect(output).toContain('data-state="correct"');
    expect(output).toContain("arena-combo");
    expect(output).toContain("arena-review-pill");
    expect(output).toContain("Xatolarni tuzatamiz");
    expect(output).toContain("arena-hero-celebrate");
  });
});

describe("voice-first 6-7 retry and tactile hero", () => {
  it("offers a calm slow-listen replay button inside retry-hint and interactive hero in feedback", () => {
    const noop = () => {};
    const html = renderToStaticMarkup(
      <LessonRoom
        t={t}
        lesson={{ id: "colors-1", topicId: "topic-colors", titleUz: "Ranglar", gameType: "listen_pick", items: [item] }}
        vocab={[]}
        currentItem={item}
        step={0}
        totalSteps={1}
        inReview={false}
        combo={0}
        roundDrops={0}
        needsRetry={true}
        checking={false}
        openedCheckpoints={[]}
        busy={false}
        muted={false}
        errorMsg={null}
        audioFallback={null}
        hintText={null}
        modelAnswer={null}
        checkResult={null}
        selectedChoice="blue"
        builtLetters={[]}
        sentenceIndices={[]}
        selectedEn={null}
        matchedIds={[]}
        questionRef={{ current: null }}
        onExit={noop}
        onToggleMute={noop}
        onPlayPrompt={noop}
        onSelectChoice={noop}
        onAddLetter={noop}
        onRemoveLetterAt={noop}
        onAddSentenceWord={noop}
        onRemoveSentenceWordAt={noop}
        onClearSentenceWords={noop}
        onPairPick={noop}
        onMemorySolved={noop}
        onHint={noop}
        onDontKnow={noop}
        onCheck={noop}
        onNext={noop}
      />,
    );
    expect(html).toContain("Sekin tinglash");
    expect(html).toContain("retry-listen-btn");
    expect(html).toContain('<span class="retry-hint-copy" role="status">');
    expect(html).not.toContain('<div class="retry-hint" role="status">');

    const doneHtml = renderToStaticMarkup(
      <LessonRoom
        t={t}
        lesson={{ id: "colors-1", topicId: "topic-colors", titleUz: "Ranglar", gameType: "listen_pick", items: [item] }}
        vocab={[]}
        currentItem={item}
        step={0}
        totalSteps={1}
        inReview={false}
        combo={1}
        roundDrops={1}
        needsRetry={false}
        checking={false}
        openedCheckpoints={[]}
        busy={false}
        muted={false}
        errorMsg={null}
        audioFallback={null}
        hintText={null}
        modelAnswer={null}
        checkResult={{ correct: true, feedbackUz: "Barakalla!" }}
        selectedChoice="blue"
        builtLetters={[]}
        sentenceIndices={[]}
        selectedEn={null}
        matchedIds={[]}
        questionRef={{ current: null }}
        onExit={noop}
        onToggleMute={noop}
        onPlayPrompt={noop}
        onSelectChoice={noop}
        onAddLetter={noop}
        onRemoveLetterAt={noop}
        onAddSentenceWord={noop}
        onRemoveSentenceWordAt={noop}
        onClearSentenceWords={noop}
        onPairPick={noop}
        onMemorySolved={noop}
        onHint={noop}
        onDontKnow={noop}
        onCheck={noop}
        onNext={noop}
      />,
    );
    expect(doneHtml).toContain('class="hero-toy"');
    expect(doneHtml).toContain('aria-label="Qahramon bilan salomlash"');
  });
});

it("renders the learner selected hero companion instead of hardcoded fox in feedback", () => {
  const item = {
    id: "item-1",
    wordId: "w-red",
    type: "listen_pick" as const,
    promptUz: "Tingla va top",
    speakText: "red",
    options: [
      { id: "red", label: "qizil", visual: "red", speakText: "red" },
      { id: "blue", label: "koʻk", visual: "blue", speakText: "blue" },
    ],
  };
  const noop = () => {};
  const html = renderToStaticMarkup(
    <LessonRoom
      t={(s) => s}
      heroId="rabbit"
      lesson={{ id: "colors-1", topicId: "colors", titleUz: "Ranglar", gameType: "listen_pick", items: [item] }}
      vocab={[]}
      currentItem={item}
      step={0}
      totalSteps={1}
      inReview={false}
      combo={0}
      roundDrops={0}
      needsRetry={false}
      checking={false}
      openedCheckpoints={[]}
      busy={false}
      muted={false}
      errorMsg={null}
      audioFallback={null}
      hintText={null}
      modelAnswer={null}
      checkResult={{ correct: true, feedbackUz: "Barakalla!" }}
      selectedChoice="red"
      builtLetters={[]}
      sentenceIndices={[]}
      selectedEn={null}
      matchedIds={[]}
      questionRef={{ current: null }}
      onExit={noop}
      onToggleMute={noop}
      onPlayPrompt={noop}
      onSelectChoice={noop}
      onAddLetter={noop}
      onRemoveLetterAt={noop}
      onAddSentenceWord={noop}
      onRemoveSentenceWordAt={noop}
      onClearSentenceWords={noop}
      onPairPick={noop}
      onMemorySolved={noop}
      onHint={noop}
      onDontKnow={noop}
      onCheck={noop}
      onNext={noop}
    />,
  );
  expect(html).toContain("#ffe3c9");
  expect(html).not.toContain("#ff9335");
});

it("makes LearnWord illustration tappable to hear audio and uses learner heroId in SayGame", () => {
  const learnHtml = renderToStaticMarkup(
    <LessonRoom
      t={(s) => s}
      lesson={{
        id: "colors-1",
        topicId: "colors",
        titleUz: "Ranglar",
        gameType: "learn_card",
        items: [{
          id: "l1",
          wordId: "w-red",
          type: "learn_card",
          promptUz: "Yangi soʻz",
          wordEn: "red",
          wordUz: "qizil",
          phoneticUz: "red",
          exampleEn: "Red apple.",
          exampleUz: "Qizil olma.",
          visual: "red",
        }],
      }}
      vocab={[]}
      currentItem={{
        id: "l1",
        wordId: "w-red",
        type: "learn_card",
        promptUz: "Yangi soʻz",
        wordEn: "red",
        wordUz: "qizil",
        phoneticUz: "red",
        exampleEn: "Red apple.",
        exampleUz: "Qizil olma.",
        visual: "red",
      }}
      step={0}
      totalSteps={1}
      inReview={false}
      combo={0}
      roundDrops={0}
      needsRetry={false}
      checking={false}
      openedCheckpoints={[]}
      busy={false}
      muted={false}
      errorMsg={null}
      audioFallback={null}
      hintText={null}
      modelAnswer={null}
      checkResult={null}
      selectedChoice={null}
      builtLetters={[]}
      sentenceIndices={[]}
      selectedEn={null}
      matchedIds={[]}
      questionRef={{ current: null }}
      onExit={() => {}}
      onToggleMute={() => {}}
      onPlayPrompt={() => {}}
      onSelectChoice={() => {}}
      onAddLetter={() => {}}
      onRemoveLetterAt={() => {}}
      onAddSentenceWord={() => {}}
      onRemoveSentenceWordAt={() => {}}
      onClearSentenceWords={() => {}}
      onPairPick={() => {}}
      onMemorySolved={() => {}}
      onHint={() => {}}
      onDontKnow={() => {}}
      onCheck={() => {}}
      onNext={() => {}}
    />,
  );
  expect(learnHtml).toContain("learn-visual-btn");
  expect(learnHtml).toContain('aria-label="Soʻzni eshitish"');

  const sayHtml = renderToStaticMarkup(
    <SayGame
      heroId="bear"
      t={(s) => s}
      words={[{
        id: "w-red",
        topicId: "colors",
        en: "red",
        uz: "qizil",
        phoneticUz: "red",
        visual: "red",
        exampleEn: "Red apple.",
        exampleUz: "Qizil olma.",
        learned: true,
        needsReview: false,
      }]}
      muted={false}
      onToggleMute={() => {}}
      onExit={() => {}}
    />,
  );
  expect(sayHtml).toContain("#cd8347");
  expect(sayHtml).not.toContain("#ff9335");
});

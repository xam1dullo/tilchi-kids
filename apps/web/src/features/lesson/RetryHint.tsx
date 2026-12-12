import type { GameItem } from "../../api";
import { course } from "../../course";

type Props = {
  t: (text: string) => string;
  item: GameItem;
  selected: string | null;
};

const colors: Record<string, { uz: string; en: string; ru: string }> = {
  red: { uz: "qizil", en: "Red", ru: "Красный" },
  blue: { uz: "koʻk", en: "Blue", ru: "Синий" },
  yellow: { uz: "sariq", en: "Yellow", ru: "Жёлтый" },
  green: { uz: "yashil", en: "Green", ru: "Зелёный" },
};

export function RetryHint({ t, item, selected }: Props) {
  if (item.type === "word_build") return <>{t("Harflar tartibini tekshirib koʻr.")}</>;
  if (item.type === "sentence_build") return <>{t("Soʻzlarni boshqa tartibda joylab koʻr.")}</>;
  const choice = "options" in item && item.options.find(({ id }) => id === selected);
  if (!choice) return <>{t("Yana urinib koʻr!")}</>;
  const target = colors[item.wordId.replace(/^w-/, "")];
  const picked = colors[choice.id];
  if (target && picked) {
    return (
      <>
        <span lang={course}>{picked[course]}</span> {t(`degani ${picked.uz}. `)}
        <span lang={course}>{target[course]}</span> {t(`degani ${target.uz}. Yana urinib koʻr!`)}
      </>
    );
  }
  return (
    <>
      {t(choice.label)} (<span lang={course}>{choice.speakText}</span>). {t("Yana tanlab koʻr!")}
    </>
  );
}

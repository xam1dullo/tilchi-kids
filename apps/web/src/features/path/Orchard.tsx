import { useState } from "react";
import type { ParentProfile } from "../../api";
import { course } from "../../course";
import { IconCheck, IconLock } from "../../icons";
import { decorations, gardenState } from "./garden";
import tree from "./tree.webp";
import "./world.css";

type Props = {
  profile: ParentProfile;
  t: (text: string) => string;
  customize?: boolean;
};

export function Orchard({ profile, t, customize = false }: Props) {
  const key = `tilchi_kids_garden:${course}:${profile.id}`;
  const [selected, setSelected] = useState(() => {
    try { return localStorage.getItem(key); } catch { return null; }
  });
  const [temporary, setTemporary] = useState(false);
  const { stage, drops, fruit, next } = gardenState(profile, selected);
  const growth = drops < 4 ? "seedling" : drops < 8 ? "young" : "grown";
  const count = Math.min(7, drops);
  const scene = (
    <div className="garden-scene" role="img" aria-label={t(`${stage}. ${fruit.title}. ${drops} tomchi.`)}>
      <div className="garden-land">
        <div className="garden-tree" data-growth={growth}>
          <img className="garden-trunk" src={tree} width="560" height="560" alt="" />
          {Array.from({length: count}, (_, i) => (
            <img key={i} className="garden-fruit" src={`/art/fruit/${fruit.id}.webp`} alt="" />
          ))}
        </div>
      </div>
    </div>
  );
  if (!customize) return scene;

  return (
    <section className="garden-editor">
      {scene}
      <div className="garden-copy">
        <h1>{t("Mening bogʻim")}</h1>
        <p>{t("Daraxtingga meva tanla. Tomchi yigʻib, uni oʻstir.")}</p>
        <div className="garden-choices-list" role="group" aria-label={t("Meva tanlash")}>
          {decorations.map((option) => {
            const locked = drops < option.drops;
            const chosen = option.id === fruit.id;
            return (
              <button
                key={option.id}
                type="button"
                disabled={locked}
                aria-pressed={chosen}
                onClick={() => {
                  setSelected(option.id);
                  try { localStorage.setItem(key, option.id); setTemporary(false); }
                  catch { setTemporary(true); }
                }}
              >
                <img src={`/art/fruit/${option.id}.webp`} alt="" width="40" height="40" />
                <strong>{t(option.title)}</strong>
                {chosen && <IconCheck size={18} />}
                {locked && <small><IconLock size={16} /> {option.drops} {t("tomchi")}</small>}
              </button>
            );
          })}
        </div>
        <small role="status">
          {t(`${stage} · ${drops} tomchi. ${fruit.title} tanlandi.`)}
          {" "}{next && t(`Yangi meva uchun yana ${next.drops - drops} tomchi kerak.`)}
          {temporary && t(" Tanlov faqat hozirgi sahifada saqlanadi.")}
        </small>
      </div>
    </section>
  );
}

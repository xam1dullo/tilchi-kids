import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { Hero } from "../features/profile/Hero";
import { heroes, themes } from "../features/profile/profile";
import { Probe } from "./Probe";
import { aggregateCsv, dumpDataset, parseDataset, summary, type Dataset, type Entry, type Trial } from "./model";
import "../styles.css";
import "../features/profile/themes.css";
import "./pilot.css";

const modes = { personal: "Tanishuv bilan", quick: "Tez boshlash" };
type Mode = keyof typeof modes;
const outcomes = { complete: "Bajardi", skipped: "Vazifani oʻtkazdi", stopped: "Toʻxtadi" };
const code = (id: number) => "P" + String(id).padStart(2, "0");
const ids = Array.from({ length: 12 }, (_, i) => i + 1);
const options = (labels: Record<string, string>) =>
  Object.entries(labels).map(([key, label]) => <option key={key} value={key}>{label}</option>);

function download(text: string, format: "json" | "csv") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: format === "json" ? "application/json" : "text/csv" }));
  a.download = "tilchi-pilot." + format;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}

function Attempt({ mode, save, cancel }: {
  mode: Mode; save: (patch: Partial<Entry>) => void; cancel: () => void;
}) {
  const [start, setStart] = useState<number>();
  const [time, setTime] = useState("");
  const [result, setResult] = useState<Trial["outcome"]>("complete");
  return <form className="sheet" onSubmit={event => {
    event.preventDefault();
    if (start !== undefined) return;
    const fields = new FormData(event.currentTarget);
    const trial: Trial = { outcome: result, seconds: time ? Number(time) : null,
      help: Number(fields.get("help")), back: Number(fields.get("back")) };
    save({ [mode]: trial, ...(fields.get("hero") && { hero: fields.get("hero") as Entry["hero"] }),
      ...(fields.get("theme") && { theme: fields.get("theme") as Entry["theme"] }) });
  }}>
    <h2>{modes[mode]}</h2>
    <p>{mode === "personal" ? "Ism va qiziqishni boʻsh qoldiring. Faqat «Rasm chizish»ni tanlashni soʻrang." :
      "Tanishuvni oʻtkazib, ranglar darsini boshlashni soʻrang. Bu vazifani bajarish hisoblanadi."}</p>
    <small>«Oʻyinni boshlash» bosilganda vaqtni boshlang. Birinchi javobda toʻxtating. Javob boʻlmasa, vaqtni boʻsh qoldiring.</small>
    <button type="button" onClick={() => {
      if (start === undefined) setStart(performance.now());
      else {
        setTime(String(Math.round((performance.now() - start) / 1000)));
        setStart(undefined);
      }
    }}>{start === undefined ? "Vaqtni boshlash" : "Vaqtni toʻxtatish"}</button>
    <label>Birinchi javobgacha soniya<input type="number" min="0" max="1800" disabled={start !== undefined}
      value={time} onChange={e => setTime(e.target.value)} /></label>
    <div className="pair">
      <label>Yordam soni<input type="number" name="help" min="0" max="99" defaultValue="0" required /></label>
      <label>Ortga bosishlar<input type="number" name="back" min="0" max="99" defaultValue="0" required /></label>
    </div>
    <label>Natija<select value={result} onChange={e => setResult(e.target.value as Trial["outcome"])}>{options(outcomes)}</select></label>
    {mode === "personal" && result === "complete" && <div className="pair">
      <label>Qahramon<select name="hero"><option value="">Tanlamadi</option>{options(heroes)}</select></label>
      <label>Mavzu<select name="theme"><option value="">Tanlamadi</option>{options(themes)}</select></label>
    </div>}
    <button className="primary" disabled={start !== undefined}>Saqlash</button>
    <button type="button" onClick={cancel}>Bekor qilish</button>
  </form>;
}

function Results({ data }: { data: Dataset }) {
  const stats = summary(data);
  return <section className="results">
    <h2>Umumiy natija</h2>
    <table><thead><tr><td/><th>Tanishuv</th><th>Tez</th></tr></thead>
      <tbody>{(["completed", "independent", "skipped", "stopped", "timed", "median"] as const).map((key, i) =>
        <tr key={key}><th scope="row">{["Bajardi", "Yordamsiz", "Oʻtkazdi", "Toʻxtadi", "Vaqti bor", "Mediana (s)"][i]}</th>
          <td>{stats.personal[key] ?? "–"}</td><td>{stats.quick[key] ?? "–"}</td></tr>)}</tbody></table>
    <small>Mediana faqat bajarilgan va vaqti oʻlchangan urinishlardan olinadi.</small>
    {stats.personalMinusQuick !== null && <div>
      Juft farqlar medianasi <b>{stats.personalMinusQuick} s</b> ({stats.timedPairs} juft)
      <br/><small>Har bir bolada tanishuv vaqtidan tez boshlash vaqti ayriladi. Manfiy farq tanishuv tezroq boʻlganini bildiradi.</small>
    </div>}
    <div>Ikkalasini bajardi <b>{stats.pairedN}</b><br/>
      Eslangan ranglar <b>{stats.recallN ? stats.recallTotal + " / " + stats.recallN * 3 : "–"}</b><br/>
      Mavzuni qayta tanladi <b>{stats.themePairs ? stats.stableTheme + " / " + stats.themePairs : "–"}</b></div>
  </section>;
}

function Notebook() {
  const [data, setData] = useState<Dataset>([]);
  const [id, setId] = useState(1);
  const [course, setCourse] = useState<Entry["course"]>("en");
  const [parent, setParent] = useState(false);
  const [child, setChild] = useState(false);
  const [screen, setScreen] = useState<Mode | "theme" | "recall" | "home">("home");
  const [dirty, setDirty] = useState(false);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState(false);
  const row = data.find(item => item.id === id);
  const entry = row ?? { id, course };
  const stopped = [entry.quick, entry.personal].some(t => t?.outcome === "stopped");
  const next = (id % 2 ? ["personal", "quick"] as const : ["quick", "personal"] as const).find(key => !entry[key]);
  const ready = parent && child;

  useEffect(() => {
    if (!dirty && screen === "home") return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = true; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, screen]);
  useEffect(() => { window.scrollTo(0, 0); }, [screen]);

  function resetConsent() { setParent(false); setChild(false); }
  function cancel() { resetConsent(); setScreen("home"); }
  function save(patch: Partial<Entry>) {
    setData([...data.filter(item => item.id !== id), { ...entry, ...patch }].sort((a,b) => a.id - b.id));
    setDirty(true);
    if (row || patch.quick?.outcome === "stopped" || patch.personal?.outcome === "stopped") resetConsent();
    setScreen("home");
  }
  function remove(all: boolean) {
    if (!confirm((all ? "Barcha qaydlar" : code(id)) + " oʻchirilsinmi? Avval yuklab olingan fayllarni ham alohida oʻchiring.")) return;
    const remaining = all ? [] : data.filter(item => item.id !== id);
    setData(remaining);
    setDirty(remaining.length > 0);
    resetConsent();
  }
  async function restore(file: File) {
    setReading(true);
    setError(false);
    try {
      if (file.size > 131072) throw Error();
      const imported = parseDataset(await file.text());
      if (data.length && !confirm("Joriy qaydlar fayldagi qaydlar bilan almashtirilsinmi?")) return;
      setData(imported);
      setId(imported[0]?.id ?? 1);
      setDirty(false);
      resetConsent();
    } catch { setError(true); }
    finally { setReading(false); }
  }

  if (screen === "theme" || screen === "recall") return <Probe kind={screen} id={id} course={entry.course}
    onClose={cancel} onFinish={value => save(typeof value === "number" ? { recall: value } : { retestTheme: value })}/>;

  return <main className="notebook" inert={reading}>
    <header><Hero id="fox" size={76}/><div><b>Tilchi Kids</b>
      <h1>{screen === "home" ? "Kuzatuv daftari" : code(id) + (entry.course === "en" ? " · Ingliz tili" : " · Rus tili")}</h1></div></header>
    {screen !== "home" ? <Attempt mode={screen} save={save} cancel={cancel}/> :
      <div className="spread">
        <div className="stack">
          <section className="sheet">
            <h2>Bola bilan uchrashuv</h2>
            <div className="pair">
              <label>Ishtirokchi<select value={id} onChange={e => { setId(Number(e.target.value)); resetConsent(); }}>
                {ids.map(n => <option key={n} value={n}>{code(n)} · {n <= 6 ? "6–7" : "8–10"} yosh{data.some(t => t.id === n) ? " ✓" : ""}</option>)}
              </select></label>
              <label>Kurs<select value={entry.course} disabled={!!row} onChange={e => setCourse(e.target.value as Entry["course"])}>
                <option value="en">Ingliz tili</option><option value="ru">Rus tili</option>
              </select></label>
            </div>
            {row && <div role="status">
              {(["personal", "quick"] as const).map(k => row[k] && <div key={k}>{modes[k]} · {outcomes[row[k].outcome]} {row[k].seconds !== null && " · " + row[k].seconds + " s"}</div>)}
              {row.recall !== undefined && <div>Esladi · {row.recall} / 3</div>}
              {row.retestTheme && <div>3-uchrashuvdagi mavzu · {themes[row.retestTheme]}</div>}
              <small>Sinov uchun ochilgan mehmon profilini oʻchiring.</small>
            </div>}
            {stopped ? <p>Uchrashuv toʻxtatildi.</p> : <>
              {next && <p>Navbatdagi vazifa · <b>{modes[next]}</b></p>}
              {(next || row?.recall === undefined || !row.retestTheme) && <div>
                <small>Har uchrashuvda maqsadni tushuntiring. Ikkalasi ham rozi boʻlsagina boshlang.</small>
                <label className="check"><input type="checkbox" checked={parent} onChange={e => setParent(e.target.checked)}/>Ota-ona roziligi</label>
                <label className="check"><input type="checkbox" checked={child} onChange={e => setChild(e.target.checked)}/>Bola roziligi</label>
              </div>}
              {next ? <button className="primary" disabled={!ready} onClick={() => setScreen(next)}>{row ? "Keyingi urinish" : "Kuzatuvni boshlash"}</button> : <>
                {entry.recall === undefined && <button className="primary" disabled={!ready} onClick={() => setScreen("recall")}>Ertasi kuni · Ranglarni eslash</button>}
                {!entry.retestTheme && <button disabled={!ready} onClick={() => setScreen("theme")}>3-uchrashuv · Mavzu tanlash</button>}
              </>}
            </>}
            {row && <button onClick={() => remove(false)}>Ishtirokchini oʻchirish</button>}
          </section>
          <details><summary>Moderator uchun eslatma</summary>
            <p>Oila kodini yosh guruhidan tanlang. Ism yozmang. Bola alohida qurilmada har safar yangi mehmon sifatida «Ranglar bogʻi»ni ochadi. Vaqtni va yordamni birinchi javobgacha oʻlchang.</p>
            <p>Bola istagan payt toʻxtashi mumkin. Rozilik qaytarilsa, qayd va uning nusxalarini oʻchiring.</p>
          </details>
        </div>
        <aside className="stack">
          <section className="coverage"><h2>Ishtirokchilar · {data.length} / 12</h2>
            {[0,6].map(n => <div key={n}>{n ? "8–10" : "6–7"} yosh
              <strong>{data.filter(item => item.id > n && item.id <= n+6).length} / 6</strong>
              {ids.slice(n,n+6).map(i => <span key={i} aria-hidden="true" className={data.some(t => t.id === i) ? "filled" : ""}/>)}</div>)}
          </section>
          <section className="sheet">
            <h2>Qaydlar</h2>
            <small role="status">{dirty && <b>Oʻzgarishlar bor. </b>}Qaydlar faqat shu oynada. Yopishdan oldin JSON faylini saqlang. Himoyalangan nusxalarni 30 kun ichida oʻchiring.</small>
            <div className="pair">
              <button className="primary" disabled={!data.length} onClick={() => { download(dumpDataset(data), "json"); setDirty(false); }}>JSON saqlash</button>
              <label className="upload">JSON yuklash<input type="file" accept=".json" onChange={e => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void restore(file);
              }}/></label>
            </div>
            {error && <p role="alert">Fayl oʻqilmadi. Tilchi JSON faylini tanlang (128 KB gacha). Qaydlar oʻzgarmadi.</p>}
            {data.length > 0 && <button onClick={() => remove(true)}>Hammasini oʻchirish</button>}
          </section>
          <Results data={data}/>
          <button disabled={!data.length} onClick={() => download(aggregateCsv(data), "csv")}>CSV olish</button>
        </aside>
      </div>}
  </main>;
}

createRoot(document.getElementById("root")!).render(<Notebook/>);

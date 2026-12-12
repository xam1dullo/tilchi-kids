// Keep artwork tied to topic IDs when the passport reorders the journey.
const landmarks = [
  "colors", "animals", "numbers", "family", "fruits", "school",
  "food", "body", "nature", "actions", "clothes", "home",
  "weather", "sea", "jobs", "sports", "city", "kitchen",
  "toys", "transport", "seasons", "feelings", "shapes", "vegetables",
].map(id => "topic-" + id);

export function Landmark({ id, fallback }: { id: string; fallback: string }) {
  const cell = landmarks.indexOf(id);
  if (cell < 0) return <img loading="lazy" src={fallback} alt="" />;
  const x = cell % 6 * 20;
  const y = Math.floor(cell / 6) * 100 / 3;
  return <span className="atlas-art" style={{ backgroundPosition: x + "% " + y + "%" }} />;
}

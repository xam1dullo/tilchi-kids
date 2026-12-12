// These are the pigments being taught. Use the same hue on every platform,
// including browsers whose native emoji set doesn't include the pink heart.
const pigments = new Map([
  ["🔴", "#d73929"], ["🔵", "#2165ce"], ["🟢", "#439639"], ["🟡", "#ffce18"],
  ["🟠", "#f27911"], ["🟣", "#8645bd"], ["🩷", "#f485b8"], ["⚪", "#fff"],
  ["⚫", "#141414"], ["🟤", "#935534"],
]);

const fruitArtwork = new Map([
  ["🍎", "apple"],
  ["🫐", "blueberries"],
  ["🍋", "lemon"],
  ["🍓", "strawberry"],
  ["🍒", "cherries"],
  ["🍌", "banana"],
  ["🍇", "grapes"],
]);

export function WordVisual({
  visual,
  imageUrl,
  alt = "",
}: {
  visual: string;
  imageUrl?: string | null;
  alt?: string;
}) {
  if (imageUrl) {
    return (
      <img
        className="fruit-art"
        src={imageUrl}
        alt={alt}
        loading="lazy"
        width="192"
        height="192"
      />
    );
  }
  const pigment = pigments.get(visual);
  if (pigment) {
    return (
      <svg className="fruit-art" viewBox="0 0 100 100" aria-hidden="true" fill={pigment}>
        <path d="M14 38C18 14 56 4 77 20C99 35 90 65 74 80C56 96 28 86 16 68C10 59 10 50 14 38Z" />
        <path d="M8 54C0 16 47 5 62 9C25 10 12 32 8 54ZM35 86C60 102 91 77 92 53C86 76 66 91 35 86Z" opacity=".65" />
      </svg>
    );
  }
  if (visual === "🔟" || /^[0-9]\uFE0F?\u20E3$/u.test(visual)) {
    const count = visual === "🔟" ? 10 : Number(visual[0]);
    const columns = Math.ceil(count / 2);
    return (
      <svg className="fruit-art" viewBox="0 0 100 100" aria-hidden="true" fill="currentColor">
        {Array.from({ length: count }, (_, index) => (
          <circle
            key={index}
            cx={50 + (index % columns - (columns - 1) / 2) * 19}
            cy={count === 1 ? 50 : index < columns ? 38 : 62}
            r={8}
          />
        ))}
      </svg>
    );
  }
  const fruit = fruitArtwork.get(visual);
  return fruit ? (
    <img
      className="fruit-art"
      src={`/art/fruit/${fruit}.webp`}
      alt={alt}
      width="192"
      height="192"
    />
  ) : (
    <span aria-hidden="true">{visual}</span>
  );
}

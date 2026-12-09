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

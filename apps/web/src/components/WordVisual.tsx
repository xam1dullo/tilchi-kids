import { LearningArt } from "./LearningArt";

// These are the pigments being taught. Use the same hue on every platform,
// including browsers whose native emoji set doesn't include the pink heart.
const pigments = new Map([
  ["🔴", "#d73929"], ["🔵", "#2165ce"], ["🟢", "#439639"], ["🟡", "#ffce18"],
  ["🟠", "#f27911"], ["🟣", "#8645bd"], ["🩷", "#f485b8"], ["⚪", "#ffffff"],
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
    <LearningArt visual={visual} pigment={pigments.get(visual)} alt={alt} />
  );
}

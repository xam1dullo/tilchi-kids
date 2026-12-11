import { IconStar } from "../../icons";

export function RoundStars({ t, stars }: { t: (text: string) => string; stars: number }) {
  return (
    <span className="round-stars" role="img" aria-label={t(`3 tadan ${stars} yulduz`)}>
      {[1, 2, 3].map((value) => <IconStar key={value} size={20} filled={value <= stars} />)}
    </span>
  );
}

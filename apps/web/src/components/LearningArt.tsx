import type { ReactNode } from "react";

// Restrained palette: 2 colors (ink, brand) and 3 shades (surface, surface-strong, white).
const ink = "var(--ink, #122c58)";
const brand = "var(--brand, #284ed6)";
const surface = "var(--surface, #f2f6fc)";
const strong = "var(--surface-strong, #dce6f7)";
const white = "var(--white, #ffffff)";

function Eye({ x, y, r = 4 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle fill={ink} cx={x} cy={y} r={r} />
      <circle fill={white} cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.35} />
    </g>
  );
}

function Face({ gap = 14, y = 50, r = 4 }: { gap?: number; y?: number; r?: number }) {
  return <><Eye x={50 - gap} y={y} r={r} /><Eye x={50 + gap} y={y} r={r} /></>;
}

function Mirror({ children }: { children: ReactNode }) {
  return <>{children}<g transform="translate(100) scale(-1 1)">{children}</g></>;
}

// Simple filled geometric shapes. Silhouettes stay readable at 32 px.
const pictures = new Map<string, () => ReactNode>([
  ["🐱", () => <>
    <Mirror><path fill={brand} d="M18 44L20 12L42 30Z" /></Mirror>
    <circle fill={brand} cx="50" cy="56" r="34" />
    <Mirror><path fill={strong} d="M22 34L23 20L33 30Z" /></Mirror>
    <Face y={52} />
    <path fill={surface} d="M44 64L56 64L50 71Z" />
  </>],
  ["🐶", () => <>
    <Mirror><ellipse fill={ink} cx="20" cy="52" rx="11" ry="26" /></Mirror>
    <circle fill={brand} cx="50" cy="52" r="34" />
    <ellipse fill={surface} cx="50" cy="66" rx="16" ry="12" />
    <Face y={46} gap={13} />
    <ellipse fill={ink} cx="50" cy="61" rx="6" ry="4.5" />
  </>],
  ["🐦", () => <>
    <path fill={ink} d="M66 58L94 46L70 72Z" />
    <ellipse fill={brand} cx="46" cy="52" rx="34" ry="30" />
    <ellipse fill={strong} cx="50" cy="60" rx="16" ry="11" transform="rotate(-25 50 60)" />
    <path fill={surface} d="M14 44L2 50L14 56Z" />
    <Eye x={32} y={42} />
  </>],
  ["🐟", () => <>
    <path fill={ink} d="M70 50L96 28V72Z" />
    <ellipse fill={brand} cx="44" cy="50" rx="36" ry="24" />
    <path fill={strong} d="M36 30Q48 18 56 30Z" />
    <Eye x={24} y={46} />
  </>],
  ["🦁", () => <>
    <circle fill={ink} cx="50" cy="52" r="42" />
    <Mirror><circle fill={brand} cx="30" cy="30" r="9" /></Mirror>
    <circle fill={brand} cx="50" cy="52" r="28" />
    <Face y={48} gap={12} />
    <ellipse fill={surface} cx="50" cy="64" rx="13" ry="9" />
    <ellipse fill={ink} cx="50" cy="60" rx="5" ry="3.5" />
  </>],
  ["🐰", () => <>
    <Mirror>
      <ellipse fill={brand} cx="36" cy="28" rx="9" ry="26" transform="rotate(-10 36 28)" />
      <ellipse fill={strong} cx="36" cy="28" rx="4" ry="17" transform="rotate(-10 36 28)" />
    </Mirror>
    <ellipse fill={brand} cx="50" cy="64" rx="34" ry="28" />
    <Face y={60} gap={13} />
    <ellipse fill={surface} cx="50" cy="72" rx="5" ry="3.5" />
  </>],
  ["🐘", () => <>
    <Mirror><ellipse fill={strong} cx="20" cy="50" rx="18" ry="26" /></Mirror>
    <circle fill={brand} cx="50" cy="46" r="30" />
    <path fill={brand} d="M40 62C38 92 66 96 66 80C66 74 58 74 58 80C58 86 48 84 50 62Z" />
    <Face y={44} gap={13} />
  </>],
  ["🦆", () => <>
    <ellipse fill={brand} cx="54" cy="66" rx="38" ry="22" />
    <circle fill={brand} cx="32" cy="36" r="22" />
    <path fill={surface} d="M14 36L0 42L14 48Z" />
    <ellipse fill={strong} cx="58" cy="66" rx="18" ry="10" />
    <Eye x={28} y={32} />
  </>],
  ["🐴", () => <>
    <Mirror><path fill={brand} d="M26 34L24 8L42 26Z" /></Mirror>
    <path fill={ink} d="M58 10Q82 12 78 70L62 64Q70 34 54 16Z" />
    <path fill={brand} d="M28 30Q50 14 72 30Q76 62 66 80Q50 92 34 80Q24 62 28 30Z" />
    <ellipse fill={surface} cx="50" cy="74" rx="18" ry="12" />
    <Face y={44} gap={15} />
  </>],
  ["🐄", () => <>
    <Mirror>
      <ellipse fill={ink} cx="16" cy="40" rx="12" ry="6" transform="rotate(20 16 40)" />
      <path fill={strong} d="M26 22Q28 8 38 6Q36 18 32 24Z" />
    </Mirror>
    <circle fill={brand} cx="50" cy="50" r="34" />
    <ellipse fill={surface} cx="50" cy="70" rx="24" ry="15" />
    <Face y={44} gap={14} />
    <Mirror><circle fill={ink} cx="40" cy="70" r="3" /></Mirror>
  </>],
  ["🐻", () => <>
    <Mirror>
      <circle fill={brand} cx="24" cy="26" r="14" />
      <circle fill={strong} cx="24" cy="26" r="7" />
    </Mirror>
    <circle fill={brand} cx="50" cy="54" r="36" />
    <Face y={48} gap={14} />
    <ellipse fill={surface} cx="50" cy="66" rx="15" ry="11" />
    <ellipse fill={ink} cx="50" cy="62" rx="6" ry="4" />
  </>],
  ["🐸", () => <>
    <Mirror><circle fill={brand} cx="30" cy="32" r="16" /></Mirror>
    <ellipse fill={brand} cx="50" cy="58" rx="42" ry="28" />
    <Mirror><circle fill={surface} cx="30" cy="32" r="9" /></Mirror>
    <Face y={32} gap={20} r={4.5} />
    <path fill={ink} d="M32 60Q50 76 68 60Q50 68 32 60Z" />
  </>],
  ["🐤", () => <>
    <Mirror><path fill={ink} d="M36 80L28 92H42Z" /></Mirror>
    <circle fill={brand} cx="50" cy="50" r="36" />
    <path fill={strong} d="M42 16Q46 6 52 16Z" />
    <Face y={44} gap={13} />
    <path fill={surface} d="M42 54H58L50 63Z" />
  </>],
  ["🦋", () => <>
    <Mirror>
      <ellipse fill={brand} cx="30" cy="38" rx="20" ry="18" transform="rotate(-20 30 38)" />
      <ellipse fill={strong} cx="33" cy="68" rx="15" ry="14" />
    </Mirror>
    <rect fill={ink} x="46" y="32" width="8" height="44" rx="4" />
  </>],
  ["☀", () => <>
    {Array.from({ length: 8 }, (_, i) => (
      <rect key={i} fill={brand} x="46" y="3" width="8" height="16" rx="4" transform={"rotate(" + 45 * i + " 50 50)"} />
    ))}
    <circle fill={brand} cx="50" cy="50" r="27" />
  </>],
  ["🌹", () => <>
    <rect fill={ink} x="47" y="52" width="6" height="42" rx="3" />
    <ellipse fill={ink} cx="66" cy="72" rx="14" ry="6" transform="rotate(-25 66 72)" />
    <circle fill={brand} cx="50" cy="36" r="26" />
    <circle fill={strong} cx="50" cy="36" r="15" />
    <circle fill={brand} cx="50" cy="36" r="7" />
  </>],
  ["🍐", () => <>
    <rect fill={ink} x="48" y="6" width="5" height="18" rx="2.5" />
    <ellipse fill={ink} cx="62" cy="14" rx="11" ry="5" transform="rotate(-25 62 14)" />
    <circle fill={brand} cx="50" cy="36" r="17" />
    <circle fill={brand} cx="50" cy="64" r="28" />
  </>],
  ["🍑", () => <>
    <ellipse fill={ink} cx="64" cy="16" rx="15" ry="6" transform="rotate(-20 64 16)" />
    <circle fill={brand} cx="50" cy="56" r="36" />
    <rect fill={strong} x="48" y="24" width="4" height="40" rx="2" />
  </>],
  ["🍉", () => <>
    <path fill={ink} d="M6 36H94A44 44 0 0 1 6 36Z" />
    <path fill={surface} d="M12 36H88A38 38 0 0 1 12 36Z" />
    <path fill={brand} d="M18 36H82A32 32 0 0 1 18 36Z" />
    <Mirror><ellipse fill={ink} cx="36" cy="50" rx="2.5" ry="4" /></Mirror>
    <ellipse fill={ink} cx="50" cy="56" rx="2.5" ry="4" />
  </>],
  ["🍏", () => <>
    <rect fill={ink} x="48" y="8" width="5" height="22" rx="2.5" />
    <ellipse fill={ink} cx="63" cy="18" rx="12" ry="5" transform="rotate(-30 63 18)" />
    <circle fill={brand} cx="36" cy="56" r="26" />
    <circle fill={brand} cx="64" cy="56" r="26" />
    <circle fill={brand} cx="50" cy="62" r="28" />
  </>],
]);

function Beads({ count }: { count: number }) {
  const size = count <= 3 ? 28 : count <= 6 ? 23 : 19;
  const columns = count <= 3 ? count : Math.ceil(count / 2);
  return <>
    {Array.from({ length: count }, (_, i) => (
      <circle key={i} fill={brand}
        cx={50 + (i % columns - (columns - 1) / 2) * size}
        cy={count <= 3 ? 50 : i < columns ? 35 : 65}
        r={size * .42}
      />
    ))}
  </>;
}

export function LearningArt({ visual, alt, pigment }: { visual: string; alt: string; pigment?: string }) {
  const key = visual.replaceAll("\uFE0F", "");
  const picture = pictures.get(key);
  const count = key === "🔟" ? 10 : /^[1-9]\u20E3$/u.test(key) ? Number(key[0]) : 0;
  const label = alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true };
  if (!picture && !count && !pigment) return <span {...label}>{visual}</span>;
  return (
    <svg className="fruit-art" viewBox="0 0 100 100" {...label}>
      {picture ? picture() : count ? <Beads count={count} /> : (
        // Pigments are the colors being taught, so the swatch keeps the caller's hue.
        <circle cx="50" cy="50" r="38" fill={pigment} stroke={ink} strokeWidth="3" />
      )}
    </svg>
  );
}

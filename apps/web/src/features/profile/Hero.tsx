import type { HeroId } from './profile';

// Restrained palette: 2 colors (ink, brand) and 3 shades (surface, surface-strong, white).
const ink = 'var(--ink, #122c58)';
const brand = 'var(--brand, #284ed6)';
const surface = 'var(--surface, #f2f6fc)';
const strong = 'var(--surface-strong, #dce6f7)';
const white = 'var(--white, #ffffff)';

function Eye({ x, y, r = 8 }: { x: number; y: number; r?: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={ink} />
      <circle cx={x - r * 0.3} cy={y - r * 0.35} r={r * 0.32} fill={white} />
    </g>
  );
}

function Owl() {
  return (
    <>
      <path fill={ink} d="M16 34L18 8L40 24Z" />
      <path fill={ink} d="M104 34L102 8L80 24Z" />
      <ellipse cx="60" cy="64" rx="48" ry="46" fill={brand} />
      <ellipse cx="60" cy="76" rx="32" ry="28" fill={surface} />
      <circle cx="40" cy="58" r="16" fill={white} />
      <circle cx="80" cy="58" r="16" fill={white} />
      <Eye x={40} y={58} r={9} />
      <Eye x={80} y={58} r={9} />
      <path d="M53 72L67 72L60 84Z" fill={ink} />
    </>
  );
}

function Fox() {
  return (
    <>
      <path fill={brand} d="M14 44L12 6L46 26Z" />
      <path fill={brand} d="M106 44L108 6L74 26Z" />
      <path fill={strong} d="M22 36L20 16L36 27Z" />
      <path fill={strong} d="M98 36L100 16L84 27Z" />
      <path fill={brand} d="M60 20C92 20 112 40 112 62C112 92 88 110 60 110S8 92 8 62C8 40 28 20 60 20Z" />
      <path fill={surface} d="M60 70L92 62C96 92 78 110 60 110S24 92 28 62Z" />
      <Eye x={40} y={58} />
      <Eye x={80} y={58} />
      <ellipse cx="60" cy="82" rx="8" ry="6" fill={ink} />
    </>
  );
}

function Rabbit() {
  return (
    <>
      <ellipse cx="42" cy="34" rx="12" ry="32" fill={brand} transform="rotate(-8 42 34)" />
      <ellipse cx="78" cy="34" rx="12" ry="32" fill={brand} transform="rotate(8 78 34)" />
      <ellipse cx="42" cy="36" rx="5" ry="22" fill={strong} transform="rotate(-8 42 36)" />
      <ellipse cx="78" cy="36" rx="5" ry="22" fill={strong} transform="rotate(8 78 36)" />
      <ellipse cx="60" cy="78" rx="44" ry="34" fill={brand} />
      <Eye x={42} y={74} />
      <Eye x={78} y={74} />
      <ellipse cx="60" cy="90" rx="6" ry="4" fill={ink} />
    </>
  );
}

function Bear() {
  return (
    <>
      <circle cx="26" cy="32" r="18" fill={brand} />
      <circle cx="94" cy="32" r="18" fill={brand} />
      <circle cx="26" cy="32" r="9" fill={strong} />
      <circle cx="94" cy="32" r="9" fill={strong} />
      <ellipse cx="60" cy="68" rx="50" ry="44" fill={brand} />
      <ellipse cx="60" cy="84" rx="22" ry="16" fill={surface} />
      <Eye x={40} y={62} />
      <Eye x={80} y={62} />
      <ellipse cx="60" cy="78" rx="9" ry="6" fill={ink} />
    </>
  );
}

const portraits = { owl: Owl, fox: Fox, rabbit: Rabbit, bear: Bear };

export function Hero({ id, size }: { id: HeroId; size: number }) {
  const Portrait = portraits[id];
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <Portrait />
    </svg>
  );
}

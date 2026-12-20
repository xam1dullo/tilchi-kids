import { useEffect, useId, useRef, useState } from 'react';
import type { HeroId } from './profile';

const coats = {
  owl: '#6786ed',
  fox: '#ff9335',
  rabbit: '#ffe3c9',
  bear: '#cd8347',
};

const ink = '#162653';

function Eye({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse rx="8" ry="10" fill={ink} />
      <circle cx="-2.3" cy="-4" r="2.8" fill="white" />
      <circle cx="3" cy="4" r="1.2" fill="white" />
    </g>
  );
}

function Owl({ coat, cream }: Paint) {
  return (
    <>
      <path fill={coat} d="M12 46Q3 33 8 30L14 32Q7 13 13 10Q16 8 40 21Q60 15 80 21Q104 8 107 10Q113 13 106 32L112 30Q117 33 108 46C125 89 97 110 60 110S-5 89 12 46" />
      <path fill={cream} d="M60 47C22 4-4 69 30 88Q60 103 90 88C124 69 98 4 60 47" />
      <ellipse cx="38" cy="62" rx="18" ry="20" fill="white" />
      <ellipse cx="82" cy="62" rx="18" ry="20" fill="white" />
      <Eye x={41} y={62} scale={1.5} />
      <Eye x={79} y={62} scale={1.5} />
      <path d="M50 76Q60 100 70 76" fill="#ae4b25" />
      <path d="M49 75Q60 59 71 75Q60 84 49 75" fill="#ffae29" />
      <path d="M55 72Q59 67 63 71Z" fill="#ffe59a" />
      <path d="M30 40Q39 28 47 42Q39 37 30 40M73 42Q81 28 90 40Q81 37 73 42" fill={ink} />
    </>
  );
}

type Paint = { coat: string; cream: string };

function Fox({ coat, cream }: Paint) {
  return (
    <>
      <path fill="#284ed6" d="M32 94H88L85 101Q103 94 118 99L111 106L117 114Q98 114 85 108Q59 125 32 110Z" />
      <path fill={coat} d="M14 57C9 41 6 8 14 7Q22 5 43 26Q60 21 77 26Q98 5 106 7C114 8 111 41 106 57L118 70L107 82L114 81Q92 110 60 110T6 81L13 82L2 70Z" />
      <path fill="#b9432d" d="M21 46Q15 28 18 18Q26 20 35 32M99 46Q105 28 102 18Q94 20 85 32" />
      <path fill={cream} d="M3 70Q28 63 47 77Q60 68 73 77Q92 63 117 70L104 82L112 81Q92 108 60 108T8 81L16 82Z" />
      <path fill={ink} d="M11 39Q60 15 109 39V48Q60 24 11 48Z" />
      {[42, 78].map(cx => (
        <g key={cx} transform={`translate(${cx} 28) rotate(${cx === 42 ? -12 : 12})`}>
          <rect x="-18" y="-14" width="36" height="28" rx="13" fill={ink} />
          <rect x="-14" y="-10" width="28" height="20" rx="9" fill="#68c5ff" />
          <path fill="white" d="M-12 0Q-11-9-2-8L-10 3ZM-6 6L4-7H8L-2 6Z" />
        </g>
      ))}
      <path fill="#fff2c7" d="M28 51Q33 39 42 45Q34 46 28 51M92 51Q87 39 78 45Q86 46 92 51" />
      <Eye x={39} y={61} />
      <Eye x={81} y={61} />
      <path d="M51 78C52 73 68 73 69 78Q60 94 51 78" fill={ink} />
      <path d="M47 86Q60 91 73 86Q60 111 47 86" fill={ink} />
      <path d="M53 94Q60 89 67 94Q60 102 53 94" fill="#f87569" />
    </>
  );
}

function Rabbit({ coat, cream }: Paint) {
  return (
    <>
      <path stroke="#c48966" strokeWidth="1.6" fill={coat} d="M28 57C-7 5 35-23 50 43Q60 41 70 43C85-23 127 5 92 57C118 87 99 113 60 113S2 87 28 57" />
      <path fill="#e99880" d="M34 51C13 17 32-7 43 46M86 51C107 17 88-7 77 46" />
      <ellipse fill={cream} cx="60" cy="93" rx="25" ry="16" />
      <Eye x={41} y={74} />
      <Eye x={79} y={74} />
      <ellipse cx="30" cy="87" rx="7" ry="4" fill="#ed9f80" />
      <ellipse cx="90" cy="87" rx="7" ry="4" fill="#ed9f80" />
      <path d="M52 91Q60 111 68 91" fill={ink} />
      <path d="M56 98Q60 94 64 98Q60 104 56 98" fill="#ef846b" />
      <path d="M51 89Q55 94 60 88Q65 94 69 89" stroke={ink} strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <path d="M54 84Q60 80 66 84Q60 94 54 84" fill="#a15445" />
    </>
  );
}

function Bear({ coat, cream }: Paint) {
  return (
    <>
      <circle cx="23" cy="33" r="21" fill={coat} />
      <circle cx="97" cy="33" r="21" fill={coat} />
      <circle cx="23" cy="34" r="12" fill="#783f2c" />
      <circle cx="97" cy="34" r="12" fill="#783f2c" />
      <path fill={coat} d="M60 20C96 20 113 48 113 74C113 100 88 111 60 111S7 100 7 74C7 48 24 20 60 20" />
      <path fill="#773e26" d="M27 47Q33 35 43 43Q34 43 27 47M93 47Q87 35 77 43Q86 43 93 47" />
      <Eye x={36} y={60} />
      <Eye x={84} y={60} />
      <ellipse fill={cream} cx="60" cy="83" rx="24" ry="20" />
      <ellipse fill={ink} cx="60" cy="75" rx="12" ry="8" />
      <ellipse fill="#885941" cx="57" cy="72" rx="5" ry="2" />
      <path d="M60 82V87M49 86Q60 98 71 86" stroke={ink} strokeWidth="3.5" strokeLinecap="round" fill="none" />
    </>
  );
}

const portraits = { owl: Owl, fox: Fox, rabbit: Rabbit, bear: Bear };

export function Hero({
  id,
  size,
  interactive = false,
  label,
  onTap,
}: {
  id: HeroId;
  size: number;
  interactive?: boolean;
  label?: string;
  onTap?: () => void;
}) {
  const Portrait = portraits[id];
  const [booped, setBooped] = useState(false);
  const [tipOpen, setTipOpen] = useState(false);
  const tooltipId = useId();
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const svg = (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <Portrait coat={coats[id]} cream="#fff6dc" />
    </svg>
  );

  if (!interactive) return svg;

  return (
    <span className="hero-toy-wrap">
    <button
      type="button"
      className="hero-toy"
      data-booped={booped}
      aria-label={label ?? "Qahramon"}
      aria-describedby={tooltipId}
      onMouseEnter={() => setTipOpen(true)}
      onMouseLeave={() => setTipOpen(false)}
      onFocus={() => setTipOpen(true)}
      onBlur={() => setTipOpen(false)}
      onClick={() => {
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
        setBooped(false);
        rafRef.current = window.requestAnimationFrame(() => {
          rafRef.current = null;
          setBooped(true);
          timerRef.current = window.setTimeout(() => setBooped(false), 220);
        });
        onTap?.();
      }}
    >
      {svg}
    </button>
    <span role="tooltip" id={tooltipId} className="tooltip" hidden={!tipOpen}>
      {label ?? "Qahramon"}
    </span>
    </span>
  );
}

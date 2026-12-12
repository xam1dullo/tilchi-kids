import { useId } from 'react';
import type { HeroId } from './profile';

const coats = {
  owl: ['#cfe757', '#88b937', '#46702c'],
  fox: ['#ffca68', '#ef8132', '#ba4828'],
  rabbit: ['#fff9e5', '#eaccac', '#b88263'],
  bear: ['#e9ae62', '#bf733b', '#783f2c'],
};

const ink = '#362522';

function Eye({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <ellipse rx="8" ry="10" fill={ink} />
      <path d="M-6 4Q0 8 6 4Q0 13-6 4" fill="#aa7044" />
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
      <path d="M30 40Q39 28 47 42Q39 37 30 40M73 42Q81 28 90 40Q81 37 73 42" fill="#476128" />
    </>
  );
}

type Paint = { coat: string; cream: string };

function Fox({ coat, cream }: Paint) {
  return (
    <>
      <path fill={coat} d="M14 57C9 41 6 8 14 7Q22 5 43 26Q60 21 77 26Q98 5 106 7C114 8 111 41 106 57L118 70L107 82L114 81Q92 110 60 110T6 81L13 82L2 70Z" />
      <path fill="#873d2b" d="M21 46Q15 28 18 18Q26 20 35 32M99 46Q105 28 102 18Q94 20 85 32" />
      <path fill={cream} d="M3 70Q28 63 47 77Q60 68 73 77Q92 63 117 70L104 82L112 81Q92 108 60 108T8 81L16 82Z" />
      <path fill="#fff2c7" d="M28 51Q33 39 42 45Q34 46 28 51M92 51Q87 39 78 45Q86 46 92 51" />
      <Eye x={39} y={61} />
      <Eye x={81} y={61} />
      <path d="M51 78C52 73 68 73 69 78Q60 94 51 78" fill={ink} />
      <path d="M49 88Q55 94 60 85Q65 94 71 88" fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" />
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

export function Hero({ id, size }: { id: HeroId; size: number }) {
  const key = useId();
  const Portrait = portraits[id];
  const [light, mid, shadow] = coats[id];
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <radialGradient id={key} cx=".37" cy=".22" r=".8">
          <stop stopColor={light} />
          <stop offset=".7" stopColor={mid} />
          <stop offset="1" stopColor={shadow} />
        </radialGradient>
        <radialGradient id={key + '-cream'} cy=".32" r=".72">
          <stop stopColor="#fffdf0" />
          <stop offset=".72" stopColor="#ffeabf" />
          <stop offset="1" stopColor="#e9b879" />
        </radialGradient>
      </defs>
      <Portrait coat={`url(#${key})`} cream={`url(#${key}-cream)`} />
    </svg>
  );
}

import { useId } from "react";

export function TreasureChest({ open }: { open: boolean }) {
  const id = useId();
  const paint = (name: string) => `url(#${id}-${name})`;
  const sides = ["translate(0 0)", "translate(240 0) scale(-1 1)"];

  return (
    <svg viewBox="0 0 240 200" width="100%" height="100%" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id + "-wood"} x2="0" y2="1">
          <stop stopColor="#f7b750" />
          <stop offset=".34" stopColor="#ffce68" />
          <stop offset=".7" stopColor="#df852c" />
          <stop offset="1" stopColor="#a64a1d" />
        </linearGradient>
        <linearGradient id={id + "-board"} x2="0" y2="1">
          <stop stopColor="#a55220" />
          <stop offset=".25" stopColor="#ef9e39" />
          <stop offset="1" stopColor="#c56824" />
        </linearGradient>
        <linearGradient id={id + "-enamel"} x2="0" y2="1">
          <stop stopColor="#77b679" />
          <stop offset=".25" stopColor="#31825b" />
          <stop offset=".7" stopColor="#226246" />
          <stop offset="1" stopColor="#103f36" />
        </linearGradient>
        <linearGradient id={id + "-brass"} x2=".25" y2="1">
          <stop stopColor="#fff6b9" />
          <stop offset=".42" stopColor="#ffdb67" />
          <stop offset=".75" stopColor="#efa530" />
          <stop offset="1" stopColor="#d17a20" />
        </linearGradient>
        <radialGradient id={id + "-light"}>
          <stop stopColor="#fffde0" />
          <stop offset=".44" stopColor="#ffe375" stopOpacity=".84" />
          <stop offset="1" stopColor="#ffc43b" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id + "-inside"} cy=".92" r=".85">
          <stop stopColor="#e58b35" />
          <stop offset=".6" stopColor="#844321" />
          <stop offset="1" stopColor="#462918" />
        </radialGradient>
      </defs>

      <ellipse cx="120" cy="180" rx="96" ry="8" fill="#53351d" opacity=".17" />
      <rect x="31" y="119" width="178" height="64" rx="12" fill="#743c20" />
      <rect x="32" y="119" width="176" height="58" rx="10" fill={paint("board")} />
      <path d="M33 147H207" stroke="#a95724" strokeWidth="3" />
      <path d="M33 149H207" stroke="#ffbe59" strokeWidth="2" />
      <path d="M72 138Q86 132 96 137M143 158Q165 155 169 159" fill="none"
        stroke="#ffce72" strokeWidth="3" strokeLinecap="round" opacity=".56" />
      <rect x="29" y="168" width="182" height="13" rx="6" fill="#133f32" />
      <rect x="29" y="167" width="182" height="10" rx="5" fill={paint("enamel")} />

      {sides.map((side) => (
        <g key={side} transform={side}>
          <path d="M43 119H69V177H43Z" fill="#733e21" opacity=".45" />
          <rect x="44" y="119" width="23" height="59" rx="4" fill={paint("enamel")} />
          <path d="M46 125V170" stroke="#68a669" strokeWidth="2" />
          <rect x="42" y="165" width="27" height="16" rx="5" fill={paint("brass")} />
          <circle cx="55.5" cy="173" r="3.5" fill="#a75e19" />
          <circle cx="55.5" cy="172" r="2.8" fill="#ffed9e" />
        </g>
      ))}

      <g className="chest-lid">
        {open ? (
          <>
            <path d="M37 99 30 41Q27 15 56 14H184Q213 15 210 41L203 99Z" fill="#173f30" />
            <path d="M40 97 33 39Q32 18 56 18H184Q208 18 207 39L200 97Z" fill={paint("enamel")} />
            <path d="M46 95 41 42Q40 25 58 25H182Q200 25 199 42L194 95Z" fill={paint("brass")} />
            <path d="M51 95 46 43Q45 30 59 30H181Q195 30 194 43L189 95Z" fill={paint("inside")} />
            <path d="M55 87 52 47Q51 36 65 36H175Q189 36 188 47L185 87Z" fill="#703d21" />
            <path d="M56 61H184" stroke="#522e1b" strokeWidth="3" />
            <path d="M56 63H184" stroke="#af622d" strokeWidth="2" />
            {sides.map((side) => (
              <g key={side} transform={side}>
                <rect x="51" y="14" width="22" height="13" rx="4" fill={paint("brass")} />
                <rect x="52" y="86" width="24" height="14" rx="5" fill={paint("brass")} />
                <path d="M56 90H72" stroke="#fff3ba" strokeWidth="2" strokeLinecap="round" />
              </g>
            ))}
          </>
        ) : (
          <>
            <path d="M26 115V101Q26 54 69 54H171Q214 54 214 101V115Z" fill="#754320" />
            <path d="M29 111V101Q29 57 69 57H171Q211 57 211 101V111Z" fill={paint("wood")} />
            <path d="M38 76Q47 65 69 65H171Q193 65 202 76" fill="none"
              stroke="#ffe29a" strokeWidth="4" strokeLinecap="round" />
            <path d="M31 85Q120 81 209 85" stroke="#b76827" strokeWidth="3" fill="none" />
            <path d="M31 87Q120 83 209 87" stroke="#ffd877" strokeWidth="2" fill="none" />
            {sides.map((side) => (
              <g key={side} transform={side}>
                <path d="M41 112Q41 62 64 54H87Q66 65 69 112Z" fill="#174c35" />
                <path d="M44 109Q44 63 64 54H83Q65 69 66 109Z" fill={paint("enamel")} />
                <path d="M49 87Q52 65 66 58" fill="none" stroke="#a6d993" strokeWidth="3" strokeLinecap="round" />
                <circle cx="56" cy="96" r="4" fill="#163f30" />
                <circle cx="56" cy="95" r="3" fill="#ffe39a" />
              </g>
            ))}
          </>
        )}
      </g>

      {open && (
        <>
          <path d="M27 117 38 94H202L213 117Z" fill="#193f32" />
          <path d="M30 116 40 96H200L210 116Z" fill={paint("brass")} />
          <path d="M40 115 48 100H192L200 115Z" fill="#3d2719" />
        </>
      )}

      <g className="chest-shine">
        {open ? (
          <>
            <ellipse cx="120" cy="104" rx="98" ry="92" fill={paint("light")} />
            <path d="M86 115 59 45 114 110 113 27 145 112 184 54 156 116Z" fill="#fff7bd" opacity=".32" />
            <ellipse cx="120" cy="111" rx="68" ry="8" fill="#fff8c5" />
            <path d="M79 39Q80 50 89 51 80 52 79 63 78 52 69 51 78 50 79 39Z
                     M158 55Q160 70 172 71 160 72 158 87 156 72 144 71 156 70 158 55Z"
              fill="#fff9cf" />
            <circle cx="98" cy="77" r="4" fill="#fff3a8" />
            <circle cx="142" cy="43" r="3" fill="#fff3a8" />
          </>
        ) : (
          <path d="M82 73H128" stroke="#ffe9ac" strokeWidth="4" strokeLinecap="round" opacity=".65" />
        )}
      </g>

      <rect x="26" y={open ? 114 : 106} width="188" height={open ? 11 : 19} rx="5" fill="#61371e" />
      <rect x="26" y={open ? 113 : 105} width="188" height={open ? 9 : 16} rx="5" fill={paint("enamel")} />
      <path d={open ? "M31 114H209" : "M31 106H209"} stroke="#ffdf81" strokeWidth="3" strokeLinecap="round" />

      <g className="chest-latch">
        <g transform={open ? "translate(120 140)" : "translate(120 119)"}>
          <rect x="-11" y={open ? -25 : -19} width="22" height="33" rx="4" fill="#154d38" />
          <path d="M0-10C-18-21-25-3-16 12Q-10 22 0 18Q10 22 16 12C25-3 18-21 0-10Z" fill="#6b411e" />
          <path d="M0-13C-18-24-25-6-16 9Q-10 19 0 15Q10 19 16 9C25-6 18-24 0-13Z" fill={paint("brass")} />
          <path d="M-13-5Q-11-12-6-10" fill="none" stroke="#fff7d0" strokeWidth="3" strokeLinecap="round" />
          <path d="M-1-13Q0-25 14-24Q13-13-1-13Z" fill="#9fd575" stroke="#164831" strokeWidth="2" />
          <path d="M-2 2A5 5 0 1 1 2 2L4 9H-4Z" fill="#164831" />
        </g>
      </g>
    </svg>
  );
}

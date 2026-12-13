import { useId, type ReactNode } from "react";

const ink = "#32291f";
const cream = "#fff8e9";

function Eye({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <ellipse fill={ink} cx={x} cy={y} rx="4" ry="5" />
      <circle fill="white" cx={x - 1} cy={y - 2} r="1.5" />
    </g>
  );
}

function Face({ gap = 17, y = 51 }: { gap?: number; y?: number }) {
  return <><Eye x={50 - gap} y={y} /><Eye x={50 + gap} y={y} /></>;
}

function Muzzle({ y = 63 }: { y?: number }) {
  return (
    <g transform={`translate(50 ${y})`}>
      <ellipse fill={cream} rx="16" ry="12" />
      <path d="M-6-3Q-7-7 0-7T6-3Q0 6-6-3" fill={ink} />
      <path d="M-7 4Q-2 7 0 1Q2 7 7 4" stroke={ink} strokeWidth="2.2" strokeLinecap="round" fill="none" />
    </g>
  );
}

function Mirror({ children }: { children: ReactNode }) {
  return <>{children}<g transform="translate(100) scale(-1 1)">{children}</g></>;
}

// Filled cutouts share a light source. Silhouettes stay readable at 32 px.
type Cutout = {
  body: string;
  accent: string;
  draw: (body: string, accent: string) => ReactNode;
};

const pictures = new Map<string, Cutout>([
  ["🐱", {
    body: "#f6a238", accent: "#ce6125",
    draw: (body, accent) => <>
      <path fill={body} d="M14 47Q8 2 22 12L39 24Q50 21 61 24L78 12Q92 2 86 47C100 104 0 104 14 47" />
      <Mirror>
        <path fill={accent} d="M20 36L19 18L32 28Z M12 53L26 57L13 60Z M14 64L27 66L18 71Z" />
        <path fill={accent} d="M38 24L45 23L43 36Z" />
      </Mirror>
      <Face /><Muzzle />
    </>,
  }],
  ["🐶", {
    body: "#f2c890", accent: "#945430",
    draw: (body, accent) => <>
      <ellipse cx="50" cy="52" rx="34" ry="35" fill={body}/>
      <Mirror>
        <path d="M32 21Q22 11 12 30C-5 63 10 77 20 62L30 34Z" fill={accent}/>
      </Mirror>
      <ellipse cx="67" cy="47" rx="12" ry="15" fill={accent} />
      <path fill="#e77966" d="M44 67H56V76C55 85 45 85 44 76Z"/>
      <Face gap={15} y={48} /><Muzzle y={60} />
    </>,
  }],
  ["🐦", {
    body: "#429fd9", accent: "#245ca1",
    draw: (body, accent) => <>
      <path fill={accent} d="M64 55Q99 25 96 41L89 52Q101 54 91 63L65 74Z" />
      <path fill={body} d="M14 47C14 4 70 11 69 43L83 64C63 105 8 88 14 47"/>
      <path fill={cream} d="M15 59Q33 46 59 83Q25 94 15 59"/>
      <path fill={accent} d="M42 53Q51 39 75 62Q45 79 42 53"/>
      <path fill="#f7a22a" d="M17 39L3 47L17 51Z"/>
      <Eye x={32} y={36} />
    </>,
  }],
  ["🐟", {
    body: "#278ce5", accent: "#174ba2",
    draw: (body, accent) => <>
      <path fill={accent} d="M64 50Q99 12 95 29L90 50L95 71Q99 88 64 50 M28 32Q45 4 60 20L60 36Z M35 68Q55 97 60 64Z"/>
      <path fill={body} d="M6 50C12 20 56 13 80 50C60 87 12 81 6 50"/>
      <path fill={accent} d="M40 50Q50 44 61 56Q37 68 40 50"/>
      <Eye x={25} y={43} />
      <path fill="none" stroke={ink} strokeWidth="2.4" strokeLinecap="round" d="M11 56Q17 59 21 54"/>
    </>,
  }],
  ["🦁", {
    body: "#ffc352", accent: "#be5724",
    draw: (body, accent) => <>
      <g fill={accent}>
        <circle cx="50" cy="50" r="42"/>
        {Array.from({length: 10}, (_, i) => <circle key={i} cx="50" cy="18" r="15" transform={`rotate(${36*i} 50 50)`}/>)}
      </g>
      <Mirror><circle fill={body} cx="28" cy="32" r="10" /></Mirror>
      <ellipse fill={body} cx="50" cy="51" rx="30" ry="29"/>
      <Face y={47} gap={14}/><Muzzle y={60}/>
    </>,
  }],
  ["🐰", {
    body: "#f5eada", accent: "#e99986",
    draw: (body, accent) => <>
      <Mirror>
        <g transform="rotate(-12 34 45)">
          <ellipse fill={body} cx="34" cy="30" rx="11" ry="28"/>
          <ellipse fill={accent} cx="34" cy="30" rx="5" ry="19"/>
        </g>
      </Mirror>
      <ellipse fill={body} cx="50" cy="64" rx="35" ry="29"/>
      <Face y={61} gap={15}/>
      <path fill={accent} d="M44 67Q50 64 56 67Q50 78 44 67"/>
      <path fill="none" stroke={ink} strokeWidth="2" d="M42 76Q47 80 50 73Q53 80 58 76"/>
    </>,
  }],
  ["🐘", {
    body: "#93acba", accent: "#597989",
    draw: (body, accent) => <>
      <Mirror>
        <ellipse fill={body} cx="22" cy="48" rx="20" ry="30"/>
        <ellipse fill={accent} cx="20" cy="48" rx="12" ry="21"/>
      </Mirror>
      <ellipse fill={body} cx="50" cy="44" rx="29" ry="33"/>
      <Mirror><path fill={cream} d="M32 62Q29 83 45 66Z"/></Mirror>
      <path fill={body} d="M39 59C37 105 78 101 73 78Q69 73 64 78Q55 93 60 58Z"/>
      <path fill={accent} d="M44 68Q50 65 56 68Q50 71 44 68M46 75Q51 72 56 75Q51 78 46 75"/>
      <Face y={49} gap={15}/>
    </>,
  }],
  ["🦆", {
    body: "#358558", accent: "#be783d",
    draw: (body, accent) => <>
      <path fill={accent} d="M18 53Q59 60 94 45C94 98 10 102 18 53Z"/>
      <path fill={cream} d="M19 52L51 47L54 56Q35 70 19 60Z"/>
      <circle fill={body} cx="34" cy="34" r="24"/>
      <path fill="#ffc332" d="M20 39Q11 44 3 41C-1 56 21 54 25 47Z"/>
      <path fill={body} d="M44 67Q49 54 79 64Q53 86 44 67"/>
      <Eye x={28} y={31}/>
    </>,
  }],
  ["🐴", {
    body: "#b96a3b", accent: "#64331f",
    draw: (body, accent) => <>
      <Mirror><path fill={body} d="M22 43Q10 0 22 8L41 26Z"/></Mirror>
      <path fill={accent} d="M44 16Q90 13 87 82L58 77Z"/>
      <path fill={body} d="M26 74C23 55 8 18 50 18C92 18 77 55 74 74Z"/>
      <path fill={cream} d="M40 29Q50 57 43 70H56Q50 55 61 27Z"/>
      <path fill={accent} d="M74 27Q63 2 38 14Q25 17 23 38Q35 36 49 28L44 36Q54 36 65 26Z"/>
      <ellipse fill="#f1c2a2" cx="50" cy="75" rx="26" ry="17"/>
      <Mirror><ellipse fill={accent} cx="38" cy="73" rx="3" ry="4"/></Mirror>
      <Face y={48} gap={16}/>
    </>,
  }],
  ["🐄", {
    body: "#fff5df", accent: "#564237",
    draw: (body, accent) => <>
      <Mirror>
        <path fill={accent} d="M26 30Q4 18 2 28Q6 47 25 42Z"/>
        <path fill="#bf8646" d="M20 9Q35 24 43 23L25 34Q15 26 20 9"/>
      </Mirror>
      <ellipse fill={body} cx="50" cy="51" rx="33" ry="35"/>
      <path fill={accent} d="M17 49Q23 13 45 17Q50 32 34 37Q23 40 17 49"/>
      <ellipse fill="#eea397" cx="50" cy="72" rx="29" ry="18"/>
      <Mirror><ellipse fill={accent} cx="39" cy="69" rx="3" ry="4"/></Mirror>
      <Face y={47} gap={15}/>
    </>,
  }],
  ["🐻", {
    body: "#ad6940", accent: "#60351e",
    draw: (body, accent) => <>
      <Mirror>
        <circle fill={body} cx="24" cy="27" r="15"/>
        <circle fill={accent} cx="24" cy="27" r="8"/>
      </Mirror>
      <ellipse fill={body} cx="50" cy="54" rx="37" ry="35"/>
      <Face gap={16}/><Muzzle y={64}/>
    </>,
  }],
  ["🐸", {
    body: "#8abd45", accent: "#438134",
    draw: (body, accent) => <>
      <Mirror><circle cx="30" cy="36" r="19" fill={body}/></Mirror>
      <ellipse fill={body} cx="50" cy="58" rx="43" ry="29"/>
      <Mirror>
        <circle cx="30" cy="36" r="12" fill={cream}/>
        <ellipse cx="21" cy="58" rx="6" ry="4" fill={accent}/>
      </Mirror>
      <Face y={37} gap={19}/>
      <path fill={ink} d="M29 59Q50 70 71 59Q50 86 29 59"/>
    </>,
  }],
  ["🐤", {
    body: "#ffdb20", accent: "#f68419",
    draw: (body, accent) => <>
      <Mirror><path fill={accent} d="M34 80L24 92H39V80Z" /></Mirror>
      <path fill={body} d="M43 21Q30 6 45 9L53 17Q70 5 62 23C95 38 90 87 50 87C4 87 11 25 43 21Z"/>
      <Face y={47} gap={14} />
      <path fill={accent} d="M40 54L50 48L60 54L50 62Z"/>
    </>,
  }],
  ["🦋", {
    body: "#218bff", accent: "#123480",
    draw: (body, accent) => <>
      <Mirror>
        <path fill={body} d="M50 48C24 4-13 2 14 48Q16 53 27 55C5 81 36 100 50 61Z"/>
        <ellipse fill="#a2e0ff" cx="26" cy="37" rx="7" ry="10" transform="rotate(-40 26 37)"/>
        <circle fill={accent} cx="32" cy="68" r="6"/>
        <path fill="none" stroke={ink} strokeWidth="3" strokeLinecap="round" d="M50 42Q49 28 41 26"/>
      </Mirror>
      <ellipse fill={ink} cx="50" cy="54" rx="5" ry="20"/>
    </>,
  }],
  ["☀", {
    body: "#ffdc1d", accent: "#ffbc0d",
    draw: (body, accent) => <>
      {Array.from({ length: 12 }, (_, i) => <ellipse key={i} fill={accent} cx="50" cy="10" rx="4" ry="8" transform={`rotate(${30*i} 50 50)`}/>)}
      <circle fill={body} cx="50" cy="50" r="29" />
    </>,
  }],
  ["🌹", {
    body: "#ee2325", accent: "#498b41",
    draw: (body, accent) => <>
      <path fill={accent} d="M47 48H53V70Q60 55 80 59Q75 78 53 76V94H47V84Q23 84 19 65Q40 62 47 79Z"/>
      <path fill={body} d="M15 22C37 13 36 35 53 27Q70 16 84 20C85 81 12 75 15 22Z"/>
      <path fill="#af151d" d="M25 23C22 2 77 0 74 21Q51 38 25 23Z"/>
      <path fill={body} d="M38 20C31 5 73 12 61 22Q57 17 48 23Z M31 43Q60 14 83 21Q43 36 40 58Z" />
    </>,
  }],
  ["🍐", {
    body: "#a7c936", accent: "#47762e",
    draw: (body, accent) => <>
      <path fill={accent} d="M45 29Q45 0 78 8Q76 22 54 19L52 29Z"/>
      <path fill={body} d="M37 29C41 13 60 16 63 30C67 47 83 49 83 69C83 102 17 102 17 68C17 49 33 43 37 29Z"/>
      <ellipse fill={cream} opacity=".6" cx="32" cy="58" rx="4" ry="8" transform="rotate(30 32 58)"/>
    </>,
  }],
  ["🍑", {
    body: "#ff9866", accent: "#4b8b35",
    draw: (body, accent) => <>
      <path fill={accent} d="M47 30Q31 16 19 15Q33 5 51 22Q61 2 81 8Q72 26 53 25Z"/>
      <path fill={body} d="M50 25C91 6 111 67 50 93C-12 70 10 3 50 25Z"/>
      <path fill="#dc5b40" d="M48 24Q75 50 51 84Q69 47 42 22Z"/>
      <ellipse fill={cream} opacity=".6" cx="27" cy="40" rx="4" ry="8" transform="rotate(38 27 40)"/>
    </>,
  }],
  ["🍉", {
    body: "#f4453f", accent: "#459237",
    draw: (body, accent) => <>
      <g transform="rotate(-16 50 50)">
        <path fill={accent} d="M3 34H97A47 47 0 0 1 3 34"/>
        <path fill={cream} d="M10 34H90A40 40 0 0 1 10 34"/>
        <path fill={body} d="M15 34H85A35 35 0 0 1 15 34"/>
        <Mirror>
          <ellipse fill={ink} cx="31" cy="45" rx="2" ry="4"/>
          <ellipse fill={ink} cx="40" cy="57" rx="2" ry="4"/>
        </Mirror>
        <ellipse fill={ink} cx="50" cy="44" rx="2" ry="4"/>
      </g>
    </>,
  }],
  ["🍏", {
    body: "#82be2e", accent: "#386626",
    draw: (body, accent) => <>
      <path fill={accent} d="M51 34Q47 13 27 11Q48 5 52 20Q60 3 79 7Q69 26 55 23V35Z"/>
      <path fill={body} d="M50 31C8 7-5 94 43 91Q50 88 57 91C105 94 92 7 50 31Z"/>
      <ellipse fill={cream} opacity=".6" cx="29" cy="44" rx="4" ry="8" transform="rotate(26 29 44)"/>
    </>,
  }],
]);

function Beads({ count, fill }: { count: number; fill: string }) {
  const size = count <= 3 ? 28 : count <= 6 ? 23 : 19;
  const columns = count <= 3 ? count : Math.ceil(count / 2);
  return <>
    {Array.from({ length: count }, (_, i) => (
      <circle key={i} fill={fill}
        cx={50 + (i % columns - (columns - 1) / 2) * size}
        cy={count <= 3 ? 50 : i < columns ? 35 : 65}
        r={size * .42}
      />
    ))}
  </>;
}

export function LearningArt({ visual, alt, pigment }: { visual: string; alt: string; pigment?: string }) {
  const id = useId();
  const key = visual.replaceAll("\uFE0F", "");
  const picture = pictures.get(key);
  const count = key === "🔟" ? 10 : /^[1-9]\u20E3$/u.test(key) ? Number(key[0]) : 0;
  const label = alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true };
  if (!picture && !count && !pigment) return <span {...label}>{visual}</span>;
  const fill = `url(#${id})`;
  const paint = pigment ?? picture?.body ?? "#4e843b";
  const tone = (amount: number) => {
    return "#" + [1, 3, 5].map(offset => {
      const value = Number.parseInt(paint.slice(offset, offset + 2), 16);
      const shade = amount > 0 ? value + (255 - value) * amount : value * (1 + amount);
      return Math.round(shade).toString(16).padStart(2, "0");
    }).join("");
  };
  return (
    <svg className="fruit-art" viewBox="0 0 100 100" {...label}>
      <defs>
        <radialGradient id={id} cx="35%" cy="28%" r="78%">
          <stop stopColor={tone(pigment ? .04 : .25)} />
          <stop offset=".55" stopColor={paint} />
          <stop offset="1" stopColor={tone(-.22)} />
        </radialGradient>
      </defs>
      {picture ? picture.draw(fill, picture.accent) : count ? <Beads count={count} fill={fill}/> : (
        <g fill={fill}>
          <path d="M14 38C18 14 56 4 77 20C99 35 90 65 74 80C56 96 28 86 16 68C10 59 10 50 14 38Z" />
          <path d="M8 54C0 16 47 5 62 9C25 10 12 32 8 54ZM35 86C60 102 91 77 92 53C86 76 66 91 35 86Z" opacity=".65" />
        </g>
      )}
    </svg>
  );
}

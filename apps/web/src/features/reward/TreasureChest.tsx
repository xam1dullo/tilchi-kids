export function TreasureChest({ open }: { open: boolean }) {
  const sides = ["translate(0 0)", "translate(240 0) scale(-1 1)"];
  return (
    <svg viewBox="0 0 240 200" width="100%" height="100%" aria-hidden="true" focusable="false"
      fill="var(--brand)" color="var(--accent)">
      <ellipse cx="120" cy="183" rx="100" ry="8" opacity=".15" />
      <g className="chest-lid">
        {open ? (
          <>
            <path d="M36 103 28 44Q25 14 56 14H184Q215 14 212 44L204 103Z" />
            <path d="M46 96 40 45Q38 26 57 26H183Q202 26 200 45L194 96Z" fill="var(--action-ink)" />
            <path d="M26 117 36 94H204L214 117Z" fill="currentColor" />
            <path d="M40 115 46 100H194L200 115Z" fill="var(--action-ink)" />
          </>
        ) : (
          <>
            <path d="M24 115V94Q24 51 67 51H173Q216 51 216 94V115Z" />
            <path d="M46 69Q54 61 70 61H170Q186 61 194 69" fill="none" stroke="var(--white)"
              strokeOpacity=".45" strokeWidth="6" strokeLinecap="round" />
            {sides.map(side => <path key={side} transform={side} d="M42 111Q42 63 62 51H85Q64 66 65 111Z" fill="currentColor" />)}
          </>
        )}
      </g>
      <g className="chest-shine">
        {open && <>
          <path d="M77 116 57 42 109 105 120 30 131 105 183 42 163 116Z" fill="currentColor" />
          <ellipse cx="120" cy="113" rx="72" ry="6" fill="var(--white)" />
        </>}
      </g>
      <rect x="29" y="115" width="182" height="68" rx="16" fill="var(--action-ink)" />
      <rect x="29" y="114" width="182" height="61" rx="14" />
      {sides.map(side => (
        <g key={side} transform={side}>
          <rect x="44" y="115" width="21" height="68" rx="5" fill="currentColor" />
          <circle cx="54.5" cy="168" r="4" fill="var(--action-ink)" />
          <path d="M75 129H99V151H94Q87 151 86 144Q75 144 75 129Z" fill="var(--white)" />
        </g>
      ))}
      <rect x="24" y={open ? 114 : 105} width="192" height={open ? 10 : 15} rx="5" fill="var(--action-ink)" />
      <g className="chest-latch">
        <g transform={open ? "translate(120 139)" : "translate(120 121)"}>
          <circle r="28" fill="var(--action-ink)" />
          <circle r="24" fill="currentColor" />
          <path d="M0-15 5-5 16-4 8 4 10 15 0 10-10 15-8 4-16-4-5-5Z" fill="var(--action-ink)" />
        </g>
      </g>
    </svg>
  );
}

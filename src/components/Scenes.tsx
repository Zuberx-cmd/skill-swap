export function SwapScene() {
  return (
    <svg viewBox="0 0 420 330" width="100%" role="img" aria-label="Two people swapping guitar and coding skills">
      <ellipse cx="215" cy="215" rx="200" ry="105" fill="var(--soft)" />
      <circle cx="150" cy="58" r="32" fill="#F9A94B" />
      <path d="M142 82l18-34" stroke="#C4610C" strokeWidth="7" strokeLinecap="round" />
      <ellipse cx="141" cy="76" rx="12" ry="9" fill="#E8841E" />
      <circle cx="262" cy="92" r="26" fill="#BCE0F7" />
      <text x="262" y="99" textAnchor="middle" fontSize="19" fontWeight="700" fill="#1F3D8A" fontFamily="Inter,sans-serif">&lt;/&gt;</text>
      <path d="M185 52q50-20 74 14" fill="none" stroke="#1F3D8A" strokeWidth="3" strokeLinecap="round" />
      <path d="M252 62l7 6-10 3" fill="none" stroke="#1F3D8A" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="128" cy="168" rx="40" ry="42" fill="#1B1F3B" />
      <circle cx="130" cy="170" r="30" fill="#F2B98F" />
      <path d="M100 160q4-30 32-28t28 28q-30-12-60 0z" fill="#1B1F3B" />
      <path d="M70 320q4-92 60-98t62 98z" fill="#F59E3F" />
      <ellipse cx="150" cy="282" rx="52" ry="36" fill="#E8841E" transform="rotate(-22 150 282)" />
      <circle cx="148" cy="282" r="9" fill="#7A3B08" />
      <rect x="170" y="238" width="96" height="9" rx="4" fill="#7A3B08" transform="rotate(-22 170 238)" />
      <circle cx="305" cy="170" r="30" fill="#B9784F" />
      <path d="M275 163q2-28 30-28t30 28q-28-10-60 0z" fill="#1B1F3B" />
      <circle cx="295" cy="172" r="9" fill="none" stroke="#1B1F3B" strokeWidth="3" />
      <circle cx="318" cy="172" r="9" fill="none" stroke="#1B1F3B" strokeWidth="3" />
      <path d="M250 320q4-90 56-96t58 96z" fill="#1F3D8A" />
      <rect x="268" y="262" width="92" height="56" rx="6" fill="#CFE6FA" stroke="#111C4A" strokeWidth="4" />
      <text x="314" y="298" textAnchor="middle" fontSize="17" fontWeight="700" fill="#1F3D8A" fontFamily="Inter,sans-serif">&lt;/&gt;</text>
    </svg>
  )
}

function Person({ x, y, skin, hair, shirt, label, tone }: { x: number; y: number; skin: string; hair: string; shirt: string; label: string; tone: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect x="-34" y="-96" width="68" height="26" rx="13" fill={tone} />
      <text x="0" y="-78" textAnchor="middle" fontSize="12" fontWeight="700" fill="#111C4A" fontFamily="Inter,sans-serif">{label}</text>
      <path d="M-38 52q2-48 38-48t38 48z" fill={shirt} />
      <circle cx="0" cy="-18" r="26" fill={skin} />
      <path d="M-27 -22q0-28 27-28t27 28q-14-12-27-12t-27 12z" fill={hair} />
    </g>
  )
}

export function JoinScene() {
  return (
    <svg viewBox="0 0 440 340" width="100%" role="img" aria-label="Three members connected by skills they trade">
      <ellipse cx="220" cy="190" rx="205" ry="135" fill="rgb(255 255 255 / 7%)" />
      <g fill="none" stroke="#F5A04A" strokeWidth="2.5" strokeDasharray="5 6" strokeLinecap="round">
        <path d="M120 190Q150 130 190 128" />
        <path d="M320 190Q290 130 250 128" />
        <path d="M150 270Q220 310 290 270" />
      </g>
      <circle cx="220" cy="128" r="30" fill="#F28C28" />
      <text x="220" y="138" textAnchor="middle" fontSize="28" fontWeight="800" fill="#1A1000" fontFamily="Inter,sans-serif">⇄</text>
      <Person x={96} y={196} skin="#F2B98F" hair="#1B1F3B" shirt="#F59E3F" label="Figma" tone="#FDE9D2" />
      <Person x={344} y={196} skin="#B9784F" hair="#1B1F3B" shirt="#4F8FD6" label="Guitar" tone="#DDF0FB" />
      <Person x={220} y={296} skin="#8D5A3B" hair="#2B1B12" shirt="#2F8F6B" label="Spanish" tone="#E4F3E8" />
      <g fill="#F5A04A">
        <circle cx="52" cy="60" r="4" />
        <circle cx="388" cy="52" r="3" />
        <circle cx="220" cy="38" r="3.5" />
      </g>
    </svg>
  )
}

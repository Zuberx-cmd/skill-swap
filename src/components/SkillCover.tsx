const THEMES: Record<string, { bg: string; fg: string; accent: string }> = {
  photo: { bg: '#FDE9D2', fg: '#A84F00', accent: '#F28C28' },
  code: { bg: '#DDF0FB', fg: '#1B2A6B', accent: '#4F8FD6' },
  design: { bg: '#E7E4FB', fg: '#4338CA', accent: '#8B7CF0' },
  food: { bg: '#FBEBD0', fg: '#9A5B0B', accent: '#E3A13B' },
  lang: { bg: '#FBE1E6', fg: '#BE123C', accent: '#F0708C' },
  audio: { bg: '#E4EEE0', fg: '#2F6B3F', accent: '#5FAE72' },
  other: { bg: '#E3EAF3', fg: '#1B2A6B', accent: '#F28C28' },
}

function coverKind(skill: string) {
  const v = skill.toLowerCase()
  if (/photo|camera|film|portrait|video/.test(v)) return 'photo'
  if (/javascript|web|code|react|python|program|develop/.test(v)) return 'code'
  if (/figma|design|product|ui|ux|draw|illustr/.test(v)) return 'design'
  if (/bread|sourdough|cook|bak|food|chef/.test(v)) return 'food'
  if (/spanish|french|hindi|language|english|german/.test(v)) return 'lang'
  if (/podcast|audio|sound|music|guitar|piano|sing/.test(v)) return 'audio'
  return 'other'
}

function Motif({ kind, fg, accent }: { kind: string; fg: string; accent: string }) {
  switch (kind) {
    case 'photo':
      return (
        <g transform="translate(205 34)">
          <rect width="96" height="66" rx="12" fill={fg} />
          <rect x="30" y="-9" width="34" height="14" rx="5" fill={fg} />
          <circle cx="48" cy="35" r="21" fill="#fff" />
          <circle cx="48" cy="35" r="14" fill={accent} />
          <circle cx="42" cy="29" r="4" fill="#fff" opacity=".7" />
        </g>
      )
    case 'code':
      return (
        <g transform="translate(200 30)">
          <rect width="110" height="76" rx="10" fill="#fff" stroke={fg} strokeWidth="3" />
          <rect width="110" height="16" rx="10" fill={fg} />
          <text x="55" y="52" textAnchor="middle" fontSize="26" fontWeight="800" fill={fg} fontFamily="Inter,sans-serif">&lt;/&gt;</text>
          <circle cx="12" cy="8" r="2.5" fill="#fff" />
          <circle cx="21" cy="8" r="2.5" fill={accent} />
        </g>
      )
    case 'design':
      return (
        <g transform="translate(208 28)">
          <circle cx="30" cy="38" r="26" fill={accent} />
          <rect x="34" y="14" width="56" height="56" rx="12" fill={fg} />
          <path d="M62 30l16 28H46z" fill="#fff" opacity=".9" />
        </g>
      )
    case 'food':
      return (
        <g transform="translate(200 40)">
          <ellipse cx="55" cy="44" rx="52" ry="30" fill={accent} />
          <path d="M18 40q37-44 74 0" fill={fg} opacity=".25" />
          <path d="M34 30l12 14M54 24l12 16M74 30l10 14" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
        </g>
      )
    case 'lang':
      return (
        <g transform="translate(200 32)">
          <path d="M0 10a10 10 0 0110-10h62a10 10 0 0110 10v40a10 10 0 01-10 10H30L12 76V60A10 10 0 010 50z" fill={fg} />
          <path d="M60 36a10 10 0 0110-10h30a10 10 0 0110 10v26a10 10 0 01-10 10h-4v14l-14-14H70a10 10 0 01-10-10z" fill={accent} transform="translate(0 6)" />
          <text x="41" y="40" textAnchor="middle" fontSize="22" fontWeight="800" fill="#fff" fontFamily="Inter,sans-serif">Aa</text>
        </g>
      )
    case 'audio':
      return (
        <g transform="translate(212 28)">
          <rect x="28" width="40" height="64" rx="20" fill={fg} />
          <path d="M12 44a36 36 0 0072 0" fill="none" stroke={accent} strokeWidth="6" strokeLinecap="round" />
          <path d="M48 80v16M34 96h28" stroke={accent} strokeWidth="6" strokeLinecap="round" />
        </g>
      )
    default:
      return (
        <g transform="translate(206 34)">
          <circle cx="26" cy="36" r="26" fill={fg} />
          <circle cx="72" cy="36" r="26" fill={accent} opacity=".9" />
          <path d="M40 24h28l-8-8m8 8l-8 8M62 50H34l8 8m-8-8l8-8" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )
  }
}

export function SkillCover({ skill }: { skill: string }) {
  const kind = coverKind(skill)
  const t = THEMES[kind]
  return (
    <div className="card-cover" style={{ background: t.bg }} aria-hidden="true">
      <svg viewBox="0 0 340 130" preserveAspectRatio="xMaxYMid meet" width="100%" height="100%">
        <circle cx="52" cy="112" r="64" fill={t.accent} opacity=".16" />
        <circle cx="300" cy="10" r="52" fill={t.fg} opacity=".08" />
        <path d="M0 98q80-34 170-6t170-14v52H0z" fill={t.fg} opacity=".07" />
        <Motif kind={kind} fg={t.fg} accent={t.accent} />
        <g fill={t.fg} opacity=".25">
          <circle cx="40" cy="30" r="3" />
          <circle cx="62" cy="48" r="2" />
          <circle cx="170" cy="22" r="2.5" />
        </g>
      </svg>
    </div>
  )
}

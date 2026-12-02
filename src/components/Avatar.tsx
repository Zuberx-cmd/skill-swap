import type { SkillProfile } from '../types'

const SKIN = ['#F2B98F', '#B9784F', '#8D5A3B', '#E9B48C', '#D69A6E']
const HAIR = ['#1B1F3B', '#2B1B12', '#4A2C1A', '#1B1F3B', '#6B3E21']
const SHIRT = ['#ff8fc4', '#1F3D8A', '#2F8F6B', '#be185d', '#5B5BD6', '#0F766E']

function hash(text: string) {
  let h = 0
  for (let i = 0; i < text.length; i += 1) h = (h * 31 + text.charCodeAt(i)) >>> 0
  return h
}

export function Avatar({
  person,
  size = 'md',
}: {
  person: Pick<SkillProfile, 'name'>
  size?: 'sm' | 'md' | 'lg'
}) {
  const h = hash(person.name || 'member')
  const skin = SKIN[h % SKIN.length]
  const hair = HAIR[(h >> 3) % HAIR.length]
  const shirt = SHIRT[(h >> 5) % SHIRT.length]
  const style = (h >> 7) % 3
  const glasses = (h >> 9) % 4 === 0

  return (
    <span className={`avatar avatar-${size}`} aria-hidden="true">
      <svg viewBox="0 0 40 40" width="100%" height="100%">
        <circle cx="20" cy="20" r="20" fill="var(--soft)" />
        <path d="M7 40q2-13 13-13t13 13z" fill={shirt} />
        {style === 1 && <ellipse cx="20" cy="16" rx="9" ry="9.5" fill={hair} />}
        <circle cx="20" cy="17" r="6.4" fill={skin} />
        {style === 2 ? (
          <path d="M13 16q1-9 7-9t7 9q-3-5-7-5t-7 5z" fill={hair} />
        ) : (
          <path d="M13.4 15.5q.4-8.5 6.6-8.5t6.6 8.5q-3.2-3-6.6-3t-6.6 3z" fill={hair} />
        )}
        {glasses && (
          <g fill="none" stroke={hair} strokeWidth="1.2">
            <circle cx="17.3" cy="17.4" r="2.1" />
            <circle cx="22.7" cy="17.4" r="2.1" />
          </g>
        )}
      </svg>
    </span>
  )
}

function skillCategory(skill: string): { label: string; color: string; bg: string } {
  const value = skill.toLowerCase()
  if (value.includes('photo') || value.includes('camera') || value.includes('film')) {
    return { label: 'Photography & Visual', color: '#0f766e', bg: '#f0fdfa' }
  }
  if (value.includes('javascript') || value.includes('web') || value.includes('code') || value.includes('react')) {
    return { label: 'Engineering & Code', color: '#1d4ed8', bg: '#eff6ff' }
  }
  if (value.includes('figma') || value.includes('design') || value.includes('product')) {
    return { label: 'Product & Design', color: '#4338ca', bg: '#eef2ff' }
  }
  if (value.includes('bread') || value.includes('sourdough') || value.includes('cook') || value.includes('bak')) {
    return { label: 'Culinary Craft', color: '#b45309', bg: '#fffbeb' }
  }
  if (value.includes('spanish') || value.includes('french') || value.includes('language')) {
    return { label: 'Languages', color: '#be123c', bg: '#fff1f2' }
  }
  if (value.includes('podcast') || value.includes('audio') || value.includes('sound') || value.includes('music')) {
    return { label: 'Audio & Media', color: '#6d28d9', bg: '#f5f3ff' }
  }
  return { label: 'Skill Exchange', color: '#0f172a', bg: '#f1f5f9' }
}

export function SkillCategoryTag({ skill }: { skill: string }) {
  const cat = skillCategory(skill)
  return (
    <span
      className="category-pill"
      style={{ color: cat.color, backgroundColor: cat.bg }}
    >
      {cat.label}
    </span>
  )
}

export function ListingArtwork({ skill }: { skill: string }) {
  const cat = skillCategory(skill)
  return (
    <div className="detail-banner-art" style={{ background: cat.bg }}>
      <svg viewBox="0 0 600 180" className="detail-banner-svg" aria-hidden="true">
        <circle cx="510" cy="40" r="95" fill={cat.color} fillOpacity="0.09" />
        <circle cx="90" cy="150" r="70" fill={cat.color} fillOpacity="0.07" />
        <path
          d="M0 135 Q 180 75 340 125 T 600 95"
          fill="none"
          stroke={cat.color}
          strokeOpacity="0.16"
          strokeWidth="2"
        />
      </svg>
    </div>
  )
}

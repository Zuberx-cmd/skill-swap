import type { Theme } from '../hooks'

export function ThemeToggle({ theme, onChange }: { theme: Theme; onChange: (next: Theme) => void }) {
  return (
    <span className="tg" role="group" aria-label="Colour theme">
      <button type="button" className={theme === 'light' ? 'on' : ''} aria-pressed={theme === 'light'} onClick={() => onChange('light')}>
        Light
      </button>
      <button type="button" className={theme === 'dark' ? 'on' : ''} aria-pressed={theme === 'dark'} onClick={() => onChange('dark')}>
        Dark
      </button>
    </span>
  )
}

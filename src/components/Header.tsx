import type { Theme } from '../hooks'
import type { SkillProfile, View } from '../types'
import { Avatar } from './Avatar'
import { PlusIcon } from './Icons'
import { ThemeToggle } from './ThemeToggle'

const paths: Record<string, string> = {
  browse: 'M3 11l9-7 9 7v9H3z',
  offers: 'M4 5h16v11H9l-5 4z',
  listings: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  profile: 'M3 7h18v12H3zM16 13h3',
}

function NavGlyph({ id }: { id: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[id]} />
    </svg>
  )
}

export function Header({
  view,
  onNavigate,
  user,
  demoMode,
  apiOnline,
  needsReplyCount,
  theme,
  onTheme,
  onOpenListingDialog,
  onSignOut,
}: {
  view: View
  onNavigate: (next: View) => void
  user: SkillProfile
  demoMode: boolean
  apiOnline: boolean | null
  needsReplyCount: number
  theme: Theme
  onTheme: (next: Theme) => void
  onOpenListingDialog: () => void
  onSignOut: () => void
}) {
  const navItems: { id: 'browse' | 'offers' | 'listings' | 'profile'; label: string; badge?: number }[] = [
    { id: 'browse', label: 'Explore' },
    { id: 'offers', label: 'Deal room', badge: needsReplyCount },
    { id: 'listings', label: 'My listings' },
    { id: 'profile', label: 'Wallet & profile' },
  ]

  return (
    <aside className="side">
      <button className="lg lg-btn" onClick={() => onNavigate('landing')} aria-label="Swapmeet home">
        <span className="lm">⇄</span>swapmeet
      </button>

      <nav className="side-nav" aria-label="Main navigation">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className={view === item.id ? 'ni on' : 'ni'}
            onClick={() => onNavigate(item.id)}
          >
            <NavGlyph id={item.id} />
            <span>{item.label}</span>
            {Boolean(item.badge && item.badge > 0) && <span className="ni-badge">{item.badge}</span>}
          </button>
        ))}
      </nav>

      <button type="button" className="btn btn-blue side-cta" onClick={onOpenListingDialog}>
        <PlusIcon size={15} />
        <span>New listing</span>
      </button>

      <span className="side-spacer" />

      {demoMode && (
        <span
          className={`env-chip ${apiOnline === false ? 'offline' : 'demo'}`}
          title={apiOnline === false ? 'API offline — using local sandbox' : 'Demo preview active'}
        >
          Sandbox · ₹ INR
        </span>
      )}

      <div className="side-theme">
        <ThemeToggle theme={theme} onChange={onTheme} />
      </div>

      {demoMode ? (
        <button type="button" className="ni" onClick={() => onNavigate('login')}>
          Sign in
        </button>
      ) : (
        <div className="side-user">
          <button type="button" className="user-glass-chip" onClick={() => onNavigate('profile')} aria-label={`View ${user.name}'s profile`}>
            <Avatar person={user} size="sm" />
            <span className="user-chip-name">{user.name.split(' ')[0]}</span>
          </button>
          <button type="button" className="ni" onClick={onSignOut}>
            Log out
          </button>
        </div>
      )}
    </aside>
  )
}

import type { Theme } from '../hooks'
import { Avatar } from '../components/Avatar'
import { SkillCover } from '../components/SkillCover'
import { ThemeToggle } from '../components/ThemeToggle'

function HeroArt() {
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

const samples = [
  { name: 'Meera S.', city: 'Jaipur', skill: 'Portrait basics', tag: 'Barter only', give: 'Figma', get: 'Photography' },
  { name: 'Rohan K.', city: 'Jaipur', skill: 'JavaScript from zero', tag: '₹600 / hr' },
  { name: 'Anaya P.', city: 'Pune', skill: 'Sourdough weekends', tag: 'Barter or ₹' },
]

export function LandingPage({
  theme,
  onTheme,
  onExplore,
  onJoin,
  onLogin,
}: {
  theme: Theme
  onTheme: (next: Theme) => void
  onExplore: () => void
  onJoin: () => void
  onLogin: () => void
}) {
  return (
    <div className="landing">
      <header className="land-nav">
        <span className="lg">
          <span className="lm">⇄</span>swapmeet
        </span>
        <span className="land-spacer" />
        <a href="#benefits" className="land-link">Benefits</a>
        <a href="#how" className="land-link">How it works</a>
        <a href="#people" className="land-link">Members</a>
        <ThemeToggle theme={theme} onChange={onTheme} />
        <button type="button" className="land-link land-login" onClick={onLogin}>Log in</button>
        <button type="button" className="btn btn-cta" onClick={onJoin}>Join the community</button>
      </header>

      <section className="land-hero">
        <div className="land-hero-copy">
          <span className="b1">Barter, or pay in ₹</span>
          <h1>
            Swap skills,
            <br />
            spark growth.
          </h1>
          <p>
            Teach what you know, learn what you want. Trade skill for skill, or settle in rupees. Talk it
            through in a live chat before anything is agreed.
          </p>
          <div className="land-actions">
            <button type="button" className="btn btn-blue btn-lg" onClick={onJoin}>Join the community</button>
            <button type="button" className="btn btn-glass btn-lg" onClick={onExplore}>Explore skills</button>
          </div>
          <div className="land-proof">
            <span className="land-faces">
              {['Meera S.', 'Rohan K.', 'Anaya P.', 'Dev M.'].map((n) => (
                <Avatar key={n} person={{ name: n }} size="sm" />
              ))}
            </span>
            <span>Neighbours trading guitar for code, and Figma for photography.</span>
          </div>
        </div>
        <div className="land-hero-art">
          <HeroArt />
        </div>
      </section>

      <section id="benefits" className="land-grid3">
        <div className="card"><h3>Barter only</h3><p className="mut">Trade one skill for another. No money changes hands.</p></div>
        <div className="card"><h3>Paid in ₹</h3><p className="mut">Per session, hour or project, settled over UPI.</p></div>
        <div className="card"><h3>Barter or paid</h3><p className="mut">Let the other person choose, then negotiate the details.</p></div>
      </section>

      <section id="how" className="land-section">
        <h2>How a swap works</h2>
        <div className="land-grid3 steps">
          {[
            ['1', 'Post what you offer', 'List a skill you can teach and one you want to learn. Add a price if you like, or leave it open for barter.'],
            ['2', 'Open a chat and haggle', 'Send an offer, counter it, ask questions. Nothing is final until both of you accept the terms.'],
            ['3', 'Lock it in', 'Barter deals are confirmed straight away. Paid ones are settled through checkout, so there is a record of it.'],
          ].map(([n, t, d]) => (
            <div className="card step" key={n}>
              <span className="step-n">{n}</span>
              <h3>{t}</h3>
              <p className="mut">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="people" className="land-section">
        <h2>Fresh on the exchange</h2>
        <div className="land-grid3">
          {samples.map((s) => (
            <article className="card land-listing" key={s.skill}>
              <SkillCover skill={s.skill} />
              <div className="land-listing-row">
                <Avatar person={{ name: s.name }} size="md" />
                <div className="land-listing-who">
                  <b>{s.name}</b>
                  <div className="sm mut">{s.city}</div>
                </div>
                <span className="b1">{s.tag}</span>
              </div>
              <h3>{s.skill}</h3>
              {s.give && (
                <div className="sw">
                  <div><div className="sm mut">YOU GIVE</div><b>{s.give}</b></div>
                  <b className="sw-arrow">⇄</b>
                  <div><div className="sm mut">YOU GET</div><b>{s.get}</b></div>
                </div>
              )}
            </article>
          ))}
        </div>
        <div className="land-center">
          <button type="button" className="btn btn-blue btn-lg" onClick={onExplore}>Browse every listing</button>
        </div>
      </section>

      <footer className="land-foot">
        <span className="lg"><span className="lm">⇄</span>swapmeet</span>
        <span className="sm mut">Payments here run through a sandbox checkout. No real money moves.</span>
      </footer>
    </div>
  )
}

import type { Theme } from '../hooks'
import { Avatar } from '../components/Avatar'
import { SwapScene } from '../components/Scenes'
import { SkillCover } from '../components/SkillCover'
import { ThemeToggle } from '../components/ThemeToggle'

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
          <SwapScene />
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

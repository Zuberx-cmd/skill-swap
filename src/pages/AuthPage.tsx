import { JoinScene, SwapScene } from '../components/Scenes'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { EyeIcon, EyeOffIcon, SwapIcon, ZapIcon } from '../components/Icons'

export type AuthSubmitPayload = {
  mode: 'login' | 'register'
  name: string
  email: string
  password: string
  location: string
  teachSkill: string
  learnSkill: string
}

export function AuthPage({
  registerMode,
  setRegisterMode,
  apiOnline,
  error,
  networkError,
  loading,
  onSubmit,
  onLocalSignIn,
  onDemo,
}: {
  registerMode: boolean
  setRegisterMode: (value: boolean) => void
  apiOnline: boolean | null
  error: string
  networkError: boolean
  loading: boolean
  onSubmit: (payload: AuthSubmitPayload) => Promise<void>
  onLocalSignIn: (payload: AuthSubmitPayload) => void
  onDemo: () => void
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [location, setLocation] = useState('')
  const [teachSkill, setTeachSkill] = useState('')
  const [learnSkill, setLearnSkill] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await onSubmit({
      mode: registerMode ? 'register' : 'login',
      name: name.trim(),
      email: email.trim(),
      password,
      location: location.trim(),
      teachSkill: teachSkill.trim(),
      learnSkill: learnSkill.trim(),
    })
  }

  return (
    <div className="auth-glass-grid">
      <section className="auth-glass-hero">
        <div className="auth-brand-row">
          <span className="brand-icon brand-icon-blue">
            <SwapIcon size={17} />
          </span>
          <span>Swapmeet</span>
        </div>

        <div className="auth-scene">{registerMode ? <JoinScene /> : <SwapScene />}</div>

        <h1>{registerMode ? 'Join people swapping skills near you.' : 'Pick up where you left off.'}</h1>
        <p className="auth-hero-lead">
          {registerMode
            ? 'List one skill you teach and one you want to learn. Offers, counters and the final deal all happen in chat.'
            : 'Your offers, counters and open chats are waiting in the deal room.'}
        </p>

        <ul className="auth-points">
          <li><b>Negotiate first.</b> Nothing is final until you both accept.</li>
          <li><b>Barter, ₹ or both.</b> Decide the format in the chat.</li>
          <li><b>Sandbox checkout.</b> No real money moves.</li>
        </ul>
      </section>

      <section className="auth-glass-card">
        <div className="auth-panel-top">
          <div>
            <h2>{registerMode ? 'Create your account' : 'Sign in'}</h2>
            <p>
              {registerMode
                ? 'Takes a minute. List what you teach and what you want to learn.'
                : 'Welcome back. Pick up your chats where you left them.'}
            </p>
          </div>
          <span className={`api-pill ${apiOnline === true ? 'online' : apiOnline === false ? 'offline' : 'checking'}`}>
            <span className="api-dot" />
            {apiOnline === true ? 'API Live' : apiOnline === false ? 'API Offline' : 'Checking'}
          </span>
        </div>

        <div className="seg-group seg-2col" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={!registerMode}
            className={!registerMode ? 'active' : ''}
            onClick={() => setRegisterMode(false)}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={registerMode}
            className={registerMode ? 'active' : ''}
            onClick={() => setRegisterMode(true)}
          >
            Create Account
          </button>
        </div>

        <form className="stack-form" onSubmit={handleSubmit}>
          {registerMode && <div className="form-sec">About you</div>}
          {registerMode && (
            <div className="field-row-2">
              <label className="field">
                <span>Full name</span>
                <input
                  name="name"
                  type="text"
                  autoComplete="name"
                  minLength={2}
                  maxLength={60}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Alex Morgan"
                  required
                />
              </label>
              <label className="field">
                <span>City / Remote</span>
                <input
                  name="location"
                  type="text"
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  placeholder="Mumbai / Remote"
                />
              </label>
            </div>
          )}

          {registerMode && <div className="form-sec">Your account</div>}
          <label className="field">
            <span>Email address</span>
            <input
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="alex@example.com"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <div className="password-wrap">
              <input
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete={registerMode ? 'new-password' : 'current-password'}
                minLength={registerMode ? 8 : 1}
                maxLength={72}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={registerMode ? 'Minimum 8 characters' : 'Enter your password'}
                required
              />
              <button
                type="button"
                className="eye-btn"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOffIcon size={16} /> : <EyeIcon size={16} />}
              </button>
            </div>
          </label>

          {registerMode && <div className="form-sec">Your skills <small>You can add more later</small></div>}
          {registerMode && (
            <div className="field-row-2">
              <label className="field">
                <span>Teach skill <small>(optional)</small></span>
                <input
                  type="text"
                  maxLength={50}
                  value={teachSkill}
                  onChange={(event) => setTeachSkill(event.target.value)}
                  placeholder="e.g. Figma"
                />
              </label>
              <label className="field">
                <span>Learn skill <small>(optional)</small></span>
                <input
                  type="text"
                  maxLength={50}
                  value={learnSkill}
                  onChange={(event) => setLearnSkill(event.target.value)}
                  placeholder="e.g. Photography"
                />
              </label>
            </div>
          )}

          {error && (
            <div className="error-box" role="alert">
              <p>{error}</p>
              {networkError && (
                <button
                  type="button"
                  className="btn btn-glass btn-sm"
                  onClick={() =>
                    onLocalSignIn({
                      mode: registerMode ? 'register' : 'login',
                      name: name.trim() || email.split('@')[0] || 'Member',
                      email: email.trim(),
                      password,
                      location: location.trim(),
                      teachSkill: teachSkill.trim(),
                      learnSkill: learnSkill.trim(),
                    })
                  }
                >
                  Continue with Local Browser Account
                </button>
              )}
            </div>
          )}

          <button type="submit" className="btn btn-blue btn-full" disabled={loading}>
            {loading ? 'Signing in…' : registerMode ? 'Create Account' : 'Sign In'}
          </button>
        </form>

        <div className="or-divider">
          <span>or just look around</span>
        </div>

        <button type="button" className="btn btn-glass btn-full" onClick={onDemo}>
          <ZapIcon size={15} />
          <span>Continue as demo user (Alex Morgan)</span>
        </button>
      </section>
    </div>
  )
}

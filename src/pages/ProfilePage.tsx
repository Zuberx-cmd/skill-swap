import { useState } from 'react'
import type { FormEvent } from 'react'
import type { SkillProfile, SwapRequest } from '../types'
import { suggestedSkills } from '../data/demo'
import { currentTerms, formatMoney, formatPaymentMethod, formatTermsLabel, personForRequest, sameSkill } from '../utils/format'
import { Avatar } from '../components/Avatar'
import { CheckIcon, CloseIcon, PlusIcon, ReceiptIcon, RepeatIcon } from '../components/Icons'

export function ProfilePage({
  user,
  requests,
  demoMode,
  onSaveDetails,
  onAddSkill,
  onRemoveSkill,
  onSignIn,
  onOpenDeal,
}: {
  user: SkillProfile
  requests: SwapRequest[]
  demoMode: boolean
  onSaveDetails: (updates: { name: string; location: string; bio: string }) => Promise<void>
  onAddSkill: (field: 'teachSkills' | 'learnSkills', value: string) => Promise<void>
  onRemoveSkill: (field: 'teachSkills' | 'learnSkills', value: string) => Promise<void>
  onSignIn: () => void
  onOpenDeal: (swap: SwapRequest) => void
}) {
  const [name, setName] = useState(user.name)
  const [location, setLocation] = useState(user.location)
  const [bio, setBio] = useState(user.bio)
  const [saving, setSaving] = useState(false)
  const [newTeach, setNewTeach] = useState('')
  const [newLearn, setNewLearn] = useState('')
  const [tab, setTab] = useState<'profile' | 'skills' | 'wallet'>('profile')

  const finalizedDeals = requests.filter((req) => req.status === 'accepted')
  const paidReceipts = requests.filter((req) => req.payment?.status === 'paid')

  async function handleProfileSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!name.trim() || saving) return
    setSaving(true)
    try {
      await onSaveDetails({
        name: name.trim(),
        location: location.trim(),
        bio: bio.trim(),
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="page-stack">
      <section className="page-top">
        <div>
          <h1>Your account</h1>
          <p>{user.name}{user.location ? ` · ${user.location}` : ''}</p>
        </div>
        {demoMode && (
          <button type="button" className="btn btn-blue" onClick={onSignIn}>
            Sign in to save
          </button>
        )}
      </section>

      <div className="acct-tabs" role="tablist">
        {([
          ['profile', 'Profile'],
          ['skills', 'Skills'],
          ['wallet', `Receipts & deals${paidReceipts.length + finalizedDeals.length ? ` (${paidReceipts.length + finalizedDeals.length})` : ''}`],
        ] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>

      <div className="acct-body">
        {tab === 'profile' && (
        <section className="card profile-card">
          <div className="profile-banner">
            <Avatar person={user} size="lg" />
            <div>
              <h2>{user.name}</h2>
              <p>{user.location || 'Location not set'}{user.email ? ` · ${user.email}` : ''}</p>
            </div>
          </div>

          <form onSubmit={handleProfileSubmit} className="profile-form">
            <div className="field-pair">
              <label className="field">
                <span>Display name</span>
                <input
                  type="text"
                  minLength={2}
                  maxLength={60}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Location</span>
                <input
                  type="text"
                  maxLength={80}
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  placeholder="City, Neighborhood, or Remote"
                />
              </label>
            </div>

            <label className="field">
              <span>Short bio</span>
              <textarea
                rows={3}
                maxLength={240}
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                placeholder="Share your background and what kind of skill trades you enjoy…"
              />
            </label>

            <div className="profile-save-row">
              <button type="submit" className="btn btn-dark btn-sm" disabled={saving || name.trim().length < 2}>
                <CheckIcon size={14} />
                <span>{saving ? 'Saving…' : 'Save Profile'}</span>
              </button>
            </div>
          </form>
        </section>
        )}

        {tab === 'skills' && (
        <section className="card profile-card">
          <SkillBucket
            title="Skills I can teach"
            subtitle="Used for teaching listings & barter offers you send"
            skills={user.teachSkills}
            value={newTeach}
            setValue={setNewTeach}
            tone="pine"
            onAdd={async () => {
              if (!newTeach.trim()) return
              await onAddSkill('teachSkills', newTeach.trim())
              setNewTeach('')
            }}
            onQuickAdd={(skill) => onAddSkill('teachSkills', skill)}
            onRemove={(skill) => onRemoveSkill('teachSkills', skill)}
          />

          <SkillBucket
            title="Skills I want to learn"
            subtitle="Used to match you with teachers & barter partners"
            skills={user.learnSkills}
            value={newLearn}
            setValue={setNewLearn}
            tone="sand"
            onAdd={async () => {
              if (!newLearn.trim()) return
              await onAddSkill('learnSkills', newLearn.trim())
              setNewLearn('')
            }}
            onQuickAdd={(skill) => onAddSkill('learnSkills', skill)}
            onRemove={(skill) => onRemoveSkill('learnSkills', skill)}
          />
        </section>
        )}

        {tab === 'wallet' && (
        <aside className="profile-aside">
          <section className="card ledger-card">
            <div className="ledger-head">
              <ReceiptIcon size={18} />
              <div>
                <h3>Payment Receipts</h3>
                <span>{paidReceipts.length} transactions</span>
              </div>
            </div>

            {paidReceipts.length > 0 ? (
              <div className="ledger-list">
                {paidReceipts.map((swap) => (
                  <button
                    key={swap._id}
                    type="button"
                    className="ledger-item"
                    onClick={() => onOpenDeal(swap)}
                  >
                    <div>
                      <strong>{currentTerms(swap).skill}</strong>
                      <span>
                        {personForRequest(swap, user).name} · {formatPaymentMethod(swap.payment?.method, swap.payment)}
                      </span>
                    </div>
                    <div className="ledger-amount">
                      <strong>{formatMoney(swap.payment?.amount || 0, swap.payment?.currency || 'INR')}</strong>
                      <span>Paid</span>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <p className="muted-copy">
                Completed mock payments for accepted paid deals will appear here with transaction references.
              </p>
            )}
          </section>

          <section className="card ledger-card">
            <div className="ledger-head">
              <RepeatIcon size={18} />
              <div>
                <h3>Finalized Agreements</h3>
                <span>{finalizedDeals.length} agreed deals</span>
              </div>
            </div>

            {finalizedDeals.length > 0 ? (
              <div className="ledger-list">
                {finalizedDeals.map((swap) => (
                  <button
                    key={swap._id}
                    type="button"
                    className="ledger-item"
                    onClick={() => onOpenDeal(swap)}
                  >
                    <div>
                      <strong>{personForRequest(swap, user).name}</strong>
                      <span>{formatTermsLabel(currentTerms(swap), 'INR')}</span>
                    </div>
                    <span className="mini-pill mini-pill-pine">Agreed</span>
                  </button>
                ))}
              </div>
            ) : (
              <p className="muted-copy">
                Once you and another member accept terms in Deal Chat, your finalized agreements appear here.
              </p>
            )}
          </section>
        </aside>
        )}
      </div>
    </div>
  )
}

function SkillBucket({
  title,
  subtitle,
  skills,
  value,
  setValue,
  tone,
  onAdd,
  onQuickAdd,
  onRemove,
}: {
  title: string
  subtitle: string
  skills: string[]
  value: string
  setValue: (value: string) => void
  tone: 'pine' | 'sand'
  onAdd: () => Promise<void>
  onQuickAdd: (skill: string) => Promise<void>
  onRemove: (skill: string) => Promise<void>
}) {
  const suggestions = suggestedSkills.filter((item) => !sameSkill(skills, item)).slice(0, 5)

  return (
    <section className="skill-bucket">
      <div className="skill-bucket-head">
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
        <span className="count-tag">{skills.length}</span>
      </div>

      {skills.length > 0 ? (
        <div className="pill-wrap">
          {skills.map((skill) => (
            <span key={skill} className={`editable-skill-pill editable-skill-pill-${tone}`}>
              <span>{skill}</span>
              <button
                type="button"
                aria-label={`Remove ${skill}`}
                onClick={() => onRemove(skill)}
              >
                <CloseIcon size={12} />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p className="muted-copy">No skills added yet.</p>
      )}

      <form
        className="add-inline-row"
        onSubmit={(event) => {
          event.preventDefault()
          void onAdd()
        }}
      >
        <input
          type="text"
          maxLength={50}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Add a skill (e.g. Figma, Spanish, Guitar)"
        />
        <button type="submit" className="btn btn-glass btn-sm" disabled={!value.trim()}>
          <PlusIcon size={14} />
          <span>Add</span>
        </button>
      </form>

      {suggestions.length > 0 && (
        <div className="quick-skill-picks">
          <span className="quick-label">Quick add:</span>
          {suggestions.map((item) => (
            <button
              key={item}
              type="button"
              className="chip-btn"
              onClick={() => onQuickAdd(item)}
            >
              + {item}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}

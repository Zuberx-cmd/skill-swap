import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Listing, ListingInput, RateUnit, SkillProfile } from '../types'
import { suggestedSkills } from '../data/demo'
import { CloseIcon, PlusIcon } from './Icons'

export function ListingDialog({
  user,
  editingListing,
  onClose,
  onSubmit,
}: {
  user: SkillProfile
  editingListing?: Listing | null
  onClose: () => void
  onSubmit: (listing: ListingInput, existingId?: string) => Promise<void>
}) {
  const [kind, setKind] = useState<'teach' | 'learn'>(editingListing?.kind || 'teach')
  const [skill, setSkill] = useState(
    editingListing?.skill || user.teachSkills[0] || '',
  )
  const [description, setDescription] = useState(editingListing?.description || '')
  const [price, setPrice] = useState(editingListing?.price ? String(editingListing.price) : '')
  const [rateUnit, setRateUnit] = useState<RateUnit>(editingListing?.rateUnit || 'session')
  const initialMode: 'barter' | 'paid' | 'both' = editingListing
    ? editingListing.acceptsBarter && editingListing.acceptsPaid !== false
      ? 'both'
      : editingListing.acceptsBarter
        ? 'barter'
        : 'paid'
    : 'both'
  const [exchangeMode, setExchangeMode] = useState<'barter' | 'paid' | 'both'>(initialMode)
  const acceptsBarter = exchangeMode === 'barter' || exchangeMode === 'both'
  const acceptsPaid = exchangeMode === 'paid' || exchangeMode === 'both'
  const [barterSkills, setBarterSkills] = useState<string[]>(editingListing?.barterSkills || [])
  const [customBarter, setCustomBarter] = useState('')
  const [qaQuestion, setQaQuestion] = useState(editingListing?.qa?.[0]?.q || '')
  const [qaAnswer, setQaAnswer] = useState(editingListing?.qa?.[0]?.a || '')
  const [submitting, setSubmitting] = useState(false)

  const profileSkills = kind === 'teach' ? user.teachSkills : user.learnSkills
  const exchangePool = Array.from(
    new Set([
      ...(kind === 'teach' ? user.learnSkills : user.teachSkills),
      ...barterSkills,
    ]),
  )

  function changeKind(nextKind: 'teach' | 'learn') {
    if (editingListing) return
    setKind(nextKind)
    const pool = nextKind === 'teach' ? user.teachSkills : user.learnSkills
    setSkill(pool[0] || '')
    setBarterSkills([])
  }

  function toggleBarterSkill(value: string) {
    setBarterSkills((current) =>
      current.includes(value)
        ? current.filter((item) => item !== value)
        : [...current, value],
    )
  }

  function addCustomBarter() {
    const cleaned = customBarter.trim()
    if (!cleaned) return
    if (!barterSkills.some((item) => item.toLowerCase() === cleaned.toLowerCase())) {
      setBarterSkills((current) => [...current, cleaned])
    }
    setCustomBarter('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!skill.trim() || submitting) return
    setSubmitting(true)
    try {
      const qa =
        qaQuestion.trim() && qaAnswer.trim()
          ? [{ q: qaQuestion.trim(), a: qaAnswer.trim() }]
          : []
      await onSubmit(
        {
          kind,
          skill: skill.trim(),
          description: description.trim(),
          price: acceptsPaid && price ? Number(price) : undefined,
          rateUnit,
          acceptsBarter,
          acceptsPaid,
          barterSkills: acceptsBarter ? barterSkills : [],
          qa,
        },
        editingListing?._id,
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="dialog-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section className="modal-card listing-modal" role="dialog" aria-modal="true" aria-labelledby="listing-modal-title">
        <div className="modal-header">
          <div>
            <p className="eyebrow">{editingListing ? 'Update Listing' : 'New Marketplace Listing'}</p>
            <h2 id="listing-modal-title">{editingListing ? `Edit ${editingListing.skill}` : 'List a skill'}</h2>
          </div>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close dialog">
            <CloseIcon size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-form">
          {!editingListing && (
            <fieldset className="offer-kind-fieldset">
              <legend>What kind of listing is this?</legend>
              <div className="choice-grid">
                <button
                  type="button"
                  className={kind === 'teach' ? 'choice-card choice-card-active' : 'choice-card'}
                  onClick={() => changeKind('teach')}
                >
                  <div>
                    <strong>I can teach</strong>
                    <span>Offer lessons for money or barter</span>
                  </div>
                </button>
                <button
                  type="button"
                  className={kind === 'learn' ? 'choice-card choice-card-active' : 'choice-card'}
                  onClick={() => changeKind('learn')}
                >
                  <div>
                    <strong>I want to learn</strong>
                    <span>Request help & set budget or swap</span>
                  </div>
                </button>
              </div>
            </fieldset>
          )}

          <div className="field">
            <label htmlFor="listing-skill-input">
              {kind === 'teach' ? 'Skill you teach' : 'Skill you want to learn'}
            </label>
            <input
              id="listing-skill-input"
              type="text"
              maxLength={50}
              value={skill}
              disabled={Boolean(editingListing)}
              onChange={(event) => setSkill(event.target.value)}
              placeholder="e.g., Photography, React, Sourdough, Spanish"
              required
            />
            {!editingListing && (
              <div className="quick-skill-picks">
                {(profileSkills.length ? profileSkills : suggestedSkills.slice(0, 6)).map((item) => (
                  <button
                    key={item}
                    type="button"
                    className={skill.toLowerCase() === item.toLowerCase() ? 'chip-btn chip-btn-pine' : 'chip-btn'}
                    onClick={() => setSkill(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            )}
          </div>

          <label className="field">
            <span>Description & session format</span>
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={500}
              rows={3}
              placeholder="Describe what you'll cover, session length, or your current level…"
            />
          </label>

          <fieldset className="offer-kind-fieldset">
            <legend>How do you want to exchange this skill?</legend>
            <div className="seg-group seg-3col">
              <button
                type="button"
                className={exchangeMode === 'barter' ? 'active' : ''}
                onClick={() => setExchangeMode('barter')}
              >
                Barter Only
              </button>
              <button
                type="button"
                className={exchangeMode === 'paid' ? 'active' : ''}
                onClick={() => setExchangeMode('paid')}
              >
                Paid Only (₹)
              </button>
              <button
                type="button"
                className={exchangeMode === 'both' ? 'active' : ''}
                onClick={() => setExchangeMode('both')}
              >
                Barter or Paid
              </button>
            </div>
          </fieldset>

          {acceptsPaid && (
            <div className="field-pair">
              <label className="field">
                <span>{kind === 'teach' ? 'Asking price in ₹ INR' : 'Budget in ₹ INR'}</span>
                <input
                  type="number"
                  min="1"
                  max="100000"
                  step="1"
                  value={price}
                  onChange={(event) => setPrice(event.target.value)}
                  placeholder="e.g. 1800"
                />
              </label>
              <label className="field">
                <span>Rate applies per</span>
                <select value={rateUnit} onChange={(event) => setRateUnit(event.target.value as RateUnit)}>
                  <option value="session">Session</option>
                  <option value="hour">Hour</option>
                  <option value="fixed">Project</option>
                </select>
              </label>
            </div>
          )}

          <div className="field-pair">
            <label className="field">
              <span>Built-in Q&amp;A question <small>(optional)</small></span>
              <input
                type="text"
                maxLength={140}
                value={qaQuestion}
                onChange={(event) => setQaQuestion(event.target.value)}
                placeholder="e.g. Beginner friendly?"
              />
            </label>
            <label className="field">
              <span>Quick answer <small>(optional)</small></span>
              <input
                type="text"
                maxLength={240}
                value={qaAnswer}
                onChange={(event) => setQaAnswer(event.target.value)}
                placeholder="e.g. Yes, zero exp needed"
              />
            </label>
          </div>

          {acceptsBarter && (
            <div className="barter-picker-box">
              <span className="barter-picker-title">
                {kind === 'teach'
                  ? 'Skills you would happily receive in exchange (leave empty to allow any match)'
                  : 'Skills you can teach in exchange'}
              </span>

              {exchangePool.length > 0 && (
                <div className="barter-check-grid">
                  {exchangePool.map((item) => (
                    <label key={item} className="barter-check-item">
                      <input
                        type="checkbox"
                        checked={barterSkills.includes(item)}
                        onChange={() => toggleBarterSkill(item)}
                      />
                      <span>{item}</span>
                    </label>
                  ))}
                </div>
              )}

              <div className="add-inline-row">
                <input
                  type="text"
                  maxLength={50}
                  value={customBarter}
                  onChange={(event) => setCustomBarter(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      addCustomBarter()
                    }
                  }}
                  placeholder="Add a barter skill (e.g., Video editing)"
                />
                <button type="button" className="btn btn-glass btn-sm" onClick={addCustomBarter}>
                  <PlusIcon size={14} />
                  <span>Add</span>
                </button>
              </div>
            </div>
          )}

          <div className="modal-footer">
            <button type="button" className="btn btn-glass" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="btn btn-blue" disabled={!skill.trim() || submitting}>
              {submitting ? 'Saving…' : editingListing ? 'Save Changes' : 'Publish Listing'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

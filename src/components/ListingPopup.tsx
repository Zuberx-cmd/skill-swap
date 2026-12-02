import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Listing, OfferTerms, SkillProfile, SwapRequest } from '../types'
import { barterSkillChoices, formatPrice } from '../utils/format'
import { Avatar } from './Avatar'
import { CloseIcon, MapPinIcon, MessageIcon } from './Icons'
import { SkillCover } from './SkillCover'

export function ListingPopup({
  listing,
  user,
  activeSwap,
  onClose,
  onCreateOffer,
  onOpenDeal,
}: {
  listing: Listing
  user: SkillProfile
  activeSwap?: SwapRequest
  onClose: () => void
  onCreateOffer: (listing: Listing, terms: OfferTerms, message: string) => Promise<void>
  onOpenDeal: (swap: SwapRequest) => void
}) {
  const owner = listing.owner
  const first = owner.name.split(' ')[0]
  const acceptsPaid = listing.acceptsPaid !== false
  const acceptsBarter = listing.acceptsBarter !== false
  const teacher = listing.kind === 'teach' ? owner : user
  const learner = listing.kind === 'teach' ? user : owner
  const barterChoices = barterSkillChoices(listing, teacher, learner)
  const wants = listing.barterSkills.length ? listing.barterSkills : owner.learnSkills

  const [composing, setComposing] = useState(false)
  const [note, setNote] = useState('')
  const [sending, setSending] = useState(false)

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (sending) return
    setSending(true)
    try {
      // Starts at the listed terms; barter / ₹ / price are negotiated in the chat.
      const terms: OfferTerms = acceptsPaid
        ? {
            kind: 'paid',
            skill: listing.skill,
            amount: Number(listing.price || 1500),
            rateUnit: listing.rateUnit || 'session',
          }
        : { kind: 'barter', skill: listing.skill, tradeSkill: barterChoices[0] || wants[0] || 'To be discussed' }
      await onCreateOffer(listing, terms, note.trim())
    } finally {
      setSending(false)
    }
  }

  const listed = acceptsPaid
    ? listing.price
      ? formatPrice(listing.price, listing.rateUnit, 'INR')
      : 'Paid, rate open'
    : 'Barter only'

  return (
    <div
      className="modal-scrim"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') onClose()
      }}
    >
      <article className="lp" role="dialog" aria-modal="true" aria-label={`${listing.skill} by ${owner.name}`}>
        <button type="button" className="lp-close" onClick={onClose} aria-label="Close">
          <CloseIcon size={16} />
        </button>
        <SkillCover skill={listing.skill} />

        <div className="lp-body">
          <div className="lp-tags">
            <span className={listing.kind === 'teach' ? 'lp-tag' : 'lp-tag lp-tag-warm'}>
              {listing.kind === 'teach' ? 'Teaching' : 'Looking to learn'}
            </span>
            <span className="lp-tag lp-tag-warm">{listed}</span>
          </div>

          <h2>{listing.skill}</h2>
          <p className="lp-desc">{listing.description || 'No description provided.'}</p>

          {listing.qa && listing.qa.length > 0 && (
            <dl className="lp-qa">
              {listing.qa.map((item) => (
                <div key={item.q}>
                  <dt>{item.q}</dt>
                  <dd>{item.a}</dd>
                </div>
              ))}
            </dl>
          )}

          <dl className="lp-facts">
            <div>
              <dt>Format</dt>
              <dd>{acceptsPaid && acceptsBarter ? '₹ or barter' : acceptsPaid ? '₹ only' : 'Barter only'}</dd>
            </div>
            {acceptsBarter && wants.length > 0 && (
              <div>
                <dt>{first} would take</dt>
                <dd>{wants.join(', ')}</dd>
              </div>
            )}
            {owner.teachSkills.length > 0 && (
              <div>
                <dt>Also teaches</dt>
                <dd>{owner.teachSkills.filter((s) => s.toLowerCase() !== listing.skill.toLowerCase()).join(', ') || '—'}</dd>
              </div>
            )}
          </dl>

          <div className="lp-owner">
            <Avatar person={owner} size="md" />
            <div>
              <strong>{owner.name}</strong>
              <span>
                <MapPinIcon size={12} /> {owner.location || 'Remote'}
              </span>
              {owner.bio && <p>{owner.bio}</p>}
            </div>
          </div>

          {activeSwap ? (
            <div className="lp-cta">
              <button type="button" className="btn btn-blue btn-full" onClick={() => onOpenDeal(activeSwap)}>
                <MessageIcon size={15} />
                <span>Continue chat with {first}</span>
              </button>
            </div>
          ) : !composing ? (
            <div className="lp-cta">
              <button type="button" className="btn btn-blue btn-full" onClick={() => setComposing(true)}>
                <MessageIcon size={15} />
                <span>Message {first}</span>
              </button>
              <p className="helper-note">Price, barter or ₹ are worked out in the chat.</p>
            </div>
          ) : (
            <form className="lp-cta" onSubmit={send}>
              <label className="field">
                <span>Your message</span>
                <textarea
                  rows={3}
                  maxLength={300}
                  autoFocus
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder={`Hi ${first}, I'd like to learn this. When are you free?`}
                />
              </label>
              <div className="lp-actions">
                <button type="button" className="btn btn-glass" onClick={() => setComposing(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-blue" disabled={sending}>
                  {sending ? 'Opening chat…' : 'Send and open chat'}
                </button>
              </div>
            </form>
          )}
        </div>
      </article>
    </div>
  )
}

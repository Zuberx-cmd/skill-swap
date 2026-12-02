import type { Listing, SkillProfile, SwapRequest } from '../types'
import { formatPrice, primaryBarterMatch } from '../utils/format'
import { Avatar } from './Avatar'
import { ArrowRightIcon, MapPinIcon, MessageIcon, RepeatIcon, SparklesIcon } from './Icons'
import { SkillCategoryTag } from './ListingArtwork'
import { SkillCover } from './SkillCover'

export function ListingCard({
  listing,
  currentUser,
  existingSwap,
  selected = false,
  own = false,
  onSelect,
  onStatus,
  onEdit,
}: {
  listing: Listing
  currentUser: SkillProfile
  existingSwap?: SwapRequest
  selected?: boolean
  own?: boolean
  onSelect?: (listing: Listing) => void
  onStatus?: (listing: Listing) => void
  onEdit?: (listing: Listing) => void
}) {
  const acceptsPaid = listing.acceptsPaid !== false
  const match = !own ? primaryBarterMatch(listing, currentUser) : null
  const priceLabel = !acceptsPaid
    ? 'Barter Only'
    : listing.price
      ? formatPrice(listing.price, listing.rateUnit, 'INR')
      : 'Paid (Open rate)'
  const firstQa = listing.qa?.[0]

  return (
    <article
      className={`glass-skill-card ${selected ? 'selected' : ''} ${
        listing.status === 'closed' ? 'paused' : ''
      }`}
      onClick={() => {
        if (!own && onSelect) onSelect(listing)
      }}
    >
      <SkillCover skill={listing.skill} />
      <div className="glass-card-top">
        <div className="glass-card-tags">
          <SkillCategoryTag skill={listing.skill} />
          <span className={`dir-pill dir-pill-${listing.kind}`}>
            {listing.kind === 'teach' ? 'Teaching' : 'Seeking'}
          </span>
        </div>
        <span className="glass-price-tag">{priceLabel}</span>
      </div>

      <div className="glass-card-body">
        <h2 className="glass-card-title">{listing.skill}</h2>
        <p className="glass-card-desc">{listing.description || 'No description provided.'}</p>
      </div>

      {!own && match ? (
        <div className="barter-compare-strip">
          <div>
            <small>You Give</small>
            <strong>{match.give}</strong>
          </div>
          <span className="swap-circle" aria-hidden="true">
            <RepeatIcon size={13} />
          </span>
          <div className="barter-compare-right">
            <small>You Get</small>
            <strong>{match.get}</strong>
          </div>
        </div>
      ) : (
        <div className="barter-fallback-strip">
          <RepeatIcon size={13} />
          <span>
            {listing.acceptsBarter
              ? listing.barterSkills.length > 0
                ? `Barter for: ${listing.barterSkills.join(', ')}`
                : 'Open to skill barter'
              : 'Paid sessions only'}
          </span>
        </div>
      )}

      {firstQa && (
        <div className="qa-snippet">
          <span>Q&amp;A: {firstQa.q}</span>
          <strong>{firstQa.a}</strong>
        </div>
      )}

      <div className="glass-card-footer" onClick={(event) => event.stopPropagation()}>
        <div className="skill-peer">
          <Avatar person={listing.owner} size="sm" />
          <div className="skill-peer-meta">
            <strong>{listing.owner.name}</strong>
            <span>
              <MapPinIcon size={11} />
              {listing.owner.location || 'Remote'}
            </span>
          </div>
        </div>

        {own ? (
          <div className="own-controls">
            <span className={`status-badge status-badge-${listing.status}`}>
              {listing.status === 'active' ? 'Live' : 'Paused'}
            </span>
            {onEdit && (
              <button type="button" className="btn btn-glass btn-xs" onClick={() => onEdit(listing)}>
                Edit
              </button>
            )}
            <button type="button" className="btn btn-glass btn-xs" onClick={() => onStatus?.(listing)}>
              {listing.status === 'active' ? 'Pause' : 'Reopen'}
            </button>
          </div>
        ) : existingSwap ? (
          <button
            type="button"
            className="btn btn-blue btn-sm"
            onClick={() => onSelect?.(listing)}
          >
            <MessageIcon size={14} />
            <span>{selected ? 'Chatting →' : 'Open Chat'}</span>
          </button>
        ) : (
          <button
            type="button"
            className={match ? 'btn btn-dark btn-sm' : 'btn btn-glass btn-sm'}
            onClick={() => onSelect?.(listing)}
          >
            {match && <SparklesIcon size={13} />}
            <span>Ask / Offer</span>
            <ArrowRightIcon size={13} />
          </button>
        )}
      </div>
    </article>
  )
}

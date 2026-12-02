import type { Listing } from '../types'
import { formatPrice } from '../utils/format'
import { PlusIcon } from '../components/Icons'

export function MyListingsPage({
  listings,
  onPost,
  onEdit,
  onStatus,
}: {
  listings: Listing[]
  onPost: () => void
  onEdit: (listing: Listing) => void
  onStatus: (listing: Listing) => void
}) {
  const activeCount = listings.filter((item) => item.status === 'active').length

  return (
    <div className="page-stack">
      <section className="page-top">
        <div>
          <h1>My listings</h1>
          <p>
            {activeCount} live · {listings.length} total skill posts
          </p>
        </div>
        <button type="button" className="btn btn-blue" onClick={onPost}>
          <PlusIcon size={16} />
          <span>New listing</span>
        </button>
      </section>

      {listings.length > 0 ? (
        <ul className="ml-list">
          {listings.map((listing) => (
            <li key={listing._id} className={listing.status === 'closed' ? 'ml-row ml-row-off' : 'ml-row'}>
              <div className="ml-main">
                <strong>{listing.skill}</strong>
                <span>
                  {listing.kind === 'teach' ? 'Teaching' : 'Learning'} ·{' '}
                  {listing.acceptsPaid === false
                    ? 'Barter only'
                    : listing.price
                      ? formatPrice(listing.price, listing.rateUnit, 'INR')
                      : 'Open rate'}
                  {listing.acceptsBarter && listing.barterSkills.length > 0
                    ? ` · barter for ${listing.barterSkills.join(', ')}`
                    : ''}
                </span>
              </div>
              <span className={listing.status === 'active' ? 'ml-badge on' : 'ml-badge'}>
                {listing.status === 'active' ? 'Live' : 'Paused'}
              </span>
              <button type="button" className="btn btn-glass btn-sm" onClick={() => onEdit(listing)}>
                Edit
              </button>
              <button type="button" className="btn btn-glass btn-sm" onClick={() => onStatus(listing)}>
                {listing.status === 'active' ? 'Pause' : 'Reopen'}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="empty-glass-box">
          <h2>No listings posted yet</h2>
          <p>
            Publish a skill you can teach or want to learn so members can offer barter trades or ₹ sessions.
          </p>
          <button type="button" className="btn btn-blue" onClick={onPost}>
            <PlusIcon size={15} />
            <span>Create First Listing</span>
          </button>
        </div>
      )}
    </div>
  )
}

import type { Listing, SkillProfile } from '../types'
import { ListingCard } from '../components/ListingCard'
import { PlusIcon } from '../components/Icons'

export function MyListingsPage({
  user,
  listings,
  onPost,
  onEdit,
  onStatus,
}: {
  user: SkillProfile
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
          <h1>My Listings</h1>
          <p>
            {activeCount} live · {listings.length} total skill posts
          </p>
        </div>
        <button type="button" className="btn btn-blue" onClick={onPost}>
          <PlusIcon size={16} />
          <span>List Skill</span>
        </button>
      </section>

      {listings.length > 0 ? (
        <div className="glass-grid glass-grid-3">
          {listings.map((listing) => (
            <ListingCard
              key={listing._id}
              listing={listing}
              currentUser={user}
              own
              onEdit={onEdit}
              onStatus={onStatus}
            />
          ))}
        </div>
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

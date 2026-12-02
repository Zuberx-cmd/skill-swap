import type { FormEvent, RefObject } from 'react'
import type { ChatMessage, Listing, OfferTerms, SkillProfile, SwapRequest } from '../types'
import { isMutualMatch } from '../utils/format'
import { PlusIcon, SearchIcon, SparklesIcon } from '../components/Icons'
import { ListingCard } from '../components/ListingCard'
import { SlideOverDealDrawer } from '../components/SlideOverDealDrawer'

export function BrowsePage({
  user,
  listings,
  totalListings,
  requests,
  selectedListing,
  selectedSwap,
  messages,
  chatDraft,
  setChatDraft,
  messageEndRef,
  demoMode,
  locationOptions,
  query,
  setQuery,
  listingFilter,
  setListingFilter,
  exchangeFilter,
  setExchangeFilter,
  matchesOnly,
  setMatchesOnly,
  locationFilter,
  setLocationFilter,
  sortOrder,
  setSortOrder,
  onResetFilters,
  onSelectListing,
  onCloseDrawer,
  onCreateOffer,
  onQuickAddTeachSkill,
  onRespond,
  onCounterSubmit,
  onOpenCheckout,
  onSendMessage,
  onSimulatePartner,
  onPost,
}: {
  user: SkillProfile
  listings: Listing[]
  totalListings: number
  requests: SwapRequest[]
  selectedListing: Listing | null
  selectedSwap?: SwapRequest
  messages: ChatMessage[]
  chatDraft: string
  setChatDraft: (value: string) => void
  messageEndRef: RefObject<HTMLDivElement | null>
  demoMode: boolean
  locationOptions: string[]
  query: string
  setQuery: (value: string) => void
  listingFilter: 'all' | 'teach' | 'learn'
  setListingFilter: (value: 'all' | 'teach' | 'learn') => void
  exchangeFilter: 'all' | 'barter' | 'paid'
  setExchangeFilter: (value: 'all' | 'barter' | 'paid') => void
  matchesOnly: boolean
  setMatchesOnly: (value: boolean) => void
  locationFilter: string
  setLocationFilter: (value: string) => void
  sortOrder: 'newest' | 'barter' | 'price' | 'match'
  setSortOrder: (value: 'newest' | 'barter' | 'price' | 'match') => void
  onResetFilters: () => void
  onSelectListing: (listing: Listing) => void
  onCloseDrawer: () => void
  onCreateOffer: (listing: Listing, terms: OfferTerms, message: string) => Promise<void>
  onQuickAddTeachSkill: (skill: string) => Promise<void>
  onRespond: (request: SwapRequest, action: 'accept' | 'reject') => Promise<void>
  onCounterSubmit: (request: SwapRequest, terms: OfferTerms, message: string) => Promise<void>
  onOpenCheckout: (request: SwapRequest) => void
  onSendMessage: (event: FormEvent<HTMLFormElement>) => void
  onSimulatePartner?: (request: SwapRequest, mode: 'reply' | 'accept' | 'counter') => void
  onPost: () => void
}) {
  const hasFilters =
    Boolean(query) ||
    listingFilter !== 'all' ||
    exchangeFilter !== 'all' ||
    matchesOnly ||
    locationFilter !== 'all'

  const mutualCount = listings.filter((item) => isMutualMatch(item, user)).length
  function findOpenSwap(listingId: string) {
    return requests.find(
      (item) => item.listing._id === listingId && item.status !== 'rejected',
    )
  }

  return (
    <div className="browse-split">
      <div className="browse-main">
        <header className="explore-head">
          <div>
            <h1>Explore skills</h1>
            <p>
              <strong>{totalListings}</strong> live listings
              {mutualCount > 0 && (
                <>
                  {' · '}
                  <strong>{mutualCount}</strong> match what you can teach
                </>
              )}
            </p>
          </div>
        </header>

        <section className="filter-glass-bar" aria-label="Marketplace filters">
          <label className="search-glass-input">
            <SearchIcon size={16} />
            <span className="visually-hidden">Search by skill, person, or location</span>
            <input
              aria-label="Search by skill, person, or location"
              placeholder="Search Photography, JavaScript, Sourdough, or city…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </label>

          <div className="seg-group" role="group" aria-label="Listing direction">
            {([
              ['all', 'All'],
              ['teach', 'Teaching'],
              ['learn', 'Seeking'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={listingFilter === key}
                className={listingFilter === key ? 'active' : ''}
                onClick={() => setListingFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="seg-group" role="group" aria-label="Exchange mode">
            {([
              ['all', 'Barter & ₹'],
              ['barter', 'Barter'],
              ['paid', 'Paid ₹'],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={exchangeFilter === key}
                className={exchangeFilter === key ? 'active' : ''}
                onClick={() => setExchangeFilter(key)}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            aria-pressed={matchesOnly}
            className={matchesOnly ? 'glass-filter-chip active' : 'glass-filter-chip'}
            onClick={() => setMatchesOnly(!matchesOnly)}
          >
            <SparklesIcon size={13} />
            <span>My Matches</span>
          </button>

          <select
            aria-label="Filter by location"
            className="glass-select"
            value={locationFilter}
            onChange={(event) => setLocationFilter(event.target.value)}
          >
            <option value="all">All cities</option>
            {locationOptions.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort listings"
            className="glass-select"
            value={sortOrder}
            onChange={(event) => setSortOrder(event.target.value as typeof sortOrder)}
          >
            <option value="match">Sort: Best Match</option>
            <option value="newest">Sort: Newest</option>
            <option value="barter">Sort: Barter First</option>
            <option value="price">Sort: Price Low–High</option>
          </select>

          {hasFilters && (
            <button type="button" className="text-btn" onClick={onResetFilters}>
              Reset
            </button>
          )}
        </section>

        {listings.length > 0 ? (
          <div className="glass-grid glass-grid-3">
            {listings.map((listing) => (
              <ListingCard
                key={listing._id}
                listing={listing}
                currentUser={user}
                existingSwap={findOpenSwap(listing._id)}
                selected={selectedListing?._id === listing._id}
                onSelect={onSelectListing}
              />
            ))}
          </div>
        ) : (
          <div className="empty-glass-box">
            <h2>No matching listings found</h2>
            <p>
              Adjust your search filters or list a new skill so others can propose barter or ₹ sessions.
            </p>
            <div className="empty-actions">
              {hasFilters && (
                <button type="button" className="btn btn-glass" onClick={onResetFilters}>
                  Reset filters
                </button>
              )}
              <button type="button" className="btn btn-blue" onClick={onPost}>
                <PlusIcon size={15} />
                <span>List Skill</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {selectedListing && (
        <div
          className="modal-scrim"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onCloseDrawer()
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') onCloseDrawer()
          }}
        >
        <SlideOverDealDrawer
          key={`${selectedListing._id}:${selectedSwap?._id || 'new'}:${selectedSwap?.status || ''}:${selectedSwap?.counterOffer?.createdAt || ''}`}
          listing={selectedListing}
          user={user}
          activeSwap={selectedSwap}
          messages={messages}
          chatDraft={chatDraft}
          setChatDraft={setChatDraft}
          messageEndRef={messageEndRef}
          demoMode={demoMode}
          onClose={onCloseDrawer}
          onCreateOffer={onCreateOffer}
          onQuickAddTeachSkill={onQuickAddTeachSkill}
          onRespond={onRespond}
          onCounterSubmit={onCounterSubmit}
          onOpenCheckout={onOpenCheckout}
          onSendMessage={onSendMessage}
          onSimulatePartner={onSimulatePartner}
        />
        </div>
      )}
    </div>
  )
}

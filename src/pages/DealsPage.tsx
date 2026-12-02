import { useMemo, useState } from 'react'
import type { FormEvent, RefObject } from 'react'
import type { ChatMessage, OfferTerms, SkillProfile, SwapRequest } from '../types'
import { currentTerms, formatTermsLabel, personForRequest, requestTurn } from '../utils/format'
import { Avatar } from '../components/Avatar'
import { DealChatbox } from '../components/DealChatbox'
import { MessageIcon } from '../components/Icons'

type DealTab = 'all' | 'action' | 'finalized' | 'declined'

export function DealsPage({
  user,
  requests,
  selectedRequest,
  selectedSwapId,
  messages,
  chatDraft,
  setChatDraft,
  messageEndRef,
  demoMode,
  onSelect,
  onRespond,
  onCounterSubmit,
  onOpenCheckout,
  onSendMessage,
  onSimulatePartner,
  onGoBrowse,
}: {
  user: SkillProfile
  requests: SwapRequest[]
  selectedRequest?: SwapRequest
  selectedSwapId: string
  messages: ChatMessage[]
  chatDraft: string
  setChatDraft: (value: string) => void
  messageEndRef: RefObject<HTMLDivElement | null>
  demoMode: boolean
  onSelect: (request: SwapRequest) => void
  onRespond: (request: SwapRequest, action: 'accept' | 'reject') => void
  onCounterSubmit: (request: SwapRequest, terms: OfferTerms, message: string) => Promise<void>
  onOpenCheckout: (request: SwapRequest) => void
  onSendMessage: (event: FormEvent<HTMLFormElement>) => void
  onSimulatePartner?: (request: SwapRequest, mode: 'reply' | 'accept' | 'counter') => void
  onGoBrowse: () => void
}) {
  const [tab, setTab] = useState<DealTab>('all')

  const filtered = useMemo(() => {
    return requests.filter((req) => {
      if (tab === 'action') return requestTurn(req, user)
      if (tab === 'finalized') return req.status === 'accepted'
      if (tab === 'declined') return req.status === 'rejected'
      return true
    })
  }, [requests, tab, user])

  const actionCount = requests.filter((req) => requestTurn(req, user)).length
  const finalizedCount = requests.filter((req) => req.status === 'accepted').length

  return (
    <div className="page-stack">
      <section className="page-top">
        <div>
          <h1>Deals & Chat</h1>
          <p>
            Negotiate barter or cash terms, ask for details, finalize agreements, and open the payment gateway.
          </p>
        </div>
      </section>

      <div className="deals-workspace">
        <aside className="deals-sidebar" aria-label="Deal conversations">
          <div className="deals-sidebar-top">
            <div className="deals-tabs" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'all'}
                className={tab === 'all' ? 'active' : ''}
                onClick={() => setTab('all')}
              >
                All ({requests.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'action'}
                className={tab === 'action' ? 'active' : ''}
                onClick={() => setTab('action')}
              >
                Action ({actionCount})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'finalized'}
                className={tab === 'finalized' ? 'active' : ''}
                onClick={() => setTab('finalized')}
              >
                Finalized ({finalizedCount})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'declined'}
                className={tab === 'declined' ? 'active' : ''}
                onClick={() => setTab('declined')}
              >
                Declined
              </button>
            </div>
          </div>

          <div className="deals-list">
            {filtered.length > 0 ? (
              filtered.map((request) => {
                const other = personForRequest(request, user)
                const terms = currentTerms(request)
                const myTurn = requestTurn(request, user)
                const active = selectedSwapId === request._id

                const tagText =
                  request.status === 'accepted'
                    ? request.payment?.status === 'paid'
                      ? 'Paid'
                      : terms.kind === 'paid'
                        ? 'Pay due'
                        : 'Finalized'
                    : request.status === 'rejected'
                      ? 'Declined'
                      : myTurn
                        ? 'Your turn'
                        : 'Pending'

                const tagTone =
                  request.status === 'accepted'
                    ? request.payment?.status === 'paid' || terms.kind === 'barter'
                      ? 'pine'
                      : 'sand'
                    : request.status === 'rejected'
                      ? 'danger'
                      : myTurn
                        ? 'accent'
                        : 'neutral'

                return (
                  <button
                    key={request._id}
                    type="button"
                    className={active ? 'deal-thread-item deal-thread-item-active' : 'deal-thread-item'}
                    onClick={() => onSelect(request)}
                  >
                    <Avatar person={other} size="sm" />
                    <div className="deal-thread-body">
                      <div className="deal-thread-top">
                        <strong>{other.name}</strong>
                        <span className={`mini-pill mini-pill-${tagTone}`}>{tagText}</span>
                      </div>
                      <span className="deal-thread-skill">
                        {request.listing.skill} · {terms.kind === 'paid' ? 'Paid' : 'Barter'}
                      </span>
                      <span className="deal-thread-terms">{formatTermsLabel(terms, 'INR')}</span>
                    </div>
                  </button>
                )
              })
            ) : (
              <div className="deals-list-empty">
                <p>No conversations in this filter.</p>
                {requests.length === 0 && (
                  <button type="button" className="btn btn-glass btn-sm" onClick={onGoBrowse}>
                    Explore Marketplace
                  </button>
                )}
              </div>
            )}
          </div>
        </aside>

        <section className="deals-main">
          {selectedRequest ? (
            <DealChatbox
              key={`${selectedRequest._id}:${selectedRequest.status}:${selectedRequest.counterOffer?.createdAt || ''}`}
              user={user}
              request={selectedRequest}
              messages={messages}
              chatDraft={chatDraft}
              setChatDraft={setChatDraft}
              messageEndRef={messageEndRef}
              demoMode={demoMode}
              onRespond={onRespond}
              onCounterSubmit={onCounterSubmit}
              onOpenCheckout={onOpenCheckout}
              onSendMessage={onSendMessage}
              onSimulatePartner={onSimulatePartner}
            />
          ) : (
            <div className="deals-empty-pane">
              <div className="deals-empty-icon">
                <MessageIcon size={24} />
              </div>
              <h2>Select a deal conversation</h2>
              <p>
                Pick an active thread on the left to ask questions, propose barter or paid counteroffers, finalize terms, or complete mock payment.
              </p>
              {requests.length === 0 && (
                <button type="button" className="btn btn-blue" onClick={onGoBrowse}>
                  Browse Skills Marketplace
                </button>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

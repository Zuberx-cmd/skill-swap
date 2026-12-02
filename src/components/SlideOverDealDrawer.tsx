import { useState } from 'react'
import type { FormEvent, RefObject } from 'react'
import type {
  ChatMessage,
  Listing,
  OfferTerms,
  RateUnit,
  SkillProfile,
  SwapRequest,
} from '../types'
import {
  barterSkillChoices,
  currentTerms,
  formatMoney,
  formatPaymentMethod,
  formatPrice,
  formatTermsLabel,
  personForRequest,
  requestTurn,
  sameSkill,
  senderId,
  senderName,
} from '../utils/format'
import { Avatar } from './Avatar'
import {
  CheckIcon,
  CloseIcon,
  PlusIcon,
  QrCodeIcon,
  ReceiptIcon,
  SendIcon,
  SparklesIcon,
  ZapIcon,
} from './Icons'

const QUICK_QUESTIONS = [
  'Is this weekend available?',
  'Can we do a quick intro chat first?',
  'Would you trade for a skill swap?',
  'Ready to finalize!',
]

function classifyMessage(text: string): 'offer' | 'accepted' | 'payment' | 'chat' {
  if (text.startsWith('Proposed ') || text.startsWith('Counteroffer:')) return 'offer'
  if (text.startsWith('Finalized ')) return 'accepted'
  if (text.startsWith('Mock payment confirmed:')) return 'payment'
  return 'chat'
}

export function SlideOverDealDrawer({
  listing,
  user,
  activeSwap,
  messages,
  chatDraft,
  setChatDraft,
  messageEndRef,
  demoMode,
  onClose,
  onCreateOffer,
  onQuickAddTeachSkill,
  onRespond,
  onCounterSubmit,
  onOpenCheckout,
  onSendMessage,
  onSimulatePartner,
}: {
  listing: Listing
  user: SkillProfile
  activeSwap?: SwapRequest
  messages: ChatMessage[]
  chatDraft: string
  setChatDraft: (value: string) => void
  messageEndRef: RefObject<HTMLDivElement | null>
  demoMode: boolean
  onClose: () => void
  onCreateOffer: (listing: Listing, terms: OfferTerms, message: string) => Promise<void>
  onQuickAddTeachSkill: (skill: string) => Promise<void>
  onRespond: (request: SwapRequest, action: 'accept' | 'reject') => Promise<void>
  onCounterSubmit: (request: SwapRequest, terms: OfferTerms, message: string) => Promise<void>
  onOpenCheckout: (request: SwapRequest) => void
  onSendMessage: (event: FormEvent<HTMLFormElement>) => void
  onSimulatePartner?: (request: SwapRequest, mode: 'reply' | 'accept' | 'counter') => void
}) {
  const teacher = activeSwap ? activeSwap.teacher : listing.kind === 'teach' ? listing.owner : user
  const learner = activeSwap ? activeSwap.learner : listing.kind === 'teach' ? user : listing.owner
  const barterChoices = barterSkillChoices(listing, teacher, learner)

  const terms = activeSwap ? currentTerms(activeSwap) : null
  const canReply = activeSwap ? requestTurn(activeSwap, user) : false
  const isPaid = terms ? terms.kind === 'paid' : false
  const isPaidDone = activeSwap?.payment?.status === 'paid'
  const isLearner = activeSwap ? activeSwap.learner._id === user._id : listing.kind === 'teach'

  const acceptsPaid = listing.acceptsPaid !== false
  const acceptsBarter = listing.acceptsBarter !== false

  // Start-offer state (when no swap thread exists yet for this listing)
  const [offerKind, setOfferKind] = useState<'barter' | 'paid'>(
    acceptsPaid ? 'paid' : 'barter',
  )
  const [offerTradeSkill, setOfferTradeSkill] = useState(barterChoices[0] || '')
  const [offerAmount, setOfferAmount] = useState<number>(listing.price || 1500)
  const [offerRateUnit, setOfferRateUnit] = useState<RateUnit>(listing.rateUnit || 'session')
  const [openingNote, setOpeningNote] = useState('')
  const [startingOffer, setStartingOffer] = useState(false)

  // Counteroffer state (when an active swap exists)
  const [counterKind, setCounterKind] = useState<'barter' | 'paid'>(terms?.kind || 'paid')
  const [counterTradeSkill, setCounterTradeSkill] = useState(
    terms?.tradeSkill || barterChoices[0] || '',
  )
  const [counterAmount, setCounterAmount] = useState<number>(
    terms?.amount || listing.price || 1500,
  )
  const [counterRateUnit, setCounterRateUnit] = useState<RateUnit>(
    terms?.rateUnit || listing.rateUnit || 'session',
  )
  const [counterNote, setCounterNote] = useState('')
  const [submittingCounter, setSubmittingCounter] = useState(false)
  const [addingSkill, setAddingSkill] = useState('')

  const peer = activeSwap ? personForRequest(activeSwap, user) : listing.owner
  const ownerWants = listing.barterSkills.length ? listing.barterSkills : teacher.learnSkills
  const missingSuggestions = ownerWants.filter((skill) => !sameSkill(user.teachSkills, skill))

  async function handleQuickAdd(skill: string) {
    setAddingSkill(skill)
    try {
      await onQuickAddTeachSkill(skill)
      setOfferKind('barter')
      setOfferTradeSkill(skill)
      setCounterKind('barter')
      setCounterTradeSkill(skill)
    } finally {
      setAddingSkill('')
    }
  }

  async function handleStartSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (startingOffer) return
    setStartingOffer(true)
    try {
      const nextTerms: OfferTerms =
        offerKind === 'barter'
          ? { kind: 'barter', skill: listing.skill, tradeSkill: offerTradeSkill }
          : {
              kind: 'paid',
              skill: listing.skill,
              amount: Number(offerAmount),
              rateUnit: offerRateUnit,
            }
      await onCreateOffer(listing, nextTerms, openingNote.trim())
    } finally {
      setStartingOffer(false)
    }
  }

  async function handleCounterClick() {
    if (!activeSwap || !canReply || submittingCounter) return
    setSubmittingCounter(true)
    try {
      const nextTerms: OfferTerms =
        counterKind === 'barter'
          ? { kind: 'barter', skill: listing.skill, tradeSkill: counterTradeSkill }
          : {
              kind: 'paid',
              skill: listing.skill,
              amount: Number(counterAmount),
              rateUnit: counterRateUnit,
            }
      await onCounterSubmit(activeSwap, nextTerms, counterNote.trim())
      setCounterNote('')
    } finally {
      setSubmittingCounter(false)
    }
  }

  return (
    <aside className="slide-drawer" aria-label="Skill details and negotiation chatbox">
      {/* Dark Frosted Drawer Header */}
      <div className="drawer-header">
        <div className="drawer-peer">
          <Avatar person={peer} size="md" />
          <div>
            <strong>
              {peer.name} · {listing.skill}
            </strong>
            <span>
              {activeSwap
                ? 'Slide-over Deal Chat · Ask, Barter or Pay'
                : `${listing.kind === 'teach' ? 'Teaching' : 'Seeking'} · ${peer.location || 'Remote'}`}
            </span>
          </div>
        </div>

        <div className="drawer-head-right">
          <span className="drawer-terms-chip">
            {terms
              ? formatTermsLabel(terms, 'INR')
              : listing.price
                ? formatPrice(listing.price, listing.rateUnit, 'INR')
                : 'Open'}
          </span>
          <button
            type="button"
            className="drawer-close-btn"
            onClick={onClose}
            aria-label="Close drawer"
          >
            <CloseIcon size={16} />
          </button>
        </div>
      </div>

      {/* Progress Stepper */}
      <div className="drawer-stepper">
        <span className="step-done">1. Proposed</span>
        <span className={activeSwap && activeSwap.status !== 'pending' ? 'step-done' : 'step-todo'}>
          2. Negotiate
        </span>
        <span className={activeSwap?.status === 'accepted' ? 'step-done' : 'step-todo'}>
          3. Finalize {isPaid || (!activeSwap && offerKind === 'paid') ? '& Pay UPI' : 'Barter'}
        </span>
      </div>

      {/* Built-in Session Q&A Block */}
      {listing.qa && listing.qa.length > 0 && (
        <div className="drawer-qa-box">
          <span className="qa-box-label">Session Q&amp;A &amp; Details</span>
          <div className="qa-items">
            {listing.qa.map((item) => (
              <div key={item.q} className="qa-item">
                <strong>{item.q}</strong>
                <span>{item.a}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* EXISTING SWAP: Full Live Negotiation Chatbox + Finalize + Mock UPI Trigger */}
      {activeSwap && terms ? (
        <>
          {activeSwap.status === 'accepted' && isPaid && (
            <div className={`drawer-pay-banner ${isPaidDone ? 'paid' : 'due'}`}>
              {isPaidDone && activeSwap.payment ? (
                <>
                  <div>
                    <strong>
                      Paid {formatMoney(activeSwap.payment.amount, activeSwap.payment.currency)}
                    </strong>
                    <span>
                      {formatPaymentMethod(activeSwap.payment.method, activeSwap.payment)} ·{' '}
                      <code>{activeSwap.payment.transactionId}</code>
                    </span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-glass btn-xs"
                    onClick={() => onOpenCheckout(activeSwap)}
                  >
                    <ReceiptIcon size={13} />
                    <span>Receipt</span>
                  </button>
                </>
              ) : isLearner ? (
                <>
                  <div>
                    <strong>Terms Finalized!</strong>
                    <span>Pay {formatPrice(Number(terms.amount), terms.rateUnit, 'INR')} via Mock UPI</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-emerald btn-sm"
                    onClick={() => onOpenCheckout(activeSwap)}
                  >
                    <QrCodeIcon size={14} />
                    <span>Pay {formatMoney(Number(terms.amount || 0), 'INR')}</span>
                  </button>
                </>
              ) : (
                <div>
                  <strong>Finalized ({formatPrice(Number(terms.amount), terms.rateUnit, 'INR')})</strong>
                  <span>Awaiting {activeSwap.learner.name}’s Mock UPI payment.</span>
                </div>
              )}
            </div>
          )}

          {activeSwap.status === 'accepted' && !isPaid && (
            <div className="drawer-pay-banner paid">
              <div>
                <strong>Barter Finalized: {terms.tradeSkill} ⇄ {terms.skill}</strong>
                <span>Lock in your session date &amp; time in chat below.</span>
              </div>
            </div>
          )}

          {demoMode && activeSwap.status !== 'rejected' && onSimulatePartner && (
            <div className="drawer-demo-strip">
              <span>
                <SparklesIcon size={12} /> Demo:
              </span>
              <button type="button" className="mini-chip" onClick={() => onSimulatePartner(activeSwap, 'reply')}>
                Reply
              </button>
              {!canReply && (
                <>
                  <button type="button" className="mini-chip" onClick={() => onSimulatePartner(activeSwap, 'counter')}>
                    Counter
                  </button>
                  <button
                    type="button"
                    className="mini-chip mini-chip-green"
                    onClick={() => onSimulatePartner(activeSwap, 'accept')}
                  >
                    Accept
                  </button>
                </>
              )}
            </div>
          )}

          <div className="drawer-chat-stream" aria-live="polite">
            {messages.map((msg) => {
              const mine = senderId(msg) === user._id
              const author = mine ? 'You' : senderName(msg) || peer.name
              const kind = classifyMessage(msg.text)

              if (kind !== 'chat') {
                return (
                  <div key={msg._id} className={`drawer-event drawer-event-${kind}`}>
                    <div className="drawer-event-top">
                      <span>{author}</span>
                      <time>
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: 'numeric',
                          minute: '2-digit',
                        })}
                      </time>
                    </div>
                    <p>{msg.text}</p>
                  </div>
                )
              }

              return (
                <div key={msg._id} className={mine ? 'drawer-bubble mine' : 'drawer-bubble them'}>
                  {!mine && <span className="drawer-author">{author}</span>}
                  <p>{msg.text}</p>
                  <time>
                    {new Date(msg.createdAt).toLocaleTimeString([], {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </time>
                </div>
              )
            })}
            <div ref={messageEndRef} />
          </div>

          {canReply && (
            <div className="drawer-negotiate-panel">
              <div className="negotiate-panel-top">
                <strong>Propose Counter / Switch Mode</strong>
                <div className="seg-switch">
                  <button
                    type="button"
                    className={counterKind === 'paid' ? 'active' : ''}
                    disabled={!acceptsPaid}
                    onClick={() => setCounterKind('paid')}
                  >
                    Paid ₹
                  </button>
                  <button
                    type="button"
                    className={counterKind === 'barter' ? 'active' : ''}
                    disabled={!acceptsBarter || barterChoices.length === 0}
                    onClick={() => {
                      setCounterKind('barter')
                      setCounterTradeSkill(barterChoices[0] || '')
                    }}
                  >
                    Barter ⇄
                  </button>
                </div>
              </div>

              {counterKind === 'paid' ? (
                <div className="counter-grid-2">
                  <input
                    type="number"
                    min="1"
                    max="100000"
                    value={counterAmount}
                    onChange={(event) => setCounterAmount(Number(event.target.value))}
                    aria-label="Counter price in INR"
                  />
                  <select
                    value={counterRateUnit}
                    onChange={(event) => setCounterRateUnit(event.target.value as RateUnit)}
                    aria-label="Rate unit"
                  >
                    <option value="session">Per Session</option>
                    <option value="hour">Per Hour</option>
                    <option value="fixed">Per Project</option>
                  </select>
                </div>
              ) : (
                <select
                  className="drawer-select"
                  value={counterTradeSkill}
                  onChange={(event) => setCounterTradeSkill(event.target.value)}
                >
                  {barterChoices.map((skill) => (
                    <option key={skill} value={skill}>
                      Trade: {skill} ⇄ {listing.skill}
                    </option>
                  ))}
                </select>
              )}

              <input
                type="text"
                className="drawer-note-input"
                value={counterNote}
                onChange={(event) => setCounterNote(event.target.value)}
                placeholder="Optional counter note (e.g. Saturday 8 AM)…"
                maxLength={300}
              />

              <div className="drawer-action-grid">
                <button
                  type="button"
                  className="btn btn-emerald btn-sm"
                  onClick={() => void onRespond(activeSwap, 'accept')}
                >
                  <CheckIcon size={14} />
                  <span>
                    {isPaid && isLearner ? 'Finalize & Open Pay' : 'Finalize & Accept'}
                  </span>
                </button>
                <button
                  type="button"
                  className="btn btn-glass btn-sm"
                  disabled={submittingCounter || (counterKind === 'barter' ? !counterTradeSkill : counterAmount < 1)}
                  onClick={() => void handleCounterClick()}
                >
                  Send Counter
                </button>
              </div>
              <button
                type="button"
                className="drawer-decline-link"
                onClick={() => void onRespond(activeSwap, 'reject')}
              >
                Decline offer
              </button>
            </div>
          )}

          {activeSwap.status !== 'rejected' ? (
            <form className="drawer-compose" onSubmit={onSendMessage}>
              <div className="quick-q-row">
                {QUICK_QUESTIONS.map((q) => (
                  <button key={q} type="button" className="quick-q-chip" onClick={() => setChatDraft(q)}>
                    {q}
                  </button>
                ))}
              </div>
              <div className="drawer-compose-row">
                <input
                  value={chatDraft}
                  onChange={(event) => setChatDraft(event.target.value)}
                  maxLength={1500}
                  placeholder="Ask a detail question or confirm time…"
                />
                <button type="submit" className="btn btn-dark btn-sm" disabled={!chatDraft.trim()}>
                  <SendIcon size={14} />
                  <span>Send</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="drawer-closed-msg">This offer was declined.</div>
          )}
        </>
      ) : (
        /* NO SWAP YET: Pitch Offer / Barter & Start Chat right inside the Slide-over Drawer */
        <form onSubmit={handleStartSubmit} className="drawer-start-form">
          <div className="drawer-about-box">
            <p>{listing.description || 'No description provided.'}</p>
            <div className="drawer-skill-pills">
              {listing.owner.teachSkills.map((item) => (
                <span key={item} className="skill-chip">
                  Teaches: {item}
                </span>
              ))}
            </div>
          </div>

          <div className="negotiate-panel-top">
            <strong>Start from</strong>
            <div className="seg-switch">
              <button
                type="button"
                className={offerKind === 'barter' ? 'active' : ''}
                disabled={!acceptsBarter || barterChoices.length === 0}
                onClick={() => {
                  setOfferKind('barter')
                  setOfferTradeSkill(barterChoices[0] || '')
                }}
              >
                Barter ⇄
              </button>
              <button
                type="button"
                className={offerKind === 'paid' ? 'active' : ''}
                disabled={!acceptsPaid}
                onClick={() => setOfferKind('paid')}
              >
                Paid ₹
              </button>
            </div>
          </div>

          {acceptsPaid && acceptsBarter && (
            <p className="helper-note">
              Opening at the listed terms. Barter or ₹ can still be switched and negotiated in the chat.
            </p>
          )}

          {listing.acceptsBarter && barterChoices.length === 0 && (
            <div className="drawer-assist">
              <span>
                {ownerWants.length > 0
                  ? `${listing.owner.name.split(' ')[0]} wants: ${ownerWants.join(', ')}`
                  : 'Add matching skills to barter or send a ₹ offer.'}
              </span>
              {listing.kind === 'teach' && missingSuggestions.length > 0 && (
                <div className="assist-row">
                  {missingSuggestions.map((skill) => (
                    <button
                      key={skill}
                      type="button"
                      className="mini-chip mini-chip-green"
                      disabled={addingSkill === skill}
                      onClick={() => void handleQuickAdd(skill)}
                    >
                      <PlusIcon size={11} />
                      <span>I teach {skill}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {offerKind === 'barter' ? (
            <label className="field">
              <span>Skill you will teach in return</span>
              <select
                value={offerTradeSkill}
                onChange={(event) => setOfferTradeSkill(event.target.value)}
                required
              >
                {barterChoices.map((skill) => (
                  <option key={skill} value={skill}>
                    Your {skill} ⇄ Their {listing.skill}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <div className="counter-grid-2">
              <label className="field">
                <span>Offer Amount (₹ INR)</span>
                <input
                  type="number"
                  min="1"
                  max="100000"
                  value={offerAmount}
                  onChange={(event) => setOfferAmount(Number(event.target.value))}
                  required
                />
              </label>
              <label className="field">
                <span>Rate Applies Per</span>
                <select
                  value={offerRateUnit}
                  onChange={(event) => setOfferRateUnit(event.target.value as RateUnit)}
                >
                  <option value="session">Session</option>
                  <option value="hour">Hour</option>
                  <option value="fixed">Project</option>
                </select>
              </label>
            </div>
          )}

          <label className="field">
            <span>Ask details or introduce your proposal</span>
            <textarea
              rows={3}
              maxLength={300}
              value={openingNote}
              onChange={(event) => setOpeningNote(event.target.value)}
              placeholder={`Ask ${peer.name.split(' ')[0]} about timing, skill level, or barter scope…`}
            />
          </label>

          <button
            type="submit"
            className="btn btn-blue btn-full"
            disabled={startingOffer || (offerKind === 'barter' ? !offerTradeSkill : offerAmount < 1)}
          >
            <ZapIcon size={15} />
            <span>{startingOffer ? 'Opening Chat…' : 'Send Offer & Open Chat'}</span>
          </button>
        </form>
      )}
    </aside>
  )
}

import { useState } from 'react'
import type { FormEvent, RefObject } from 'react'
import type { ChatMessage, OfferTerms, RateUnit, SkillProfile, SwapRequest } from '../types'
import {
  barterSkillChoices,
  currentTerms,
  formatMoney,
  formatPaymentMethod,
  formatPrice,
  formatTermsLabel,
  personForRequest,
  requestTurn,
  senderId,
  senderName,
} from '../utils/format'
import { Avatar } from './Avatar'
import {
  CheckIcon,
  QrCodeIcon,
  ReceiptIcon,
  RepeatIcon,
  SendIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from './Icons'

const QUICK_PROMPTS = [
  'Is this weekend available?',
  'Can you share what skill level this suits?',
  'Would you prefer in-person or video call?',
  'Happy to finalize these terms!',
]

function classifyMessage(text: string): 'offer' | 'accepted' | 'payment' | 'chat' {
  if (text.startsWith('Proposed ') || text.startsWith('Counteroffer:')) return 'offer'
  if (text.startsWith('Finalized ')) return 'accepted'
  if (text.startsWith('Mock payment confirmed:')) return 'payment'
  return 'chat'
}

export function DealChatbox({
  user,
  request,
  messages,
  chatDraft,
  setChatDraft,
  messageEndRef,
  demoMode,
  onRespond,
  onCounterSubmit,
  onOpenCheckout,
  onSendMessage,
  onSimulatePartner,
}: {
  user: SkillProfile
  request: SwapRequest
  messages: ChatMessage[]
  chatDraft: string
  setChatDraft: (value: string) => void
  messageEndRef: RefObject<HTMLDivElement | null>
  demoMode: boolean
  onRespond: (request: SwapRequest, action: 'accept' | 'reject') => void
  onCounterSubmit: (request: SwapRequest, terms: OfferTerms, message: string) => Promise<void>
  onOpenCheckout: (request: SwapRequest) => void
  onSendMessage: (event: FormEvent<HTMLFormElement>) => void
  onSimulatePartner?: (request: SwapRequest, mode: 'reply' | 'accept' | 'counter') => void
}) {
  const other = personForRequest(request, user)
  const terms = currentTerms(request)
  const canReply = requestTurn(request, user)
  const isPaid = terms.kind === 'paid'
  const isPaidDone = request.payment?.status === 'paid'
  const isLearner = request.learner._id === user._id

  const barterChoices = barterSkillChoices(request.listing, request.teacher, request.learner)

  const [negotiateOpen, setNegotiateOpen] = useState(false)
  const [counterKind, setCounterKind] = useState<'barter' | 'paid'>(terms.kind)
  const [counterTradeSkill, setCounterTradeSkill] = useState(
    terms.tradeSkill || barterChoices[0] || '',
  )
  const [counterAmount, setCounterAmount] = useState<number>(terms.amount || request.listing.price || 1500)
  const [counterRateUnit, setCounterRateUnit] = useState<RateUnit>(
    terms.rateUnit || request.listing.rateUnit || 'session',
  )
  const [counterNote, setCounterNote] = useState('')
  const [submittingCounter, setSubmittingCounter] = useState(false)

  const steps = isPaid
    ? [
        { label: 'Proposed', done: true },
        { label: 'Negotiated', done: request.status !== 'pending' },
        { label: 'Finalized', done: request.status === 'accepted' },
        { label: 'Mock Paid', done: isPaidDone },
      ]
    : [
        { label: 'Proposed', done: true },
        { label: 'Negotiated', done: request.status !== 'pending' },
        { label: 'Barter Finalized', done: request.status === 'accepted' },
      ]

  const statusBadge =
    request.status === 'accepted'
      ? isPaid && !isPaidDone
        ? { label: 'Finalized · Pay via Mock UPI', tone: 'sand' }
        : { label: isPaid ? 'Finalized & Paid (Mock)' : 'Barter Finalized', tone: 'pine' }
      : request.status === 'rejected'
        ? { label: 'Declined', tone: 'danger' }
        : canReply
          ? { label: 'Your turn to respond', tone: 'accent' }
          : { label: `Waiting on ${other.name.split(' ')[0]}`, tone: 'neutral' }

  async function handleCounterForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canReply || submittingCounter) return
    setSubmittingCounter(true)
    try {
      const nextTerms: OfferTerms =
        counterKind === 'barter'
          ? { kind: 'barter', skill: request.listing.skill, tradeSkill: counterTradeSkill }
          : {
              kind: 'paid',
              skill: request.listing.skill,
              amount: Number(counterAmount),
              rateUnit: counterRateUnit,
            }
      await onCounterSubmit(request, nextTerms, counterNote.trim())
      setNegotiateOpen(false)
      setCounterNote('')
    } finally {
      setSubmittingCounter(false)
    }
  }

  return (
    <div className="chatbox">
      <header className="chatbox-header">
        <div className="chatbox-peer">
          <Avatar person={other} size="md" />
          <div className="chatbox-peer-meta">
            <div className="chatbox-peer-title">
              <h2>{other.name}</h2>
              <span className={`status-pill status-pill-${statusBadge.tone}`}>{statusBadge.label}</span>
            </div>
            <p>
              {request.listing.kind === 'teach' ? 'Teaching' : 'Seeking'}:{' '}
              <strong>{request.listing.skill}</strong>
              {other.location ? ` · ${other.location}` : ''}
            </p>
          </div>
        </div>

        <div className="chatbox-terms-box">
          <span className="terms-caption">
            {request.status === 'accepted' ? 'Finalized Terms' : 'Current Terms'}
          </span>
          <strong className="terms-headline">
            {isPaid ? <QrCodeIcon size={14} /> : <RepeatIcon size={14} />}
            <span>{formatTermsLabel(terms, 'INR')}</span>
          </strong>
        </div>
      </header>

      {request.status !== 'rejected' && (
        <div className="deal-stepper" aria-label="Deal progress">
          {steps.map((step, index) => (
            <div
              key={step.label}
              className={step.done ? 'stepper-step stepper-step-done' : 'stepper-step'}
            >
              <span className="stepper-dot">{step.done ? <CheckIcon size={11} /> : index + 1}</span>
              <span className="stepper-label">{step.label}</span>
            </div>
          ))}
        </div>
      )}

      {request.status === 'accepted' && isPaid && (
        <div className={`settlement-banner ${isPaidDone ? 'settlement-paid' : 'settlement-due'}`}>
          {isPaidDone && request.payment ? (
            <>
              <div className="settlement-info">
                <ShieldCheckIcon size={18} />
                <div>
                  <strong>
                    Mock Payment Complete · {formatMoney(request.payment.amount, request.payment.currency)}
                  </strong>
                  <span>
                    {formatPaymentMethod(request.payment.method, request.payment)} · Ref{' '}
                    <code className="mono-id">{request.payment.transactionId}</code>
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-glass btn-sm"
                onClick={() => onOpenCheckout(request)}
              >
                <ReceiptIcon size={14} />
                <span>View Receipt</span>
              </button>
            </>
          ) : isLearner ? (
            <>
              <div className="settlement-info">
                <QrCodeIcon size={18} />
                <div>
                  <strong>Deal Finalized · Payment Gateway Ready</strong>
                  <span>
                    Pay {formatPrice(Number(terms.amount), terms.rateUnit, 'INR')} via Mock UPI, Card, or Wallet.
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-emerald btn-sm"
                onClick={() => onOpenCheckout(request)}
              >
                <QrCodeIcon size={14} />
                <span>Pay {formatMoney(Number(terms.amount || 0), 'INR')}</span>
              </button>
            </>
          ) : (
            <div className="settlement-info">
              <QrCodeIcon size={18} />
              <div>
                <strong>Terms finalized ({formatPrice(Number(terms.amount), terms.rateUnit, 'INR')})</strong>
                <span>Waiting for {request.learner.name} to complete Mock UPI payment.</span>
              </div>
            </div>
          )}
        </div>
      )}

      {request.status === 'accepted' && !isPaid && (
        <div className="settlement-banner settlement-barter">
          <div className="settlement-info">
            <RepeatIcon size={18} />
            <div>
              <strong>Barter Swap Finalized: {terms.tradeSkill} ⇄ {terms.skill}</strong>
              <span>Use the chat below to lock in a date, time, and session format.</span>
            </div>
          </div>
        </div>
      )}

      {canReply && (
        <div className="negotiation-bar">
          <div className="negotiation-bar-copy">
            <strong>
              {request.status === 'countered' ? 'Counteroffer on the table' : 'Offer waiting for your decision'}
            </strong>
            <span>Finalize to accept terms (opens Mock UPI for paid deals), counter in chat, or decline.</span>
          </div>
          <div className="negotiation-bar-actions">
            <button
              type="button"
              className="btn btn-emerald btn-sm"
              onClick={() => onRespond(request, 'accept')}
            >
              <CheckIcon size={14} />
              <span>{isPaid && isLearner ? 'Finalize & Open Pay' : 'Finalize & Accept'}</span>
            </button>
            <button
              type="button"
              className={negotiateOpen ? 'btn btn-blue btn-sm' : 'btn btn-glass btn-sm'}
              onClick={() => setNegotiateOpen((prev) => !prev)}
            >
              <RepeatIcon size={14} />
              <span>{negotiateOpen ? 'Hide Counter' : 'Negotiate / Counter'}</span>
            </button>
            <button
              type="button"
              className="btn btn-ghost-danger btn-sm"
              onClick={() => onRespond(request, 'reject')}
            >
              Decline
            </button>
          </div>
        </div>
      )}

      {demoMode && request.status !== 'rejected' && onSimulatePartner && (
        <div className="demo-sim-bar">
          <span className="demo-sim-label">
            <SparklesIcon size={13} />
            Demo Sandbox Controls
          </span>
          <div className="demo-sim-actions">
            <button
              type="button"
              className="chip-btn"
              onClick={() => onSimulatePartner(request, 'reply')}
            >
              Simulate {other.name.split(' ')[0]} message
            </button>
            {!canReply && (request.status === 'pending' || request.status === 'countered') && (
              <>
                <button
                  type="button"
                  className="chip-btn"
                  onClick={() => onSimulatePartner(request, 'counter')}
                >
                  Simulate counteroffer
                </button>
                <button
                  type="button"
                  className="chip-btn chip-btn-pine"
                  onClick={() => onSimulatePartner(request, 'accept')}
                >
                  Simulate partner accepts
                </button>
              </>
            )}
          </div>
        </div>
      )}

      <div className="chat-timeline" aria-live="polite">
        <div className="chat-context-card">
          <span className="context-tag">
            {request.listing.kind === 'teach' ? 'Teaching Listing' : 'Learning Request'}
          </span>
          <strong>{request.listing.skill}</strong>
          <p>{request.listing.description || 'No listing description provided.'}</p>
        </div>

        {messages.map((message) => {
          const mine = senderId(message) === user._id
          const author = mine ? 'You' : senderName(message) || other.name
          const kind = classifyMessage(message.text)

          if (kind !== 'chat') {
            return (
              <div key={message._id} className={`timeline-event timeline-event-${kind}`}>
                <div className="timeline-event-head">
                  <span>{author}</span>
                  <time>
                    {new Date(message.createdAt).toLocaleTimeString([], {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </time>
                </div>
                <p>{message.text}</p>
              </div>
            )
          }

          return (
            <article key={message._id} className={mine ? 'bubble-row bubble-row-mine' : 'bubble-row'}>
              <div className={mine ? 'chat-bubble chat-bubble-mine' : 'chat-bubble'}>
                {!mine && <span className="bubble-author">{author}</span>}
                <p>{message.text}</p>
                <time>
                  {new Date(message.createdAt).toLocaleTimeString([], {
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </time>
              </div>
            </article>
          )
        })}
        <div ref={messageEndRef} />
      </div>

      {negotiateOpen && canReply && (
        <form className="inline-counter-drawer" onSubmit={handleCounterForm}>
          <div className="inline-counter-head">
            <strong>Propose new terms in chat</strong>
            <div className="segmented-mini">
              <button
                type="button"
                className={counterKind === 'barter' ? 'active' : ''}
                disabled={!request.listing.acceptsBarter || barterChoices.length === 0}
                onClick={() => {
                  setCounterKind('barter')
                  setCounterTradeSkill(barterChoices[0] || '')
                }}
              >
                Barter
              </button>
              <button
                type="button"
                className={counterKind === 'paid' ? 'active' : ''}
                disabled={request.listing.acceptsPaid === false}
                onClick={() => setCounterKind('paid')}
              >
                Paid (₹)
              </button>
            </div>
          </div>

          <div className="inline-counter-fields">
            {counterKind === 'barter' ? (
              <label className="field">
                <span>Trade skill offered</span>
                <select
                  value={counterTradeSkill}
                  onChange={(event) => setCounterTradeSkill(event.target.value)}
                  required
                >
                  {barterChoices.map((skill) => (
                    <option key={skill} value={skill}>
                      {skill}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <>
                <label className="field">
                  <span>Counter price (₹ INR)</span>
                  <input
                    type="number"
                    min="1"
                    max="100000"
                    value={counterAmount}
                    onChange={(event) => setCounterAmount(Number(event.target.value))}
                    required
                  />
                </label>
                <label className="field">
                  <span>Per</span>
                  <select
                    value={counterRateUnit}
                    onChange={(event) => setCounterRateUnit(event.target.value as RateUnit)}
                  >
                    <option value="session">Session</option>
                    <option value="hour">Hour</option>
                    <option value="fixed">Project</option>
                  </select>
                </label>
              </>
            )}

            <label className="field inline-counter-note">
              <span>Note to {other.name.split(' ')[0]}</span>
              <input
                type="text"
                maxLength={300}
                value={counterNote}
                onChange={(event) => setCounterNote(event.target.value)}
                placeholder="e.g., How about Saturday morning?"
              />
            </label>
          </div>

          <div className="inline-counter-actions">
            <button type="button" className="btn btn-glass btn-sm" onClick={() => setNegotiateOpen(false)}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-dark btn-sm"
              disabled={submittingCounter || (counterKind === 'barter' ? !counterTradeSkill : counterAmount < 1)}
            >
              {submittingCounter ? 'Sending…' : 'Send Counteroffer'}
            </button>
          </div>
        </form>
      )}

      {request.status !== 'rejected' ? (
        <form className="chat-composer" onSubmit={onSendMessage}>
          <div className="quick-prompts" aria-label="Quick detail questions">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className="prompt-chip"
                onClick={() => setChatDraft(prompt)}
              >
                {prompt}
              </button>
            ))}
          </div>
          <div className="chat-composer-row">
            <label htmlFor="deal-chat-input" className="visually-hidden">
              Message {other.name}
            </label>
            <textarea
              id="deal-chat-input"
              value={chatDraft}
              onChange={(event) => setChatDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault()
                  if (chatDraft.trim()) {
                    event.currentTarget.form?.requestSubmit()
                  }
                }
              }}
              maxLength={1500}
              rows={2}
              placeholder={`Ask ${other.name.split(' ')[0]} for details, scheduling, or barter ideas…`}
            />
            <button type="submit" className="btn btn-dark send-btn" disabled={!chatDraft.trim()}>
              <SendIcon size={15} />
              <span>Send</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="chat-closed-footer">
          This offer was declined. You can start a new offer from Explore Skills anytime.
        </div>
      )}
    </div>
  )
}

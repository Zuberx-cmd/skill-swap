import { useState } from 'react'
import type { FormEvent, RefObject } from 'react'
import type { ChatMessage, OfferTerms, RateUnit, SkillProfile, SwapRequest } from '../types'
import {
  barterSkillChoices,
  currentTerms,
  formatMoney,
  formatPaymentMethod,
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

  const firstName = other.name.split(' ')[0]
  const decided = request.status === 'accepted'
  const timeOf = (iso: string) =>
    new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })

  return (
    <>
      <section className="dr-chat" aria-label={`Conversation with ${other.name}`}>
        <header className="dr-chat-head">
          <Avatar person={other} size="md" />
          <div className="dr-chat-who">
            <h2>{other.name}</h2>
            <p>
              {request.listing.skill}
              {other.location ? ` · ${other.location}` : ''}
            </p>
          </div>
          <span className={`dr-status dr-status-${statusBadge.tone}`}>{statusBadge.label}</span>
        </header>

        <div className="dr-timeline" aria-live="polite">
          {messages.map((message) => {
            const mine = senderId(message) === user._id
            const author = mine ? 'You' : senderName(message) || other.name
            const kind = classifyMessage(message.text)

            if (kind !== 'chat') {
              return (
                <div key={message._id} className={`dr-event dr-event-${kind}`}>
                  <span>
                    {author} · {timeOf(message.createdAt)}
                  </span>
                  <p>{message.text}</p>
                </div>
              )
            }

            return (
              <div key={message._id} className={mine ? 'dr-msg dr-msg-mine' : 'dr-msg'}>
                <p>{message.text}</p>
                <time>{timeOf(message.createdAt)}</time>
              </div>
            )
          })}
          <div ref={messageEndRef} />
        </div>

        {request.status !== 'rejected' ? (
          <form className="dr-composer" onSubmit={onSendMessage}>
            {messages.length < 4 && (
              <div className="dr-suggest">
                {QUICK_PROMPTS.slice(0, 3).map((prompt) => (
                  <button key={prompt} type="button" onClick={() => setChatDraft(prompt)}>
                    {prompt}
                  </button>
                ))}
              </div>
            )}
            <div className="dr-composer-row">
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
                    if (chatDraft.trim()) event.currentTarget.form?.requestSubmit()
                  }
                }}
                maxLength={1500}
                rows={1}
                placeholder={`Message ${firstName}`}
              />
              <button type="submit" className="btn btn-blue" disabled={!chatDraft.trim()} aria-label="Send message">
                <SendIcon size={16} />
              </button>
            </div>
          </form>
        ) : (
          <div className="dr-closed">This offer was declined. You can start a new one from Explore.</div>
        )}
      </section>

      <aside className="dr-panel" aria-label="Deal terms">
        <div className="dr-block">
          <span className="dr-label">{decided ? 'Agreed terms' : 'Current terms'}</span>
          {isPaid ? (
            <div className="dr-terms">
              <strong>{formatMoney(Number(terms.amount || 0), 'INR')}</strong>
              <span>per {terms.rateUnit === 'fixed' ? 'project' : terms.rateUnit}</span>
            </div>
          ) : (
            <div className="dr-terms dr-terms-barter">
              <strong>{terms.tradeSkill}</strong>
              <RepeatIcon size={15} />
              <strong>{terms.skill}</strong>
            </div>
          )}
          <p className="dr-fine">
            {request.listing.kind === 'teach' ? 'Teaching' : 'Learning'} {request.listing.skill}
          </p>
        </div>

        {request.status !== 'rejected' && (
          <ol className="dr-steps" aria-label="Deal progress">
            {steps.map((step) => (
              <li key={step.label} className={step.done ? 'done' : ''}>
                <span>{step.done ? <CheckIcon size={11} /> : null}</span>
                {step.label}
              </li>
            ))}
          </ol>
        )}

        <div className="dr-block dr-actions">
          {canReply && (
            <>
              <button type="button" className="btn btn-blue btn-full" onClick={() => onRespond(request, 'accept')}>
                <CheckIcon size={15} />
                <span>{isPaid && isLearner ? 'Accept and pay' : 'Accept terms'}</span>
              </button>
              <button
                type="button"
                className="btn btn-glass btn-full"
                onClick={() => setNegotiateOpen((prev) => !prev)}
              >
                <RepeatIcon size={15} />
                <span>{negotiateOpen ? 'Close counter' : 'Counter offer'}</span>
              </button>
              <button type="button" className="dr-link dr-link-danger" onClick={() => onRespond(request, 'reject')}>
                Decline
              </button>
            </>
          )}

          {decided && isPaid && !isPaidDone && isLearner && (
            <button type="button" className="btn btn-cta btn-full" onClick={() => onOpenCheckout(request)}>
              <QrCodeIcon size={15} />
              <span>Pay {formatMoney(Number(terms.amount || 0), 'INR')}</span>
            </button>
          )}
          {decided && isPaid && !isPaidDone && !isLearner && (
            <p className="dr-fine">Waiting for {request.learner.name} to pay.</p>
          )}
          {decided && isPaidDone && request.payment && (
            <div className="dr-receipt">
              <ShieldCheckIcon size={16} />
              <div>
                <strong>Paid {formatMoney(request.payment.amount, request.payment.currency)}</strong>
                <span>{formatPaymentMethod(request.payment.method, request.payment)}</span>
                <code className="mono-id">{request.payment.transactionId}</code>
              </div>
              <button type="button" className="dr-link" onClick={() => onOpenCheckout(request)}>
                <ReceiptIcon size={13} /> Receipt
              </button>
            </div>
          )}
          {decided && !isPaid && (
            <p className="dr-fine">Barter agreed. Use the chat to settle the date and format.</p>
          )}
          {!canReply && !decided && request.status !== 'rejected' && (
            <p className="dr-fine">Waiting on {firstName} to respond.</p>
          )}

          {negotiateOpen && canReply && (
            <form className="dr-counter" onSubmit={handleCounterForm}>
              <div className="dr-seg">
                <button
                  type="button"
                  className={counterKind === 'barter' ? 'on' : ''}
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
                  className={counterKind === 'paid' ? 'on' : ''}
                  disabled={request.listing.acceptsPaid === false}
                  onClick={() => setCounterKind('paid')}
                >
                  Pay in ₹
                </button>
              </div>
              {counterKind === 'barter' ? (
                <label className="field">
                  <span>You offer</span>
                  <select value={counterTradeSkill} onChange={(e) => setCounterTradeSkill(e.target.value)} required>
                    {barterChoices.map((skill) => (
                      <option key={skill} value={skill}>
                        {skill}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <div className="field-row-2">
                  <label className="field">
                    <span>Amount (₹)</span>
                    <input
                      type="number"
                      min="1"
                      max="100000"
                      value={counterAmount}
                      onChange={(e) => setCounterAmount(Number(e.target.value))}
                      required
                    />
                  </label>
                  <label className="field">
                    <span>Per</span>
                    <select value={counterRateUnit} onChange={(e) => setCounterRateUnit(e.target.value as RateUnit)}>
                      <option value="session">Session</option>
                      <option value="hour">Hour</option>
                      <option value="fixed">Project</option>
                    </select>
                  </label>
                </div>
              )}
              <label className="field">
                <span>Note</span>
                <input
                  type="text"
                  maxLength={300}
                  value={counterNote}
                  onChange={(e) => setCounterNote(e.target.value)}
                  placeholder="Optional"
                />
              </label>
              <button
                type="submit"
                className="btn btn-blue btn-full"
                disabled={submittingCounter || (counterKind === 'barter' ? !counterTradeSkill : counterAmount < 1)}
              >
                {submittingCounter ? 'Sending…' : 'Send counter'}
              </button>
            </form>
          )}
        </div>

        {request.listing.description && (
          <div className="dr-block">
            <span className="dr-label">About this listing</span>
            <p className="dr-fine">{request.listing.description}</p>
          </div>
        )}

        {demoMode && request.status !== 'rejected' && onSimulatePartner && (
          <details className="dr-demo">
            <summary>
              <SparklesIcon size={12} /> Demo tools
            </summary>
            <button type="button" onClick={() => onSimulatePartner(request, 'reply')}>
              {firstName} sends a message
            </button>
            {!canReply && (request.status === 'pending' || request.status === 'countered') && (
              <>
                <button type="button" onClick={() => onSimulatePartner(request, 'counter')}>
                  {firstName} counters
                </button>
                <button type="button" onClick={() => onSimulatePartner(request, 'accept')}>
                  {firstName} accepts
                </button>
              </>
            )}
          </details>
        )}
      </aside>
    </>
  )
}

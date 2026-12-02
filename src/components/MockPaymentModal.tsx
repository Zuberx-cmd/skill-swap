import { useState } from 'react'
import type { FormEvent } from 'react'
import type { MockPayment, PaymentMethod, SwapRequest } from '../types'
import {
  currentTerms,
  formatMoneyDecimal,
  formatPaymentMethod,
  formatPrice,
} from '../utils/format'
import {
  BankIcon,
  CheckIcon,
  CloseIcon,
  CreditCardIcon,
  QrCodeIcon,
  ShieldCheckIcon,
  WalletIcon,
  ZapIcon,
} from './Icons'

const MOCK_UPI_APPS = [
  { id: 'GPay', label: 'GPay (Mock)', handle: '@okaxis' },
  { id: 'PhonePe', label: 'PhonePe', handle: '@ybl' },
  { id: 'Paytm', label: 'Paytm', handle: '@paytm' },
  { id: 'BHIM', label: 'BHIM UPI', handle: '@upi' },
] as const

export function MockPaymentModal({
  request,
  isPaying,
  onClose,
  onConfirmPay,
}: {
  request: SwapRequest
  isPaying: boolean
  onClose: () => void
  onConfirmPay: (
    request: SwapRequest,
    method: PaymentMethod,
    details?: { upiId?: string; upiApp?: string },
  ) => Promise<MockPayment | undefined>
}) {
  const terms = currentTerms(request)
  const amount = Number(terms.amount || 0)

  const [method, setMethod] = useState<PaymentMethod>(request.payment?.method || 'upi')
  const [upiApp, setUpiApp] = useState<string>(request.payment?.upiApp || 'GPay')
  const defaultHandle = (request.learner.name || 'alex.morgan')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.|\.$/g, '')
  const [upiId, setUpiId] = useState<string>(request.payment?.upiId || `${defaultHandle}@okaxis`)
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242')
  const [cardExpiry, setCardExpiry] = useState('12/30')
  const [cardCvc, setCardCvc] = useState('424')
  const [cardHolder, setCardHolder] = useState(request.learner.name || 'Alex Morgan')
  const [selectedBank, setSelectedBank] = useState('HDFC Mock Netbanking')
  const [receipt, setReceipt] = useState<MockPayment | undefined>(request.payment)

  const validVpa = /^[a-z0-9._-]{2,}@[a-z]{2,}$/i.test(upiId.trim())

  function pickUpiApp(appId: string, handle: string) {
    setUpiApp(appId)
    const prefix = upiId.split('@')[0] || defaultHandle
    setUpiId(`${prefix}${handle}`)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (receipt || isPaying) return
    if (method === 'upi' && !validVpa) return
    const result = await onConfirmPay(request, method, {
      upiId: method === 'upi' ? upiId.trim() : undefined,
      upiApp: method === 'upi' ? upiApp : undefined,
    })
    if (result) {
      setReceipt(result)
    }
  }

  return (
    <div
      className="dialog-backdrop gateway-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        className="rzp-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gateway-title"
      >
        {/* Left Midnight Summary Pane */}
        <aside className="rzp-left">
          <div className="rzp-brand">
            <strong>Swapmeet Pay</strong>
            <span className="rzp-test">MOCK GATEWAY</span>
          </div>

          <div>
            <span className="rzp-sub">Paying {request.teacher.name}</span>
            <div className="rzp-amt">{formatMoneyDecimal(amount, 'INR')}</div>
            <span className="rzp-sub">
              {terms.skill} · {formatPrice(amount, terms.rateUnit, 'INR')}
            </span>
          </div>

          <div className="rzp-breakdown">
            <div className="rzp-row">
              <span>Skill Session</span>
              <strong>{formatMoneyDecimal(amount, 'INR')}</strong>
            </div>
            <div className="rzp-row">
              <span>Gateway Fee (Mock)</span>
              <strong>₹0.00</strong>
            </div>
            <div className="rzp-row rzp-row-total">
              <strong>Total Payable</strong>
              <strong className="rzp-total-amt">{formatMoneyDecimal(amount, 'INR')}</strong>
            </div>
          </div>

          <div className="rzp-trust">
            <ShieldCheckIcon size={15} />
            <span>256-bit Simulated Sandbox · No real UPI debit or card charge occurs.</span>
          </div>
        </aside>

        {/* Right Interactive Gateway Pane */}
        <div className="rzp-right">
          <div className="rzp-right-head">
            <div>
              <h2 id="gateway-title">
                {receipt ? 'Mock Payment Receipt' : 'Complete Mock Payment'}
              </h2>
              <p>
                {receipt
                  ? 'Simulated UTR confirmed and logged inside your Deal Chat.'
                  : 'Choose Mock UPI, Card, Wallet, or Netbanking'}
              </p>
            </div>
            <button
              type="button"
              className="icon-close-btn"
              onClick={onClose}
              aria-label="Close payment gateway"
            >
              <CloseIcon size={17} />
            </button>
          </div>

          {receipt ? (
            <div className="gateway-receipt">
              <div className="gateway-success-banner">
                <span className="gateway-success-icon">
                  <CheckIcon size={20} />
                </span>
                <div>
                  <strong>
                    {formatMoneyDecimal(receipt.amount, receipt.currency)} Paid (Mock)
                  </strong>
                  <span>Confirmed on {new Date(receipt.paidAt).toLocaleString()}</span>
                </div>
              </div>

              <div className="receipt-details">
                <div className="receipt-line">
                  <span>Skill</span>
                  <strong>{terms.skill}</strong>
                </div>
                <div className="receipt-line">
                  <span>Instructor</span>
                  <strong>{request.teacher.name}</strong>
                </div>
                <div className="receipt-line">
                  <span>Learner</span>
                  <strong>{request.learner.name}</strong>
                </div>
                <div className="receipt-line">
                  <span>Payment Method</span>
                  <strong>{formatPaymentMethod(receipt.method, receipt)}</strong>
                </div>
                <div className="receipt-line">
                  <span>Mock UTR / Ref</span>
                  <code className="mono-badge">{receipt.transactionId}</code>
                </div>
              </div>

              <button type="button" className="btn btn-dark btn-full btn-lg" onClick={onClose}>
                Done — Return to Deal Chat
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="rzp-form">
              <div className="rzp-tabs" role="tablist" aria-label="Payment method">
                <button
                  type="button"
                  role="tab"
                  aria-selected={method === 'upi'}
                  className={method === 'upi' ? 'rzp-tab on' : 'rzp-tab'}
                  onClick={() => setMethod('upi')}
                >
                  <QrCodeIcon size={15} />
                  <span>UPI / QR</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={method === 'card'}
                  className={method === 'card' ? 'rzp-tab on' : 'rzp-tab'}
                  onClick={() => setMethod('card')}
                >
                  <CreditCardIcon size={15} />
                  <span>Card</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={method === 'wallet'}
                  className={method === 'wallet' ? 'rzp-tab on' : 'rzp-tab'}
                  onClick={() => setMethod('wallet')}
                >
                  <WalletIcon size={15} />
                  <span>Wallet</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={method === 'bank'}
                  className={method === 'bank' ? 'rzp-tab on' : 'rzp-tab'}
                  onClick={() => setMethod('bank')}
                >
                  <BankIcon size={15} />
                  <span>Netbanking</span>
                </button>
              </div>

              {method === 'upi' && (
                <div className="upi-box">
                  <div className="qr-card">
                    <svg width="120" height="120" viewBox="0 0 24 24" fill="#0f172a" aria-hidden="true">
                      <rect x="2" y="2" width="7" height="7" rx="1" fill="none" stroke="#0f172a" strokeWidth="2" />
                      <rect x="4" y="4" width="3" height="3" />
                      <rect x="15" y="2" width="7" height="7" rx="1" fill="none" stroke="#0f172a" strokeWidth="2" />
                      <rect x="17" y="4" width="3" height="3" />
                      <rect x="2" y="15" width="7" height="7" rx="1" fill="none" stroke="#0f172a" strokeWidth="2" />
                      <rect x="4" y="17" width="3" height="3" />
                      <rect x="11" y="3" width="2" height="4" />
                      <rect x="11" y="9" width="3" height="3" />
                      <rect x="3" y="11" width="5" height="2" />
                      <rect x="15" y="11" width="3" height="2" />
                      <rect x="19" y="12" width="3" height="5" />
                      <rect x="11" y="15" width="3" height="3" />
                      <rect x="15" y="17" width="2" height="5" />
                      <rect x="19" y="19" width="3" height="3" />
                    </svg>
                    <span>MOCK UPI QR</span>
                  </div>

                  <div className="upi-controls">
                    <span className="upi-label">Quick-Pay Mock UPI App</span>
                    <div className="upi-apps">
                      {MOCK_UPI_APPS.map((app) => (
                        <button
                          key={app.id}
                          type="button"
                          className={upiApp === app.id ? 'upi-app on' : 'upi-app'}
                          onClick={() => pickUpiApp(app.id, app.handle)}
                        >
                          <span>{app.label}</span>
                          <span>{upiApp === app.id ? '●' : '○'}</span>
                        </button>
                      ))}
                    </div>

                    <label className="field">
                      <span>Or Enter Mock UPI ID</span>
                      <div className={`vpa-input-wrap ${validVpa ? 'valid' : 'invalid'}`}>
                        <input
                          type="text"
                          value={upiId}
                          onChange={(event) => setUpiId(event.target.value)}
                          placeholder="yourname@okaxis"
                          maxLength={80}
                          required
                        />
                        <span className="vpa-status">
                          {validVpa ? '✓ Verified Mock VPA' : 'Enter name@bank'}
                        </span>
                      </div>
                    </label>
                  </div>
                </div>
              )}

              {method === 'card' && (
                <div className="gateway-card-fields">
                  <div className="test-card-notice">
                    Pre-filled with safe sandbox test card details (no real card needed).
                  </div>
                  <label className="field">
                    <span>Card number</span>
                    <input
                      type="text"
                      value={cardNumber}
                      onChange={(event) => setCardNumber(event.target.value)}
                      maxLength={23}
                      required
                    />
                  </label>
                  <div className="field-row-2">
                    <label className="field">
                      <span>Expiry</span>
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={(event) => setCardExpiry(event.target.value)}
                        maxLength={7}
                        required
                      />
                    </label>
                    <label className="field">
                      <span>CVC</span>
                      <input
                        type="text"
                        value={cardCvc}
                        onChange={(event) => setCardCvc(event.target.value)}
                        maxLength={4}
                        required
                      />
                    </label>
                  </div>
                  <label className="field">
                    <span>Cardholder name</span>
                    <input
                      type="text"
                      value={cardHolder}
                      onChange={(event) => setCardHolder(event.target.value)}
                      maxLength={60}
                      required
                    />
                  </label>
                </div>
              )}

              {method === 'wallet' && (
                <div className="gateway-alt-box">
                  <div className="alt-box-head">
                    <WalletIcon size={18} />
                    <div>
                      <strong>Swapmeet Demo Wallet</strong>
                      <span>Instant settlement with ₹0 gateway fee</span>
                    </div>
                  </div>
                  <div className="alt-balance-row">
                    <span>Available mock balance</span>
                    <strong>₹50,000.00</strong>
                  </div>
                  <div className="alt-balance-row">
                    <span>Balance after payment</span>
                    <strong>{formatMoneyDecimal(Math.max(0, 50000 - amount), 'INR')}</strong>
                  </div>
                </div>
              )}

              {method === 'bank' && (
                <div className="gateway-alt-box">
                  <div className="alt-box-head">
                    <BankIcon size={18} />
                    <div>
                      <strong>Instant Mock Netbanking</strong>
                      <span>Select a simulated bank account</span>
                    </div>
                  </div>
                  <select
                    className="bank-select"
                    value={selectedBank}
                    onChange={(event) => setSelectedBank(event.target.value)}
                  >
                    <option value="HDFC Mock Netbanking">HDFC Mock Netbanking</option>
                    <option value="ICICI Mock Netbanking">ICICI Mock Netbanking</option>
                    <option value="SBI Mock Netbanking">SBI Mock Netbanking</option>
                    <option value="Axis Mock Netbanking">Axis Mock Netbanking</option>
                  </select>
                </div>
              )}

              <div className="rzp-actions">
                <button
                  type="submit"
                  className="btn btn-emerald btn-full btn-lg"
                  disabled={isPaying || (method === 'upi' && !validVpa)}
                >
                  <ZapIcon size={16} />
                  <span>
                    {isPaying
                      ? 'Authorizing Mock Payment…'
                      : method === 'upi'
                        ? `Pay ${formatMoneyDecimal(amount, 'INR')} via Mock UPI`
                        : `Pay ${formatMoneyDecimal(amount, 'INR')} (Mock)`}
                  </span>
                </button>
                <span className="rzp-footnote">
                  Generates instant mock UTR &amp; logs receipt in Deal Chat
                </span>
              </div>
            </form>
          )}
        </div>
      </section>
    </div>
  )
}

import { randomUUID } from 'node:crypto'

const ALLOWED_METHODS = new Set(['upi', 'card', 'wallet', 'bank'])
const ALLOWED_CURRENCIES = new Set(['USD', 'INR'])

export function simulateMockPayment(
  amount,
  method = 'card',
  currency = 'USD',
  details = {},
) {
  if (!Number.isFinite(amount) || amount < 1 || amount > 100000) {
    throw new RangeError('Mock payment amount must be between 1 and 100000.')
  }

  const normalizedMethod = ALLOWED_METHODS.has(method) ? method : 'card'
  const normalizedCurrency = ALLOWED_CURRENCIES.has(currency) ? currency : 'USD'

  return {
    provider: 'mock',
    method: normalizedMethod,
    transactionId: `mock_${randomUUID()}`,
    status: 'paid',
    amount,
    currency: normalizedCurrency,
    upiId:
      normalizedMethod === 'upi' && typeof details.upiId === 'string'
        ? details.upiId.trim().slice(0, 80)
        : undefined,
    upiApp:
      normalizedMethod === 'upi' && typeof details.upiApp === 'string'
        ? details.upiApp.trim().slice(0, 30)
        : undefined,
    paidAt: new Date(),
  }
}

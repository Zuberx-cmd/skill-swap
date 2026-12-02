import assert from 'node:assert/strict'
import test from 'node:test'
import { simulateMockPayment } from '../src/mock-payment.js'

test('mock payment returns a simulated receipt without payment credentials', () => {
  const payment = simulateMockPayment(25.5)

  assert.equal(payment.provider, 'mock')
  assert.equal(payment.method, 'card')
  assert.match(payment.transactionId, /^mock_[0-9a-f-]{36}$/)
  assert.equal(payment.status, 'paid')
  assert.equal(payment.amount, 25.5)
  assert.equal(payment.currency, 'USD')
  assert.ok(payment.paidAt instanceof Date)
})

test('mock payment records supported payment methods and falls back safely', () => {
  assert.equal(simulateMockPayment(40, 'wallet').method, 'wallet')
  assert.equal(simulateMockPayment(40, 'bank').method, 'bank')
  const upi = simulateMockPayment(1800, 'upi', 'INR', { upiId: 'alex@okaxis', upiApp: 'GPay' })
  assert.equal(upi.method, 'upi')
  assert.equal(upi.currency, 'INR')
  assert.equal(upi.upiId, 'alex@okaxis')
  assert.equal(upi.upiApp, 'GPay')
  assert.equal(simulateMockPayment(40, 'unknown').method, 'card')
})

test('mock payment rejects amounts outside supported offer limits', () => {
  assert.throws(() => simulateMockPayment(0), RangeError)
  assert.throws(() => simulateMockPayment(100001), RangeError)
})

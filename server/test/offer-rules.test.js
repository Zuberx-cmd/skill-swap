import assert from 'node:assert/strict'
import test from 'node:test'
import {
  canActOnOffer,
  counterMessageText,
  validOfferTerms,
} from '../src/offer-rules.js'

const learner = {
  teachSkills: ['Figma'],
  learnSkills: ['Photography'],
}

const teacher = {
  teachSkills: ['Photography'],
  learnSkills: ['Figma'],
}

const listing = {
  kind: 'teach',
  skill: 'Photography',
  acceptsBarter: true,
  barterSkills: ['Figma'],
}

test('barter requires a skill match in both directions', () => {
  const terms = {
    kind: 'barter',
    skill: 'photography',
    tradeSkill: 'Figma',
  }

  assert.equal(validOfferTerms(terms, teacher, learner, listing), true)
  assert.equal(
    validOfferTerms({ ...terms, tradeSkill: 'Writing' }, teacher, learner, listing),
    false,
  )
})

test('paid lesson requires a listed teaching skill, valid rate, and listing accepting paid offers', () => {
  const terms = {
    kind: 'paid',
    skill: 'Photography',
    amount: 25,
    rateUnit: 'session',
  }

  assert.equal(validOfferTerms(terms, teacher, learner, listing), true)
  assert.equal(validOfferTerms(terms, teacher, learner, { ...listing, acceptsPaid: false }), false)
  assert.equal(validOfferTerms({ ...terms, amount: 0 }, teacher, learner, listing), false)
  assert.equal(validOfferTerms({ ...terms, skill: 'Cooking' }, teacher, learner, listing), false)
})

test('only the recipient can answer the first offer', () => {
  const offer = { from: 'learner', to: 'teacher', status: 'pending' }

  assert.equal(canActOnOffer(offer, 'teacher'), true)
  assert.equal(canActOnOffer(offer, 'learner'), false)
})

test('a counteroffer gives the other participant the next turn', () => {
  const offer = {
    from: 'learner',
    to: 'teacher',
    status: 'countered',
    counterOffer: { counterBy: 'teacher' },
  }

  assert.equal(canActOnOffer(offer, 'learner'), true)
  assert.equal(canActOnOffer(offer, 'teacher'), false)
})

test('counteroffer chat keeps the proposed terms with an optional note', () => {
  assert.equal(
    counterMessageText({
      kind: 'barter',
      tradeSkill: 'Figma',
      skill: 'Photography',
    }),
    'Counteroffer: Figma in exchange for Photography.',
  )
  assert.equal(
    counterMessageText(
      { kind: 'paid', amount: 25, rateUnit: 'hour', skill: 'Photography' },
      'Tuesday works for me.',
    ),
    'Counteroffer: $25 / hour for Photography. Tuesday works for me.',
  )
})

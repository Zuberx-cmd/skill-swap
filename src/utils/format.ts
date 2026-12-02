import type {
  ChatMessage,
  CurrencyCode,
  Listing,
  OfferTerms,
  PaymentMethod,
  RateUnit,
  SkillProfile,
  SwapRequest,
} from '../types'

export function sameSkill(list: string[], skill: string) {
  return list.some((item) => item.toLowerCase() === skill.toLowerCase())
}

export function barterSkillChoices(listing: Listing, teacher: SkillProfile, learner: SkillProfile) {
  return learner.teachSkills.filter(
    (skill) =>
      sameSkill(teacher.learnSkills, skill) &&
      (listing.barterSkills.length === 0 ||
        listing.barterSkills.some((wanted) => wanted.toLowerCase() === skill.toLowerCase())),
  )
}

export function primaryBarterMatch(listing: Listing, currentUser: SkillProfile) {
  if (listing.owner._id === currentUser._id || !listing.acceptsBarter) return null
  const teacher = listing.kind === 'teach' ? listing.owner : currentUser
  const learner = listing.kind === 'teach' ? currentUser : listing.owner
  const choices = barterSkillChoices(listing, teacher, learner)
  if (!choices.length) return null
  return listing.kind === 'teach'
    ? { give: choices[0], get: listing.skill }
    : { give: listing.skill, get: choices[0] }
}

export function isMutualMatch(listing: Listing, currentUser: SkillProfile) {
  return Boolean(primaryBarterMatch(listing, currentUser))
}

export function memberInitials(name: string) {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'SM'
  )
}

export function personForRequest(request: SwapRequest, user: SkillProfile) {
  return request.from._id === user._id ? request.to : request.from
}

export function currentTerms(request: SwapRequest): OfferTerms {
  if (request.status === 'accepted' && request.agreedTerms) return request.agreedTerms
  if (request.status === 'countered' && request.counterOffer) return request.counterOffer.terms
  return request.terms
}

export function idForCounter(request: SwapRequest) {
  if (!request.counterOffer) return ''
  return typeof request.counterOffer.counterBy === 'string'
    ? request.counterOffer.counterBy
    : request.counterOffer.counterBy._id
}

export function requestTurn(request: SwapRequest, user: SkillProfile) {
  if (request.status === 'pending') return request.to._id === user._id
  if (request.status === 'countered') return idForCounter(request) !== user._id
  return false
}

export function formatMoney(amount: number, currency: CurrencyCode = 'INR') {
  const num = Number(amount || 0)
  if (currency === 'USD') {
    return `$${num.toLocaleString('en-US', { minimumFractionDigits: num % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`
  }
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: num % 1 === 0 ? 0 : 2, maximumFractionDigits: 2 })}`
}

export function formatMoneyDecimal(amount: number, currency: CurrencyCode = 'INR') {
  const num = Number(amount || 0)
  if (currency === 'USD') {
    return `$${num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
  }
  return `₹${num.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function formatPrice(price: number, unit: RateUnit = 'session', currency: CurrencyCode = 'INR') {
  const rate = unit === 'hour' ? 'hr' : unit === 'fixed' ? 'project' : 'session'
  return `${formatMoney(price, currency)} / ${rate}`
}

export function formatTermsLabel(terms: OfferTerms, currency: CurrencyCode = 'INR') {
  return terms.kind === 'barter'
    ? `${terms.tradeSkill} ⇄ ${terms.skill}`
    : formatPrice(Number(terms.amount || 0), terms.rateUnit || 'session', currency)
}

export function counterMessageText(
  terms: OfferTerms,
  message: string,
  currency: CurrencyCode = 'INR',
) {
  const summary =
    terms.kind === 'paid'
      ? `Counteroffer: ${formatPrice(Number(terms.amount), terms.rateUnit || 'session', currency)} for ${terms.skill}.`
      : `Counteroffer: ${terms.tradeSkill} in exchange for ${terms.skill}.`
  return message ? `${summary} ${message}` : summary
}

export function senderId(message: ChatMessage) {
  return typeof message.sender === 'string' ? message.sender : message.sender._id
}

export function senderName(message: ChatMessage) {
  return typeof message.sender === 'string' ? '' : message.sender.name
}

export function formatPaymentMethod(
  method?: PaymentMethod,
  details?: { upiId?: string; upiApp?: string },
) {
  if (method === 'upi') {
    const app = details?.upiApp ? `${details.upiApp}` : 'Mock UPI'
    return details?.upiId ? `${app} (${details.upiId})` : app
  }
  if (method === 'wallet') return 'Swapmeet Demo Wallet'
  if (method === 'bank') return 'Demo Netbanking •••• 8819'
  return 'Mock Test Card •••• 4242'
}

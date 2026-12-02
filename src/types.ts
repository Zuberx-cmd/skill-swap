export type RateUnit = 'hour' | 'session' | 'fixed'
export type PaymentMethod = 'upi' | 'card' | 'wallet' | 'bank'
export type CurrencyCode = 'INR' | 'USD'

export type ListingQA = {
  q: string
  a: string
}

export type SkillProfile = {
  _id: string
  name: string
  email?: string
  bio: string
  location: string
  teachSkills: string[]
  learnSkills: string[]
}

export type OfferTerms = {
  kind: 'barter' | 'paid'
  skill: string
  tradeSkill?: string
  amount?: number
  rateUnit?: RateUnit
}

export type MockPayment = {
  provider: 'mock'
  method?: PaymentMethod
  upiId?: string
  upiApp?: string
  transactionId: string
  status: 'paid'
  amount: number
  currency: CurrencyCode
  paidAt: string
}

export type Listing = {
  _id: string
  owner: SkillProfile
  kind: 'teach' | 'learn'
  skill: string
  description: string
  price?: number
  rateUnit: RateUnit
  acceptsBarter: boolean
  acceptsPaid?: boolean
  barterSkills: string[]
  qa?: ListingQA[]
  status: 'active' | 'closed'
  createdAt: string
}

export type ListingInput = Omit<Listing, '_id' | 'owner' | 'createdAt' | 'status'>

export type SwapRequest = {
  _id: string
  from: SkillProfile
  to: SkillProfile
  listing: Listing
  teacher: SkillProfile
  learner: SkillProfile
  terms: OfferTerms
  counterOffer?: {
    terms: OfferTerms
    message: string
    counterBy: string | { _id: string; name: string }
    createdAt: string
  }
  agreedTerms?: OfferTerms
  payment?: MockPayment
  message: string
  status: 'pending' | 'countered' | 'accepted' | 'rejected'
  createdAt: string
  updatedAt?: string
}

export type ChatMessage = {
  _id: string
  sender: string | { _id: string; name: string }
  text: string
  createdAt: string
}

export type Session = {
  token: string
  user: SkillProfile
}

export type View = 'landing' | 'browse' | 'listings' | 'offers' | 'profile' | 'login'

export type ComposerState = {
  listing: Listing
  request?: SwapRequest
  teacher: SkillProfile
  learner: SkillProfile
  initialTerms: OfferTerms
  initialMessage: string
}

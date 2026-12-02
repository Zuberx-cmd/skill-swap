import type {
  ChatMessage,
  CurrencyCode,
  Listing,
  ListingInput,
  MockPayment,
  OfferTerms,
  PaymentMethod,
  Session,
  SkillProfile,
  SwapRequest,
} from './types'

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'

export class ApiError extends Error {
  status: number
  isNetwork: boolean

  constructor(message: string, status = 0, isNetwork = false) {
    super(message)
    this.status = status
    this.isNetwork = isNetwork
  }
}

export async function apiRequest<T>(
  path: string,
  token?: string,
  init: RequestInit = {},
): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    })
  } catch {
    throw new ApiError(
      'Unable to reach the Swapmeet server. Start the API (`npm start`) or use 1-Click Demo Sign-In.',
      0,
      true,
    )
  }

  const body = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new ApiError(body.message || `Request failed (${response.status})`, response.status, false)
  }
  return body as T
}

export async function checkApiHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/health`, { method: 'GET' })
    return res.ok
  } catch {
    return false
  }
}

export const api = {
  login(email: string, password: string) {
    return apiRequest<Session>('/auth/login', undefined, {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  },
  register(payload: {
    name: string
    email: string
    password: string
    location?: string
    bio?: string
    teachSkills?: string[]
    learnSkills?: string[]
  }) {
    return apiRequest<Session>('/auth/register', undefined, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  },
  me(token: string) {
    return apiRequest<{ user: SkillProfile }>('/auth/me', token)
  },
  updateProfile(
    token: string,
    updates: Partial<Pick<SkillProfile, 'name' | 'bio' | 'location' | 'teachSkills' | 'learnSkills'>>,
  ) {
    return apiRequest<{ user: SkillProfile }>('/users/me', token, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    })
  },
  getListings(token: string) {
    return apiRequest<{ listings: Listing[] }>('/listings?scope=all', token)
  },
  createListing(token: string, input: ListingInput) {
    return apiRequest<{ listing: Listing; user?: SkillProfile }>('/listings', token, {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },
  updateListing(token: string, id: string, updates: Partial<ListingInput & { status: 'active' | 'closed' }>) {
    return apiRequest<{ listing: Listing }>(`/listings/${id}`, token, {
      method: 'PATCH',
      body: JSON.stringify(updates),
    })
  },
  getSwaps(token: string) {
    return apiRequest<{ requests: SwapRequest[] }>('/swaps', token)
  },
  createSwap(token: string, listing: string, terms: OfferTerms, message: string) {
    return apiRequest<{ request: SwapRequest; user?: SkillProfile }>('/swaps', token, {
      method: 'POST',
      body: JSON.stringify({ listing, terms, message }),
    })
  },
  respondSwap(
    token: string,
    id: string,
    payload: { action: 'accept' | 'reject' | 'counter'; terms?: OfferTerms; message?: string },
  ) {
    return apiRequest<{ request: SwapRequest }>(`/swaps/${id}`, token, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    })
  },
  mockPay(
    token: string,
    id: string,
    method: PaymentMethod,
    currency: CurrencyCode = 'INR',
    details?: { upiId?: string; upiApp?: string },
  ) {
    return apiRequest<{ payment: MockPayment; request?: SwapRequest; alreadyPaid: boolean }>(
      `/swaps/${id}/mock-payment`,
      token,
      {
        method: 'POST',
        body: JSON.stringify({ method, currency, ...details }),
      },
    )
  },
  getMessages(token: string, swapId: string) {
    return apiRequest<{ messages: ChatMessage[] }>(`/swaps/${swapId}/messages`, token)
  },
  sendMessage(token: string, swapId: string, text: string) {
    return apiRequest<{ message: ChatMessage }>(`/swaps/${swapId}/messages`, token, {
      method: 'POST',
      body: JSON.stringify({ text }),
    })
  },
}

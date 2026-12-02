import { useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import './App.css'
import './theme.css'
import { ApiError, api, checkApiHealth } from './api'
import { Header } from './components/Header'
import { ListingDialog } from './components/ListingDialog'
import { MockPaymentModal } from './components/MockPaymentModal'
import { demoListings, demoRequests, demoUser, initialDemoThreads } from './data/demo'
import { useTheme } from './hooks'
import { AuthPage } from './pages/AuthPage'
import { LandingPage } from './pages/LandingPage'
import type { AuthSubmitPayload } from './pages/AuthPage'
import { BrowsePage } from './pages/BrowsePage'
import { DealsPage } from './pages/DealsPage'
import { MyListingsPage } from './pages/MyListingsPage'
import { ProfilePage } from './pages/ProfilePage'
import type {
  ChatMessage,
  Listing,
  ListingInput,
  MockPayment,
  OfferTerms,
  PaymentMethod,
  Session,
  SkillProfile,
  SwapRequest,
  View,
} from './types'
import {
  counterMessageText,
  currentTerms,
  isMutualMatch,
  personForRequest,
  sameSkill,
} from './utils/format'

function initialRouteParams() {
  if (typeof window === 'undefined') {
    return {
      view: 'landing' as View,
      swapId: demoRequests[0]?._id || '',
      listingId: demoListings[0]?._id || '',
      checkout: false,
    }
  }
  const params = new URLSearchParams(window.location.search)
  const rawView = params.get('view')
  const validViews: View[] = ['landing', 'browse', 'listings', 'offers', 'profile', 'login']
  const view = validViews.includes(rawView as View) ? (rawView as View) : 'landing'
  const swapId = params.get('swap') || demoRequests[0]?._id || ''
  const listingParam = params.get('listing')
  const listingId =
    listingParam === 'none' ? '' : listingParam || ''
  const checkout = params.get('checkout') === '1'
  return { view, swapId, listingId, checkout }
}

export function App() {
  const initialRoute = useMemo(() => initialRouteParams(), [])
  const { theme, setTheme } = useTheme()
  const [view, setView] = useState<View>(initialRoute.view)
  const [session, setSession] = useState<Session | null>(null)
  const [localUser, setLocalUser] = useState<SkillProfile>(demoUser)
  const [demoMode, setDemoMode] = useState(true)
  const [apiOnline, setApiOnline] = useState<boolean | null>(null)

  const [listings, setListings] = useState<Listing[]>(demoListings)
  const [requests, setRequests] = useState<SwapRequest[]>(demoRequests)
  const [demoThreads, setDemoThreads] = useState<Record<string, ChatMessage[]>>(initialDemoThreads)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [selectedSwapId, setSelectedSwapId] = useState<string>(initialRoute.swapId)
  const [drawerListingId, setDrawerListingId] = useState<string>(initialRoute.listingId)

  const [query, setQuery] = useState('')
  const [listingFilter, setListingFilter] = useState<'all' | 'teach' | 'learn'>('all')
  const [exchangeFilter, setExchangeFilter] = useState<'all' | 'barter' | 'paid'>('all')
  const [matchesOnly, setMatchesOnly] = useState(false)
  const [locationFilter, setLocationFilter] = useState('all')
  const [sortOrder, setSortOrder] = useState<'newest' | 'barter' | 'price' | 'match'>('match')

  const [toast, setToast] = useState('')
  const [authError, setAuthError] = useState('')
  const [authNetworkError, setAuthNetworkError] = useState(false)
  const [authLoading, setAuthLoading] = useState(false)
  const [registerMode, setRegisterMode] = useState(
    () => typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('mode') === 'register',
  )

  const [listingDialogOpen, setListingDialogOpen] = useState(false)
  const [editingListing, setEditingListing] = useState<Listing | null>(null)
  const [checkoutRequest, setCheckoutRequest] = useState<SwapRequest | null>(() =>
    initialRoute.checkout
      ? demoRequests.find((r) => r._id === initialRoute.swapId && r.status === 'accepted') || null
      : null,
  )
  const [payingSwapId, setPayingSwapId] = useState('')
  const [chatDraft, setChatDraft] = useState('')

  const messageEndRef = useRef<HTMLDivElement>(null)

  const user = session?.user ?? localUser

  const drawerListing = useMemo(
    () => listings.find((item) => item._id === drawerListingId) || null,
    [listings, drawerListingId],
  )

  const drawerSwap = useMemo(
    () =>
      drawerListing
        ? requests.find(
            (item) => item.listing._id === drawerListing._id && item.status !== 'rejected',
          )
        : undefined,
    [drawerListing, requests],
  )

  const activeThreadSwapId =
    view === 'browse' ? drawerSwap?._id || '' : selectedSwapId

  const selectedRequest = requests.find((item) => item._id === selectedSwapId)
  const visibleMessages = activeThreadSwapId
    ? session
      ? messages
      : demoThreads[activeThreadSwapId] || []
    : []

  const needsReplyCount = requests.filter((req) => {
    if (req.status === 'pending') return req.to._id === user._id
    if (req.status === 'countered') {
      const counterBy =
        typeof req.counterOffer?.counterBy === 'string'
          ? req.counterOffer.counterBy
          : req.counterOffer?.counterBy?._id
      return Boolean(counterBy && counterBy !== user._id)
    }
    return false
  }).length

  const ownListings = useMemo(
    () => listings.filter((item) => item.owner._id === user._id),
    [listings, user._id],
  )

  const activeMarketplaceListings = useMemo(
    () => listings.filter((item) => item.owner._id !== user._id && item.status === 'active'),
    [listings, user._id],
  )

  const locationOptions = useMemo(
    () =>
      Array.from(
        new Set(activeMarketplaceListings.map((item) => item.owner.location).filter(Boolean)),
      ).sort(),
    [activeMarketplaceListings],
  )

  const filteredListings = useMemo(() => {
    const term = query.trim().toLowerCase()
    const matches = activeMarketplaceListings.filter((listing) => {
      if (listingFilter !== 'all' && listing.kind !== listingFilter) return false
      if (exchangeFilter === 'barter' && !listing.acceptsBarter) return false
      if (exchangeFilter === 'paid' && listing.acceptsPaid === false) return false
      if (matchesOnly && !isMutualMatch(listing, user)) return false
      if (locationFilter !== 'all' && listing.owner.location !== locationFilter) return false
      if (!term) return true
      return [
        listing.skill,
        listing.description,
        listing.owner.name,
        listing.owner.location,
        ...listing.barterSkills,
      ]
        .join(' ')
        .toLowerCase()
        .includes(term)
    })

    if (sortOrder === 'match') {
      matches.sort((a, b) => {
        const diff = Number(isMutualMatch(b, user)) - Number(isMutualMatch(a, user))
        if (diff !== 0) return diff
        return Date.parse(b.createdAt) - Date.parse(a.createdAt)
      })
    } else if (sortOrder === 'price') {
      matches.sort((a, b) => (a.price ?? Number.POSITIVE_INFINITY) - (b.price ?? Number.POSITIVE_INFINITY))
    } else if (sortOrder === 'barter') {
      matches.sort((a, b) => Number(b.acceptsBarter) - Number(a.acceptsBarter))
    } else {
      matches.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    }

    return matches
  }, [
    activeMarketplaceListings,
    exchangeFilter,
    listingFilter,
    locationFilter,
    matchesOnly,
    query,
    sortOrder,
    user,
  ])

  useEffect(() => {
    void checkApiHealth().then(setApiOnline)
  }, [])

  useEffect(() => {
    if (view === 'login') {
      void checkApiHealth().then(setApiOnline)
    }
  }, [view])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(''), 4000)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    const storedToken = window.localStorage.getItem('swapmeet-token')
    if (!storedToken) return
    api
      .me(storedToken)
      .then(({ user: currentUser }) => {
        setSession({ token: storedToken, user: currentUser })
        setDemoMode(false)
        setListings([])
        setRequests([])
      })
      .catch((error: Error) => {
        window.localStorage.removeItem('swapmeet-token')
        if (!(error instanceof ApiError && error.isNetwork)) {
          setToast(`Saved session expired: ${error.message}`)
        }
      })
  }, [])

  useEffect(() => {
    if (!session) return
    Promise.all([api.getListings(session.token), api.getSwaps(session.token)])
      .then(([listingData, swapData]) => {
        setListings(listingData.listings)
        setRequests(swapData.requests)
        const firstOther = listingData.listings.find(
          (item) => item.owner._id !== session.user._id && item.status === 'active',
        )
        setDrawerListingId((current) =>
          listingData.listings.some((l) => l._id === current) ? current : firstOther?._id || '',
        )
        setSelectedSwapId((current) =>
          swapData.requests.some((req) => req._id === current)
            ? current
            : swapData.requests[0]?._id || '',
        )
      })
      .catch((error: Error) => setToast(`Could not load marketplace: ${error.message}`))
  }, [session])

  useEffect(() => {
    if (!activeThreadSwapId || !session) return
    let active = true
    let reportedError = false

    const loadConversation = () => {
      Promise.all([
        api.getMessages(session.token, activeThreadSwapId),
        api.getSwaps(session.token),
      ])
        .then(([messageData, swapData]) => {
          if (!active) return
          setMessages(messageData.messages)
          setRequests(swapData.requests)
        })
        .catch((error: Error) => {
          if (active && !reportedError) {
            reportedError = true
            setToast(`Could not sync conversation: ${error.message}`)
          }
        })
    }

    loadConversation()
    const interval = window.setInterval(loadConversation, 3000)
    return () => {
      active = false
      window.clearInterval(interval)
    }
  }, [activeThreadSwapId, session])

  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [visibleMessages.length, activeThreadSwapId])

  function startDemo() {
    setDemoMode(true)
    setSession(null)
    setLocalUser(demoUser)
    setListings(demoListings)
    setRequests(demoRequests)
    setDemoThreads(initialDemoThreads)
    setSelectedSwapId(demoRequests[0]?._id || '')
    setDrawerListingId(demoListings[0]?._id || '')
    setListingDialogOpen(false)
    setEditingListing(null)
    setCheckoutRequest(null)
    setAuthError('')
    setAuthNetworkError(false)
    setView('browse')
    setToast('Signed into Demo Preview as Alex Morgan.')
  }

  function signOut() {
    window.localStorage.removeItem('swapmeet-token')
    startDemo()
    setToast('Signed out. Switched back to Demo Sandbox.')
  }

  async function handleAuth(payload: AuthSubmitPayload) {
    setAuthError('')
    setAuthNetworkError(false)
    setAuthLoading(true)
    try {
      const response =
        payload.mode === 'register'
          ? await api.register({
              name: payload.name,
              email: payload.email,
              password: payload.password,
              location: payload.location,
              teachSkills: payload.teachSkill ? [payload.teachSkill] : [],
              learnSkills: payload.learnSkill ? [payload.learnSkill] : [],
            })
          : await api.login(payload.email, payload.password)

      window.localStorage.setItem('swapmeet-token', response.token)
      setListings([])
      setRequests([])
      setMessages([])
      setSelectedSwapId('')
      setDrawerListingId('')
      setSession(response)
      setDemoMode(false)
      setApiOnline(true)
      setView('browse')
      setToast(`Welcome, ${response.user.name.split(' ')[0]}!`)
    } catch (error) {
      if (error instanceof ApiError) {
        setAuthError(error.message)
        setAuthNetworkError(error.isNetwork)
        if (error.isNetwork) setApiOnline(false)
      } else {
        setAuthError('Unable to sign in right now.')
      }
    } finally {
      setAuthLoading(false)
    }
  }

  function handleLocalSignIn(payload: AuthSubmitPayload) {
    const customUser: SkillProfile = {
      ...demoUser,
      name: payload.name || 'Member',
      email: payload.email,
      location: payload.location || 'Remote',
      teachSkills: payload.teachSkill ? [payload.teachSkill, ...demoUser.teachSkills] : demoUser.teachSkills,
      learnSkills: payload.learnSkill ? [payload.learnSkill, ...demoUser.learnSkills] : demoUser.learnSkills,
    }
    setLocalUser(customUser)
    setDemoMode(true)
    setSession(null)
    setListings(demoListings.map((l) => (l.owner._id === demoUser._id ? { ...l, owner: customUser } : l)))
    setRequests(
      demoRequests.map((r) => ({
        ...r,
        from: r.from._id === demoUser._id ? customUser : r.from,
        to: r.to._id === demoUser._id ? customUser : r.to,
        teacher: r.teacher._id === demoUser._id ? customUser : r.teacher,
        learner: r.learner._id === demoUser._id ? customUser : r.learner,
      })),
    )
    setAuthError('')
    setAuthNetworkError(false)
    setView('browse')
    setToast(`Signed in locally as ${customUser.name.split(' ')[0]} (Demo Sandbox).`)
  }

  async function refreshAll(token: string) {
    const [listingData, swapData] = await Promise.all([
      api.getListings(token),
      api.getSwaps(token),
    ])
    setListings(listingData.listings)
    setRequests(swapData.requests)
    return swapData.requests
  }

  async function quickAddTeachSkill(skill: string) {
    const trimmed = skill.trim()
    if (!trimmed) return
    if (session) {
      const next = Array.from(new Set([...session.user.teachSkills, trimmed]))
      const { user: saved } = await api.updateProfile(session.token, { teachSkills: next })
      setSession({ ...session, user: saved })
      setToast(`Added "${trimmed}" to your teach skills.`)
      return
    }
    setLocalUser((prev) => ({
      ...prev,
      teachSkills: Array.from(new Set([...prev.teachSkills, trimmed])),
    }))
    setToast(`Added "${trimmed}" to your teach skills.`)
  }

  async function createOfferFromDrawer(listing: Listing, terms: OfferTerms, message: string) {
    if (session) {
      try {
        const result = await api.createSwap(session.token, listing._id, terms, message)
        if (result.user) setSession({ ...session, user: result.user })
        const swapId = result.request._id
        await Promise.all([
          refreshAll(session.token),
          api.getMessages(session.token, swapId).then((res) => setMessages(res.messages)),
        ])
        setSelectedSwapId(swapId)
        setDrawerListingId(listing._id)
        setToast('Offer sent! Chat is now live.')
      } catch (error) {
        setToast(error instanceof Error ? error.message : 'Could not send offer.')
      }
      return
    }

    const id = `demo-${Date.now()}`
    const teacher = listing.kind === 'teach' ? listing.owner : user
    const learner = listing.kind === 'teach' ? user : listing.owner
    const newRequest: SwapRequest = {
      _id: id,
      from: user,
      to: listing.owner,
      listing,
      teacher,
      learner,
      terms,
      message,
      status: 'pending',
      createdAt: new Date().toISOString(),
    }
    const summary =
      terms.kind === 'paid'
        ? `Proposed paid session: ₹${terms.amount} / ${terms.rateUnit} for ${terms.skill}.`
        : `Proposed barter: ${terms.tradeSkill} in exchange for ${terms.skill}.`
    const firstMsg: ChatMessage = {
      _id: `message-${Date.now()}`,
      sender: user._id,
      text: message ? `${summary} ${message}` : summary,
      createdAt: new Date().toISOString(),
    }

    setRequests((prev) => [newRequest, ...prev])
    setDemoThreads((prev) => ({ ...prev, [id]: [firstMsg] }))
    setSelectedSwapId(id)
    setDrawerListingId(listing._id)
    setToast('Offer sent! Chat is now live.')
  }

  async function counterInChat(request: SwapRequest, terms: OfferTerms, message: string) {
    if (session) {
      try {
        await api.respondSwap(session.token, request._id, {
          action: 'counter',
          terms,
          message,
        })
        const [swapData, msgData] = await Promise.all([
          api.getSwaps(session.token),
          api.getMessages(session.token, request._id),
        ])
        setRequests(swapData.requests)
        setMessages(msgData.messages)
        setToast('Counteroffer sent in chat.')
      } catch (error) {
        setToast(error instanceof Error ? error.message : 'Could not send counteroffer.')
      }
      return
    }

    const counterMsg: ChatMessage = {
      _id: `message-${Date.now()}`,
      sender: user._id,
      text: counterMessageText(terms, message, 'INR'),
      createdAt: new Date().toISOString(),
    }

    setRequests((prev) =>
      prev.map((item) =>
        item._id === request._id
          ? {
              ...item,
              status: 'countered',
              counterOffer: {
                terms,
                message,
                counterBy: user._id,
                createdAt: new Date().toISOString(),
              },
            }
          : item,
      ),
    )
    setDemoThreads((prev) => ({
      ...prev,
      [request._id]: [...(prev[request._id] || []), counterMsg],
    }))
    setToast('Counteroffer sent in chat.')
  }

  async function respondToOffer(request: SwapRequest, action: 'accept' | 'reject') {
    if (session) {
      try {
        const res = await api.respondSwap(session.token, request._id, { action })
        const [swapData, msgData] = await Promise.all([
          api.getSwaps(session.token),
          api.getMessages(session.token, request._id),
        ])
        setRequests(swapData.requests)
        setMessages(msgData.messages)
        if (action === 'accept') {
          const updated = res.request
          const agreed = currentTerms(updated)
          if (agreed.kind === 'paid' && updated.learner._id === user._id) {
            setCheckoutRequest(updated)
            setToast('Deal finalized! Opening Mock UPI payment gateway.')
          } else {
            setToast('Terms finalized!')
          }
        } else {
          setToast('Offer declined.')
        }
      } catch (error) {
        setToast(error instanceof Error ? error.message : 'Could not update this offer.')
      }
      return
    }

    const agreed = currentTerms(request)
    const updatedSwap: SwapRequest = {
      ...request,
      status: action === 'accept' ? 'accepted' : 'rejected',
      agreedTerms: action === 'accept' ? agreed : request.agreedTerms,
    }

    setRequests((prev) =>
      prev.map((item) => (item._id === request._id ? updatedSwap : item)),
    )

    if (action === 'accept') {
      const summary =
        agreed.kind === 'paid'
          ? `Finalized terms: ₹${agreed.amount} / ${agreed.rateUnit} for ${agreed.skill}. Ready for Mock UPI payment.`
          : `Finalized barter: ${agreed.tradeSkill} in exchange for ${agreed.skill}.`
      setDemoThreads((prev) => ({
        ...prev,
        [request._id]: [
          ...(prev[request._id] || []),
          {
            _id: `message-${Date.now()}`,
            sender: user._id,
            text: summary,
            createdAt: new Date().toISOString(),
          },
        ],
      }))
      if (agreed.kind === 'paid' && updatedSwap.learner._id === user._id) {
        setCheckoutRequest(updatedSwap)
        setToast('Deal finalized! Opening Mock UPI payment gateway.')
        return
      }
    }
    setToast(action === 'accept' ? 'Terms finalized!' : 'Offer declined.')
  }

  async function confirmMockPay(
    request: SwapRequest,
    method: PaymentMethod,
    details?: { upiId?: string; upiApp?: string },
  ): Promise<MockPayment | undefined> {
    if (session) {
      setPayingSwapId(request._id)
      try {
        const res = await api.mockPay(session.token, request._id, method, 'INR', details)
        const [swapData, msgData] = await Promise.all([
          api.getSwaps(session.token),
          api.getMessages(session.token, request._id),
        ])
        setRequests(swapData.requests)
        setMessages(msgData.messages)
        const updatedReq = swapData.requests.find((r) => r._id === request._id)
        if (updatedReq) setCheckoutRequest(updatedReq)
        setToast('Mock payment simulated! Receipt recorded.')
        return res.payment
      } catch (error) {
        setToast(error instanceof Error ? error.message : 'Could not simulate payment.')
        return undefined
      } finally {
        setPayingSwapId('')
      }
    }

    setPayingSwapId(request._id)
    await new Promise((resolve) => window.setTimeout(resolve, 420))
    const payment: MockPayment = {
      provider: 'mock',
      method,
      upiId: details?.upiId,
      upiApp: details?.upiApp,
      transactionId: `mock_${crypto.randomUUID()}`,
      status: 'paid',
      amount: Number(currentTerms(request).amount),
      currency: 'INR',
      paidAt: new Date().toISOString(),
    }
    const methodLabel =
      method === 'upi'
        ? `Mock UPI${details?.upiApp ? ` (${details.upiApp})` : ''}`
        : method
    const receiptMsg: ChatMessage = {
      _id: `message-${Date.now()}`,
      sender: user._id,
      text: `Mock payment confirmed: ₹${payment.amount} via ${methodLabel} (Ref ${payment.transactionId}).`,
      createdAt: new Date().toISOString(),
    }
    setRequests((prev) =>
      prev.map((item) => (item._id === request._id ? { ...item, payment } : item)),
    )
    setDemoThreads((prev) => ({
      ...prev,
      [request._id]: [...(prev[request._id] || []), receiptMsg],
    }))
    setCheckoutRequest((prev) => (prev ? { ...prev, payment } : prev))
    setPayingSwapId('')
    setToast('Mock payment simulated! Receipt recorded.')
    return payment
  }

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const text = chatDraft.trim()
    const targetSwap = view === 'browse' ? drawerSwap : selectedRequest
    if (!text || !targetSwap) return

    if (session) {
      try {
        const { message } = await api.sendMessage(session.token, targetSwap._id, text)
        setMessages((prev) => [...prev, message])
        setChatDraft('')
      } catch (error) {
        setToast(error instanceof Error ? error.message : 'Could not send message.')
      }
      return
    }

    const msg: ChatMessage = {
      _id: `message-${Date.now()}`,
      sender: user._id,
      text,
      createdAt: new Date().toISOString(),
    }
    setDemoThreads((prev) => ({
      ...prev,
      [targetSwap._id]: [...(prev[targetSwap._id] || []), msg],
    }))
    setChatDraft('')
  }

  function simulateDemoPartner(request: SwapRequest, mode: 'reply' | 'accept' | 'counter') {
    if (session) return
    const other = personForRequest(request, user)
    const terms = currentTerms(request)

    if (mode === 'reply') {
      const replies = [
        'Saturday morning or Sunday evening both work well for me. What format do you prefer?',
        'Sounds great! Happy to tailor the session around your goals.',
        'Let me know if you want to lock these terms or switch to barter.',
      ]
      const text = replies[Math.floor(Math.random() * replies.length)]
      setDemoThreads((prev) => ({
        ...prev,
        [request._id]: [
          ...(prev[request._id] || []),
          { _id: `sim-${Date.now()}`, sender: other._id, text, createdAt: new Date().toISOString() },
        ],
      }))
      return
    }

    if (mode === 'counter') {
      const nextTerms: OfferTerms =
        terms.kind === 'paid'
          ? {
              kind: 'paid',
              skill: terms.skill,
              amount: Math.max(200, Number(terms.amount || 1500) - 200),
              rateUnit: terms.rateUnit || 'session',
            }
          : terms
      const note = 'Can we do this rate for a 60-minute session?'
      setRequests((prev) =>
        prev.map((item) =>
          item._id === request._id
            ? {
                ...item,
                status: 'countered',
                counterOffer: {
                  terms: nextTerms,
                  message: note,
                  counterBy: other._id,
                  createdAt: new Date().toISOString(),
                },
              }
            : item,
        ),
      )
      setDemoThreads((prev) => ({
        ...prev,
        [request._id]: [
          ...(prev[request._id] || []),
          {
            _id: `sim-${Date.now()}`,
            sender: other._id,
            text: counterMessageText(nextTerms, note, 'INR'),
            createdAt: new Date().toISOString(),
          },
        ],
      }))
      setToast(`${other.name.split(' ')[0]} sent a counteroffer.`)
      return
    }

    if (mode === 'accept') {
      setRequests((prev) =>
        prev.map((item) =>
          item._id === request._id
            ? { ...item, status: 'accepted', agreedTerms: terms }
            : item,
        ),
      )
      const summary =
        terms.kind === 'paid'
          ? `Finalized terms: ₹${terms.amount} / ${terms.rateUnit} for ${terms.skill}. Ready for Mock UPI payment.`
          : `Finalized barter: ${terms.tradeSkill} in exchange for ${terms.skill}.`
      setDemoThreads((prev) => ({
        ...prev,
        [request._id]: [
          ...(prev[request._id] || []),
          { _id: `sim-${Date.now()}`, sender: other._id, text: summary, createdAt: new Date().toISOString() },
        ],
      }))
      setToast(`${other.name.split(' ')[0]} accepted and finalized the terms!`)
    }
  }

  async function createOrUpdateListing(input: ListingInput, existingId?: string) {
    if (session) {
      try {
        if (existingId) {
          await api.updateListing(session.token, existingId, {
            description: input.description,
            price: input.price,
            rateUnit: input.rateUnit,
            acceptsBarter: input.acceptsBarter,
            acceptsPaid: input.acceptsPaid,
            barterSkills: input.barterSkills,
            qa: input.qa,
          })
          await refreshAll(session.token)
          setToast('Listing updated.')
        } else {
          const res = await api.createListing(session.token, input)
          if (res.user) setSession({ ...session, user: res.user })
          await refreshAll(session.token)
          setToast('Listing published!')
        }
        setListingDialogOpen(false)
        setEditingListing(null)
      } catch (error) {
        setToast(error instanceof Error ? error.message : 'Could not save listing.')
      }
      return
    }

    if (existingId) {
      setListings((prev) =>
        prev.map((item) => (item._id === existingId ? { ...item, ...input } : item)),
      )
      setToast('Listing updated.')
    } else {
      const profileField = input.kind === 'teach' ? 'teachSkills' : 'learnSkills'
      const updatedUser = sameSkill(localUser[profileField], input.skill)
        ? localUser
        : { ...localUser, [profileField]: [...localUser[profileField], input.skill] }
      setLocalUser(updatedUser)
      const created: Listing = {
        ...input,
        _id: `listing-${Date.now()}`,
        owner: updatedUser,
        createdAt: new Date().toISOString(),
        status: 'active',
      }
      setListings((prev) => [created, ...prev])
      setToast('Listing published to Demo Marketplace!')
    }
    setListingDialogOpen(false)
    setEditingListing(null)
  }

  async function toggleListingStatus(listing: Listing) {
    const nextStatus = listing.status === 'active' ? 'closed' : 'active'
    if (session) {
      try {
        await api.updateListing(session.token, listing._id, { status: nextStatus })
        await refreshAll(session.token)
        setToast(nextStatus === 'active' ? 'Listing reopened.' : 'Listing paused.')
      } catch (error) {
        setToast(error instanceof Error ? error.message : 'Could not update listing status.')
      }
      return
    }

    setListings((prev) =>
      prev.map((item) => (item._id === listing._id ? { ...item, status: nextStatus } : item)),
    )
    setToast(nextStatus === 'active' ? 'Listing reopened.' : 'Listing paused.')
  }

  async function saveProfileDetails(updates: { name: string; location: string; bio: string }) {
    if (session) {
      try {
        const { user: saved } = await api.updateProfile(session.token, updates)
        setSession({ ...session, user: saved })
        setToast('Profile saved.')
      } catch (error) {
        setToast(error instanceof Error ? error.message : 'Could not save profile.')
      }
      return
    }
    setLocalUser((prev) => ({ ...prev, ...updates }))
    setToast('Profile updated in Demo Preview.')
  }

  async function addProfileSkill(field: 'teachSkills' | 'learnSkills', value: string) {
    const cleaned = value.trim()
    if (!cleaned || sameSkill(user[field], cleaned)) return
    const nextList = [...user[field], cleaned]
    if (session) {
      try {
        const { user: saved } = await api.updateProfile(session.token, { [field]: nextList })
        setSession({ ...session, user: saved })
        setToast(`Added "${cleaned}".`)
      } catch (error) {
        setToast(error instanceof Error ? error.message : 'Could not add skill.')
      }
      return
    }
    setLocalUser((prev) => ({ ...prev, [field]: nextList }))
    setToast(`Added "${cleaned}".`)
  }

  async function removeProfileSkill(field: 'teachSkills' | 'learnSkills', value: string) {
    const nextList = user[field].filter((item) => item.toLowerCase() !== value.toLowerCase())
    if (session) {
      try {
        const { user: saved } = await api.updateProfile(session.token, { [field]: nextList })
        setSession({ ...session, user: saved })
        setToast(`Removed "${value}".`)
      } catch (error) {
        setToast(error instanceof Error ? error.message : 'Could not remove skill.')
      }
      return
    }
    setLocalUser((prev) => ({ ...prev, [field]: nextList }))
    setToast(`Removed "${value}".`)
  }

  function openExistingDeal(swap: SwapRequest) {
    setSelectedSwapId(swap._id)
    setView('offers')
  }

  if (view === 'landing') {
    return (
      <LandingPage
        theme={theme}
        onTheme={setTheme}
        onExplore={() => setView('browse')}
        onJoin={() => {
          setRegisterMode(true)
          setView('login')
        }}
        onLogin={() => {
          setRegisterMode(false)
          setView('login')
        }}
      />
    )
  }

  if (view === 'login') {
    return (
      <div className="auth-page">
        <button type="button" className="auth-back" onClick={() => setView('landing')}>
          ← Back to home
        </button>
          <AuthPage
            registerMode={registerMode}
            setRegisterMode={(next) => {
              setRegisterMode(next)
              setAuthError('')
              setAuthNetworkError(false)
            }}
            apiOnline={apiOnline}
            error={authError}
            networkError={authNetworkError}
            loading={authLoading}
            onSubmit={handleAuth}
            onLocalSignIn={handleLocalSignIn}
            onDemo={startDemo}
          />
      </div>
    )
  }

  return (
    <div className="app-shell">
      <Header
        view={view}
        onNavigate={(next) => {
          setAuthError('')
          setAuthNetworkError(false)
          setView(next)
        }}
        user={user}
        demoMode={demoMode}
        apiOnline={apiOnline}
        needsReplyCount={needsReplyCount}
        theme={theme}
        onTheme={setTheme}
        onOpenListingDialog={() => {
          setEditingListing(null)
          setListingDialogOpen(true)
        }}
        onSignOut={signOut}
      />

      <main className="main-container">
        {view === 'browse' && (
          <BrowsePage
            user={user}
            listings={filteredListings}
            totalListings={activeMarketplaceListings.length}
            requests={requests}
            selectedListing={drawerListing}
            selectedSwap={drawerSwap}
            messages={visibleMessages}
            chatDraft={chatDraft}
            setChatDraft={setChatDraft}
            messageEndRef={messageEndRef}
            demoMode={demoMode}
            locationOptions={locationOptions}
            query={query}
            setQuery={setQuery}
            listingFilter={listingFilter}
            setListingFilter={setListingFilter}
            exchangeFilter={exchangeFilter}
            setExchangeFilter={setExchangeFilter}
            matchesOnly={matchesOnly}
            setMatchesOnly={setMatchesOnly}
            locationFilter={locationFilter}
            setLocationFilter={setLocationFilter}
            sortOrder={sortOrder}
            setSortOrder={setSortOrder}
            onResetFilters={() => {
              setQuery('')
              setListingFilter('all')
              setExchangeFilter('all')
              setMatchesOnly(false)
              setLocationFilter('all')
              setSortOrder('match')
            }}
            onSelectListing={(listing) => {
              setDrawerListingId(listing._id)
              const matchSwap = requests.find(
                (r) => r.listing._id === listing._id && r.status !== 'rejected',
              )
              if (matchSwap) setSelectedSwapId(matchSwap._id)
            }}
            onCloseDrawer={() => setDrawerListingId('')}
            onCreateOffer={createOfferFromDrawer}
            onQuickAddTeachSkill={quickAddTeachSkill}
            onRespond={respondToOffer}
            onCounterSubmit={counterInChat}
            onOpenCheckout={(req) => setCheckoutRequest(req)}
            onSendMessage={sendMessage}
            onSimulatePartner={simulateDemoPartner}
            onPost={() => {
              setEditingListing(null)
              setListingDialogOpen(true)
            }}
          />
        )}

        {view === 'listings' && (
          <MyListingsPage
            user={user}
            listings={ownListings}
            onPost={() => {
              setEditingListing(null)
              setListingDialogOpen(true)
            }}
            onEdit={(listing) => {
              setEditingListing(listing)
              setListingDialogOpen(true)
            }}
            onStatus={toggleListingStatus}
          />
        )}

        {view === 'offers' && (
          <DealsPage
            user={user}
            requests={requests}
            selectedRequest={selectedRequest}
            selectedSwapId={selectedSwapId}
            messages={visibleMessages}
            chatDraft={chatDraft}
            setChatDraft={setChatDraft}
            messageEndRef={messageEndRef}
            demoMode={demoMode}
            onSelect={(req) => setSelectedSwapId(req._id)}
            onRespond={respondToOffer}
            onCounterSubmit={counterInChat}
            onOpenCheckout={(req) => setCheckoutRequest(req)}
            onSendMessage={sendMessage}
            onSimulatePartner={simulateDemoPartner}
            onGoBrowse={() => setView('browse')}
          />
        )}

        {view === 'profile' && (
          <ProfilePage
            key={`${user._id}:${user.name}:${user.location}:${user.bio}`}
            user={user}
            requests={requests}
            demoMode={demoMode}
            onSaveDetails={saveProfileDetails}
            onAddSkill={addProfileSkill}
            onRemoveSkill={removeProfileSkill}
            onSignIn={() => setView('login')}
            onOpenDeal={openExistingDeal}
          />
        )}


        <footer className="site-footer">
          <span>Swapmeet · Skill exchange for ₹ or barter</span>
          <span>Mock UPI &amp; sandbox checkout only — no real money processed · 2026</span>
        </footer>
      </main>

      {listingDialogOpen && (
        <ListingDialog
          key={editingListing?._id ?? 'new-listing'}
          user={user}
          editingListing={editingListing}
          onClose={() => {
            setListingDialogOpen(false)
            setEditingListing(null)
          }}
          onSubmit={createOrUpdateListing}
        />
      )}

      {checkoutRequest && (
        <MockPaymentModal
          key={checkoutRequest._id}
          request={checkoutRequest}
          isPaying={payingSwapId === checkoutRequest._id}
          onClose={() => setCheckoutRequest(null)}
          onConfirmPay={confirmMockPay}
        />
      )}

      {toast && (
        <div className="toast" role="status">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast('')} aria-label="Dismiss notification">
            ×
          </button>
        </div>
      )}
    </div>
  )
}

export default App

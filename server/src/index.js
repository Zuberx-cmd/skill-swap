import 'dotenv/config'
import bcrypt from 'bcryptjs'
import cors from 'cors'
import express from 'express'
import jwt from 'jsonwebtoken'
import mongoose from 'mongoose'
import { simulateMockPayment } from './mock-payment.js'
import { canActOnOffer, counterMessageText, validOfferTerms } from './offer-rules.js'

const requiredEnvironment = ['MONGODB_URI', 'JWT_SECRET']
const missingEnvironment = requiredEnvironment.filter((key) => !process.env[key])
if (missingEnvironment.length) {
  throw new Error(`Missing required environment values: ${missingEnvironment.join(', ')}`)
}

const app = express()
const configuredOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173'
app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true)
      if (origin === configuredOrigin || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        return callback(null, true)
      }
      return callback(new Error('Origin not allowed by CORS'))
    },
  }),
)
app.use(express.json({ limit: '20kb' }))

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    bio: { type: String, trim: true, maxlength: 240, default: '' },
    location: { type: String, trim: true, maxlength: 80, default: '' },
    teachSkills: { type: [String], default: [] },
    learnSkills: { type: [String], default: [] },
  },
  { timestamps: true },
)

const offerTermsSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ['barter', 'paid'], required: true },
    skill: { type: String, required: true, trim: true, maxlength: 50 },
    tradeSkill: { type: String, trim: true, maxlength: 50 },
    amount: { type: Number, min: 1, max: 100000 },
    rateUnit: { type: String, enum: ['hour', 'session', 'fixed'] },
  },
  { _id: false },
)

const counterOfferSchema = new mongoose.Schema(
  {
    terms: { type: offerTermsSchema, required: true },
    message: { type: String, trim: true, maxlength: 300, default: '' },
    counterBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false },
)

const paymentSchema = new mongoose.Schema(
  {
    provider: { type: String, enum: ['mock'], required: true },
    method: { type: String, enum: ['upi', 'card', 'wallet', 'bank'], default: 'card' },
    upiId: { type: String, trim: true, maxlength: 80 },
    upiApp: { type: String, trim: true, maxlength: 30 },
    transactionId: { type: String, required: true },
    status: { type: String, enum: ['paid'], required: true },
    amount: { type: Number, min: 1, required: true },
    currency: { type: String, enum: ['USD', 'INR'], default: 'INR', required: true },
    paidAt: { type: Date, required: true },
  },
  { _id: false },
)

const swapSchema = new mongoose.Schema(
  {
    from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    to: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    listing: { type: mongoose.Schema.Types.ObjectId, ref: 'Listing', required: true },
    teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    learner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    terms: { type: offerTermsSchema, required: true },
    counterOffer: { type: counterOfferSchema, default: undefined },
    agreedTerms: { type: offerTermsSchema },
    payment: { type: paymentSchema, default: undefined },
    message: { type: String, trim: true, maxlength: 300, default: '' },
    status: {
      type: String,
      enum: ['pending', 'countered', 'accepted', 'rejected'],
      default: 'pending',
    },
  },
  { timestamps: true },
)

const listingQaSchema = new mongoose.Schema(
  {
    q: { type: String, required: true, trim: true, maxlength: 140 },
    a: { type: String, required: true, trim: true, maxlength: 240 },
  },
  { _id: false },
)

const listingSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kind: { type: String, enum: ['teach', 'learn'], required: true },
    skill: { type: String, required: true, trim: true, maxlength: 50 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    price: { type: Number, min: 1, max: 100000 },
    rateUnit: { type: String, enum: ['hour', 'session', 'fixed'], default: 'session' },
    acceptsBarter: { type: Boolean, default: true },
    acceptsPaid: { type: Boolean, default: true },
    barterSkills: { type: [String], default: [] },
    qa: { type: [listingQaSchema], default: [] },
    status: { type: String, enum: ['active', 'closed'], default: 'active' },
  },
  { timestamps: true },
)

const messageSchema = new mongoose.Schema(
  {
    swap: { type: mongoose.Schema.Types.ObjectId, ref: 'Swap', required: true, index: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    text: { type: String, required: true, trim: true, maxlength: 1500 },
  },
  { timestamps: true },
)

const User = mongoose.model('User', userSchema)
const Swap = mongoose.model('Swap', swapSchema)
const Listing = mongoose.model('Listing', listingSchema)
const Message = mongoose.model('Message', messageSchema)

function publicUser(user) {
  const safeUser = user.toObject()
  delete safeUser.passwordHash
  delete safeUser.__v
  return safeUser
}

function isNonEmptyString(value, maxLength) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= maxLength
}

function sanitizeSkillList(value) {
  if (!Array.isArray(value)) return []
  const seen = new Set()
  const cleaned = []
  for (const raw of value) {
    if (typeof raw !== 'string') continue
    const trimmed = raw.trim()
    if (!trimmed || trimmed.length > 50) continue
    const key = trimmed.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    cleaned.push(trimmed)
    if (cleaned.length >= 30) break
  }
  return cleaned
}

function validSkillList(value) {
  return (
    Array.isArray(value) &&
    value.length <= 30 &&
    value.every((skill) => isNonEmptyString(skill, 50))
  )
}

function ownsSkill(user, field, skill) {
  return user[field].some((item) => item.toLowerCase() === skill.toLowerCase())
}

function ensureUserSkill(user, field, skill) {
  const trimmed = skill.trim()
  if (!trimmed || ownsSkill(user, field, trimmed)) return false
  if (user[field].length >= 30) return false
  user[field].push(trimmed)
  return true
}

function createToken(userId) {
  return jwt.sign({ sub: userId }, process.env.JWT_SECRET, { expiresIn: '7d' })
}

function populateSwapQuery(query) {
  return query
    .populate('from', 'name bio location teachSkills learnSkills')
    .populate('to', 'name bio location teachSkills learnSkills')
    .populate('teacher', 'name bio location teachSkills learnSkills')
    .populate('learner', 'name bio location teachSkills learnSkills')
    .populate({ path: 'listing', populate: { path: 'owner', select: 'name location bio teachSkills learnSkills' } })
    .populate('counterOffer.counterBy', 'name')
}

async function populateSwapDoc(swap) {
  await swap.populate('from', 'name bio location teachSkills learnSkills')
  await swap.populate('to', 'name bio location teachSkills learnSkills')
  await swap.populate('teacher', 'name bio location teachSkills learnSkills')
  await swap.populate('learner', 'name bio location teachSkills learnSkills')
  await swap.populate({
    path: 'listing',
    populate: { path: 'owner', select: 'name location bio teachSkills learnSkills' },
  })
  await swap.populate('counterOffer.counterBy', 'name')
  return swap
}

async function authenticate(req, res, next) {
  const authorization = req.get('authorization')
  if (!authorization?.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Please sign in to continue.' })
  }

  try {
    const payload = jwt.verify(authorization.slice(7), process.env.JWT_SECRET)
    const user = await User.findById(payload.sub)
    if (!user) return res.status(401).json({ message: 'Your account could not be found.' })
    req.user = user
    return next()
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
      return res.status(401).json({ message: 'Your session has expired. Please sign in again.' })
    }
    return next(error)
  }
}

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }))

app.post('/api/auth/register', async (req, res, next) => {
  const { name, email, password, bio = '', location = '', teachSkills = [], learnSkills = [] } = req.body
  if (!isNonEmptyString(name, 60) || name.trim().length < 2) {
    return res.status(400).json({ message: 'Name must be between 2 and 60 characters.' })
  }
  const normalizedEmail = typeof email === 'string' ? email.toLowerCase().trim() : ''
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return res.status(400).json({ message: 'Enter a valid email address.' })
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 72) {
    return res.status(400).json({ message: 'Password must be between 8 and 72 characters.' })
  }

  try {
    const passwordHash = await bcrypt.hash(password, 12)
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      bio: typeof bio === 'string' ? bio.trim().slice(0, 240) : '',
      location: typeof location === 'string' ? location.trim().slice(0, 80) : '',
      teachSkills: sanitizeSkillList(teachSkills),
      learnSkills: sanitizeSkillList(learnSkills),
    })
    return res.status(201).json({ token: createToken(user.id), user: publicUser(user) })
  } catch (error) {
    if (error?.code === 11000) {
      return res.status(409).json({ message: 'An account with this email already exists.' })
    }
    return next(error)
  }
})

app.post('/api/auth/login', async (req, res, next) => {
  const { email, password } = req.body
  if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
    return res.status(400).json({ message: 'Enter your email and password.' })
  }
  try {
    const user = await User.findOne({ email: email.toLowerCase().trim() })
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'That email and password don’t look right.' })
    }
    return res.json({ token: createToken(user.id), user: publicUser(user) })
  } catch (error) {
    return next(error)
  }
})

app.get('/api/auth/me', authenticate, (req, res) => {
  res.json({ user: publicUser(req.user) })
})

app.patch('/api/users/me', authenticate, async (req, res, next) => {
  const allowedFields = ['name', 'bio', 'location', 'teachSkills', 'learnSkills']
  const updates = Object.fromEntries(
    Object.entries(req.body).filter(([field]) => allowedFields.includes(field)),
  )
  if (!Object.keys(updates).length) {
    return res.status(400).json({ message: 'Add at least one profile field to update.' })
  }
  if (updates.name !== undefined && (!isNonEmptyString(updates.name, 60) || updates.name.trim().length < 2)) {
    return res.status(400).json({ message: 'Name must be between 2 and 60 characters.' })
  }
  if (updates.bio !== undefined && (typeof updates.bio !== 'string' || updates.bio.trim().length > 240)) {
    return res.status(400).json({ message: 'Bio must be 240 characters or fewer.' })
  }
  if (updates.location !== undefined && (typeof updates.location !== 'string' || updates.location.trim().length > 80)) {
    return res.status(400).json({ message: 'Location must be 80 characters or fewer.' })
  }
  for (const field of ['teachSkills', 'learnSkills']) {
    if (updates[field] !== undefined) {
      if (!validSkillList(updates[field])) {
        return res.status(400).json({ message: `${field} must be a list of up to 30 skills.` })
      }
      updates[field] = sanitizeSkillList(updates[field])
    }
  }

  try {
    Object.assign(req.user, updates)
    await req.user.save()
    return res.json({ user: publicUser(req.user) })
  } catch (error) {
    return next(error)
  }
})

app.get('/api/users/matches', authenticate, async (req, res, next) => {
  try {
    const members = await User.find({ _id: { $ne: req.user._id } }).select(
      'name bio location teachSkills learnSkills',
    )
    return res.json({ matches: members })
  } catch (error) {
    return next(error)
  }
})

app.get('/api/listings', authenticate, async (req, res, next) => {
  try {
    const filter =
      req.query.scope === 'mine'
        ? { owner: req.user._id }
        : req.query.scope === 'all'
          ? { $or: [{ status: 'active' }, { owner: req.user._id }] }
          : { status: 'active', owner: { $ne: req.user._id } }
    const listings = await Listing.find(filter)
      .sort({ createdAt: -1 })
      .populate('owner', 'name bio location teachSkills learnSkills')
    return res.json({ listings })
  } catch (error) {
    return next(error)
  }
})

app.post('/api/listings', authenticate, async (req, res, next) => {
  const {
    kind,
    skill,
    description = '',
    price,
    rateUnit = 'session',
    acceptsBarter = true,
    acceptsPaid = true,
    barterSkills = [],
    qa = [],
  } = req.body
  if (
    !['teach', 'learn'].includes(kind) ||
    !isNonEmptyString(skill, 50) ||
    typeof description !== 'string' ||
    description.length > 500 ||
    (price !== undefined && price !== null && (!Number.isFinite(price) || price < 1 || price > 100000)) ||
    !['hour', 'session', 'fixed'].includes(rateUnit) ||
    typeof acceptsBarter !== 'boolean' ||
    typeof acceptsPaid !== 'boolean' ||
    (!acceptsBarter && !acceptsPaid) ||
    !validSkillList(barterSkills)
  ) {
    return res.status(400).json({ message: 'Check the listing details and try again.' })
  }
  const cleanQa = Array.isArray(qa)
    ? qa
        .filter((item) => item && isNonEmptyString(item.q, 140) && isNonEmptyString(item.a, 240))
        .slice(0, 5)
        .map((item) => ({ q: item.q.trim(), a: item.a.trim() }))
    : []
  const profileField = kind === 'teach' ? 'teachSkills' : 'learnSkills'
  const barterField = kind === 'teach' ? 'learnSkills' : 'teachSkills'
  const cleanBarterSkills = acceptsBarter ? sanitizeSkillList(barterSkills) : []

  let userChanged = ensureUserSkill(req.user, profileField, skill)
  for (const item of cleanBarterSkills) {
    if (ensureUserSkill(req.user, barterField, item)) {
      userChanged = true
    }
  }

  try {
    if (userChanged) await req.user.save()
    const listing = await Listing.create({
      owner: req.user._id,
      kind,
      skill: skill.trim(),
      description: description.trim(),
      price: acceptsPaid ? price ?? undefined : undefined,
      rateUnit,
      acceptsBarter,
      acceptsPaid,
      barterSkills: cleanBarterSkills,
      qa: cleanQa,
    })
    await listing.populate('owner', 'name bio location teachSkills learnSkills')
    return res.status(201).json({ listing, user: publicUser(req.user) })
  } catch (error) {
    return next(error)
  }
})

app.patch('/api/listings/:id', authenticate, async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'That listing could not be found.' })
  }
  const updates = {}
  if (req.body.status !== undefined) {
    if (!['active', 'closed'].includes(req.body.status)) {
      return res.status(400).json({ message: 'Choose a valid listing status.' })
    }
    updates.status = req.body.status
  }
  if (req.body.description !== undefined) {
    if (typeof req.body.description !== 'string' || req.body.description.length > 500) {
      return res.status(400).json({ message: 'Description must be 500 characters or fewer.' })
    }
    updates.description = req.body.description.trim()
  }
  if (req.body.price !== undefined) {
    if (req.body.price !== null && (!Number.isFinite(req.body.price) || req.body.price < 1 || req.body.price > 100000)) {
      return res.status(400).json({ message: 'Price must be between 1 and 100000.' })
    }
    updates.price = req.body.price === null ? undefined : req.body.price
  }
  if (req.body.rateUnit !== undefined) {
    if (!['hour', 'session', 'fixed'].includes(req.body.rateUnit)) {
      return res.status(400).json({ message: 'Choose a valid rate unit.' })
    }
    updates.rateUnit = req.body.rateUnit
  }
  if (req.body.acceptsBarter !== undefined) {
    if (typeof req.body.acceptsBarter !== 'boolean') {
      return res.status(400).json({ message: 'Choose whether barter is accepted.' })
    }
    updates.acceptsBarter = req.body.acceptsBarter
    if (!req.body.acceptsBarter) updates.barterSkills = []
  }
  if (req.body.acceptsPaid !== undefined) {
    if (typeof req.body.acceptsPaid !== 'boolean') {
      return res.status(400).json({ message: 'Choose whether paid offers are accepted.' })
    }
    updates.acceptsPaid = req.body.acceptsPaid
    if (!req.body.acceptsPaid) updates.price = undefined
  }
  if (req.body.barterSkills !== undefined && updates.acceptsBarter !== false) {
    if (!validSkillList(req.body.barterSkills)) {
      return res.status(400).json({ message: 'Barter skills must be a valid list.' })
    }
    updates.barterSkills = sanitizeSkillList(req.body.barterSkills)
  }
  if (req.body.qa !== undefined && Array.isArray(req.body.qa)) {
    updates.qa = req.body.qa
      .filter((item) => item && isNonEmptyString(item.q, 140) && isNonEmptyString(item.a, 240))
      .slice(0, 5)
      .map((item) => ({ q: item.q.trim(), a: item.a.trim() }))
  }

  if (!Object.keys(updates).length) {
    return res.status(400).json({ message: 'Provide at least one listing field to update.' })
  }

  try {
    const setOps = {}
    const unsetOps = {}
    for (const [key, value] of Object.entries(updates)) {
      if (value === undefined) unsetOps[key] = 1
      else setOps[key] = value
    }
    const updateQuery = Object.keys(unsetOps).length ? { $set: setOps, $unset: unsetOps } : { $set: setOps }
    const listing = await Listing.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      updateQuery,
      { new: true, runValidators: true },
    ).populate('owner', 'name bio location teachSkills learnSkills')
    if (!listing) return res.status(404).json({ message: 'Your listing could not be found.' })
    return res.json({ listing })
  } catch (error) {
    return next(error)
  }
})

app.get('/api/swaps', authenticate, async (req, res, next) => {
  try {
    const requests = await populateSwapQuery(
      Swap.find({
        $or: [{ from: req.user._id }, { to: req.user._id }],
      }).sort({ updatedAt: -1, createdAt: -1 }),
    )
    return res.json({ requests })
  } catch (error) {
    return next(error)
  }
})

app.post('/api/swaps', authenticate, async (req, res, next) => {
  const { listing: listingId, terms, message = '' } = req.body
  if (
    !mongoose.isValidObjectId(listingId) ||
    !terms ||
    typeof message !== 'string' ||
    message.length > 300
  ) {
    return res.status(400).json({ message: 'Add a valid listing, offer terms, and a short message.' })
  }
  try {
    const listing = await Listing.findOne({ _id: listingId, status: 'active' }).populate('owner')
    if (!listing) return res.status(404).json({ message: 'That listing is no longer available.' })
    if (String(listing.owner._id) === String(req.user._id)) {
      return res.status(400).json({ message: 'You can’t make an offer on your own listing.' })
    }

    const teacher = listing.kind === 'teach' ? listing.owner : req.user
    const learner = listing.kind === 'teach' ? req.user : listing.owner

    let userUpdated = false
    if (listing.kind === 'teach') {
      userUpdated = ensureUserSkill(req.user, 'learnSkills', listing.skill) || userUpdated
    } else {
      userUpdated = ensureUserSkill(req.user, 'teachSkills', listing.skill) || userUpdated
    }
    if (userUpdated) await req.user.save()

    if (!validOfferTerms(terms, teacher, learner, listing)) {
      return res.status(400).json({
        message: 'Those offer terms do not match the listing and both profiles.',
      })
    }

    const existing = await Swap.findOne({
      from: req.user._id,
      to: listing.owner._id,
      listing: listing._id,
      status: { $in: ['pending', 'countered'] },
    })
    if (existing) {
      await populateSwapDoc(existing)
      return res.status(409).json({
        message: 'You already have an open conversation for this listing.',
        request: existing,
      })
    }

    const swap = await Swap.create({
      from: req.user._id,
      to: listing.owner._id,
      listing: listing._id,
      teacher: teacher._id,
      learner: learner._id,
      terms,
      message: message.trim(),
    })

    const initialSummary =
      terms.kind === 'paid'
        ? `Proposed paid session: ₹${terms.amount} / ${terms.rateUnit} for ${terms.skill}.`
        : `Proposed barter: ${terms.tradeSkill} in exchange for ${terms.skill}.`
    const firstChatText = message.trim() ? `${initialSummary} ${message.trim()}` : initialSummary
    await Message.create({ swap: swap._id, sender: req.user._id, text: firstChatText })

    await populateSwapDoc(swap)
    return res.status(201).json({ request: swap, user: publicUser(req.user) })
  } catch (error) {
    return next(error)
  }
})

app.patch('/api/swaps/:id', authenticate, async (req, res, next) => {
  const { action, terms, message = '' } = req.body
  if (!['accept', 'reject', 'counter'].includes(action)) {
    return res.status(400).json({ message: 'Choose accept, reject, or counter this offer.' })
  }
  if (action === 'counter' && (typeof message !== 'string' || message.length > 300)) {
    return res.status(400).json({ message: 'Counteroffer message must be 300 characters or fewer.' })
  }
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'That swap request could not be found.' })
  }
  try {
    const swap = await Swap.findById(req.params.id)
    if (!swap) {
      return res.status(404).json({ message: 'This offer could not be found.' })
    }
    const isParticipant =
      String(swap.from) === String(req.user._id) || String(swap.to) === String(req.user._id)
    if (!isParticipant) {
      return res.status(403).json({ message: 'This offer does not belong to your account.' })
    }

    if (action === 'counter') {
      if (!canActOnOffer(swap, req.user._id)) {
        return res.status(409).json({ message: 'It is not your turn to counter this offer.' })
      }
      const [teacher, learner, listing] = await Promise.all([
        User.findById(swap.teacher),
        User.findById(swap.learner),
        Listing.findById(swap.listing),
      ])
      if (!teacher || !learner || !listing || !validOfferTerms(terms, teacher, learner, listing)) {
        return res.status(400).json({ message: 'Those counter terms do not match the listing and both profiles.' })
      }
      swap.counterOffer = { terms, message: message.trim(), counterBy: req.user._id }
      swap.status = 'countered'
    } else {
      if (!canActOnOffer(swap, req.user._id)) {
        return res.status(409).json({ message: 'It is not your turn to respond to this offer.' })
      }
      if (action === 'accept') {
        swap.agreedTerms = swap.counterOffer?.terms || swap.terms
        swap.status = 'accepted'
      } else {
        swap.status = 'rejected'
      }
    }
    await swap.save()

    if (action === 'counter') {
      await Message.create({
        swap: swap._id,
        sender: req.user._id,
        text: counterMessageText(terms, message.trim(), 'INR'),
      })
    } else if (action === 'accept' && swap.agreedTerms) {
      const agreed = swap.agreedTerms
      const summary =
        agreed.kind === 'paid'
          ? `Finalized terms: ₹${agreed.amount} / ${agreed.rateUnit} for ${agreed.skill}. Ready for Mock UPI / Gateway payment.`
          : `Finalized barter: ${agreed.tradeSkill} in exchange for ${agreed.skill}.`
      await Message.create({
        swap: swap._id,
        sender: req.user._id,
        text: summary,
      })
    }

    await populateSwapDoc(swap)
    return res.json({ request: swap })
  } catch (error) {
    return next(error)
  }
})

app.post('/api/swaps/:id/mock-payment', authenticate, async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'That swap request could not be found.' })
  }
  try {
    const swap = await Swap.findById(req.params.id)
    if (!swap) return res.status(404).json({ message: 'That swap request could not be found.' })
    if (String(swap.from) !== String(req.user._id) && String(swap.to) !== String(req.user._id)) {
      return res.status(403).json({ message: 'This offer does not belong to your account.' })
    }
    if (String(swap.learner) !== String(req.user._id)) {
      return res.status(403).json({ message: 'Only the learner can start this payment.' })
    }
    if (swap.status !== 'accepted' || swap.agreedTerms?.kind !== 'paid') {
      return res.status(409).json({ message: 'Only accepted paid offers can be paid.' })
    }
    if (swap.payment?.status === 'paid') {
      await populateSwapDoc(swap)
      return res.json({ payment: swap.payment, request: swap, alreadyPaid: true })
    }

    const method = ['upi', 'card', 'wallet', 'bank'].includes(req.body?.method) ? req.body.method : 'upi'
    const currency = req.body?.currency === 'USD' ? 'USD' : 'INR'
    const payment = simulateMockPayment(swap.agreedTerms.amount, method, currency, {
      upiId: req.body?.upiId,
      upiApp: req.body?.upiApp,
    })
    const updatedSwap = await Swap.findOneAndUpdate(
      {
        _id: swap._id,
        learner: req.user._id,
        status: 'accepted',
        'agreedTerms.kind': 'paid',
        'payment.status': { $ne: 'paid' },
      },
      { $set: { payment } },
      { new: true, runValidators: true },
    )
    if (updatedSwap) {
      const amountLabel = currency === 'INR' ? `₹${payment.amount}` : `$${payment.amount}`
      const methodLabel =
        method === 'upi'
          ? `Mock UPI${payment.upiApp ? ` (${payment.upiApp})` : ''}`
          : method
      await Message.create({
        swap: swap._id,
        sender: req.user._id,
        text: `Mock payment confirmed: ${amountLabel} via ${methodLabel} (Ref ${payment.transactionId}).`,
      })
      await populateSwapDoc(updatedSwap)
      return res.json({ payment: updatedSwap.payment, request: updatedSwap, alreadyPaid: false })
    }

    const latestSwap = await Swap.findById(swap._id)
    if (latestSwap?.payment?.status === 'paid') {
      await populateSwapDoc(latestSwap)
      return res.json({ payment: latestSwap.payment, request: latestSwap, alreadyPaid: true })
    }
    return res.status(409).json({ message: 'This payment could not be completed. Please try again.' })
  } catch (error) {
    return next(error)
  }
})

app.get('/api/swaps/:id/messages', authenticate, async (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'That conversation could not be found.' })
  }
  try {
    const swap = await Swap.findOne({
      _id: req.params.id,
      $or: [{ from: req.user._id }, { to: req.user._id }],
    })
    if (!swap) return res.status(404).json({ message: 'That conversation could not be found.' })
    const messages = await Message.find({ swap: swap._id })
      .sort({ createdAt: 1 })
      .populate('sender', 'name')
    return res.json({ messages })
  } catch (error) {
    return next(error)
  }
})

app.post('/api/swaps/:id/messages', authenticate, async (req, res, next) => {
  const text = req.body.text
  if (!mongoose.isValidObjectId(req.params.id) || !isNonEmptyString(text, 1500)) {
    return res.status(400).json({ message: 'Write a message up to 1,500 characters.' })
  }
  try {
    const swap = await Swap.findOne({
      _id: req.params.id,
      $or: [{ from: req.user._id }, { to: req.user._id }],
    })
    if (!swap) return res.status(404).json({ message: 'That conversation could not be found.' })
    if (swap.status === 'rejected') {
      return res.status(409).json({ message: 'This conversation has been declined.' })
    }
    const message = await Message.create({
      swap: swap._id,
      sender: req.user._id,
      text: text.trim(),
    })
    await message.populate('sender', 'name')
    return res.status(201).json({ message })
  } catch (error) {
    return next(error)
  }
})

app.use((error, _req, res, _next) => {
  console.error('API request failed:', error)
  if (error instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({ message: error.message })
  }
  return res.status(500).json({ message: 'Something went wrong. Please try again.' })
})

const port = Number(process.env.PORT || 4000)
await mongoose.connect(process.env.MONGODB_URI)
app.listen(port, () => {
  console.log(`Swapmeet API listening on http://localhost:${port}`)
})

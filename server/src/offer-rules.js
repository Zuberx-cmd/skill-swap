function skillMatches(list, skill) {
  return (
    Array.isArray(list) &&
    list.some(
      (item) =>
        typeof item === 'string' &&
        typeof skill === 'string' &&
        item.toLowerCase() === skill.toLowerCase(),
    )
  )
}

function isSkill(value) {
  return typeof value === 'string' && value.trim().length > 0 && value.trim().length <= 50
}

export function counterMessageText(terms, message = '', currency = 'USD') {
  const symbol = currency === 'INR' ? '₹' : '$'
  const summary =
    terms.kind === 'paid'
      ? `Counteroffer: ${symbol}${terms.amount} / ${terms.rateUnit} for ${terms.skill}.`
      : `Counteroffer: ${terms.tradeSkill} in exchange for ${terms.skill}.`
  return message ? `${summary} ${message}` : summary
}

export function validOfferTerms(terms, teacher, learner, listing) {
  if (
    !terms ||
    !['barter', 'paid'].includes(terms.kind) ||
    !isSkill(terms.skill) ||
    !skillMatches(teacher.teachSkills, terms.skill) ||
    !skillMatches(learner.learnSkills, terms.skill) ||
    terms.skill.toLowerCase() !== listing.skill.toLowerCase()
  ) {
    return false
  }

  if (terms.kind === 'barter') {
    return (
      listing.acceptsBarter === true &&
      isSkill(terms.tradeSkill) &&
      skillMatches(learner.teachSkills, terms.tradeSkill) &&
      skillMatches(teacher.learnSkills, terms.tradeSkill) &&
      (listing.barterSkills.length === 0 ||
        listing.barterSkills.some((skill) => skill.toLowerCase() === terms.tradeSkill.toLowerCase()))
    )
  }

  return (
    listing.acceptsPaid !== false &&
    Number.isFinite(terms.amount) &&
    terms.amount >= 1 &&
    terms.amount <= 100000 &&
    ['hour', 'session', 'fixed'].includes(terms.rateUnit)
  )
}

export function canActOnOffer(offer, userId) {
  const isSender = String(offer.from) === String(userId)
  const isRecipient = String(offer.to) === String(userId)
  if (!isSender && !isRecipient) return false
  if (offer.status === 'pending') return isRecipient
  if (offer.status === 'countered') {
    return String(offer.counterOffer?.counterBy) !== String(userId)
  }
  return false
}

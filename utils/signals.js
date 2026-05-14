// Heuristic signals for fake review detection

const GENERIC_PHRASES = [
  /great place/i, /highly recommend/i, /will (definitely )?come back/i,
  /amazing experience/i, /five stars/i, /best .{0,20} (ever|in town|around)/i,
  /loved (it|this place)/i, /must try/i, /hidden gem/i, /don't miss/i,
  /10\/10/i, /exceeded (my )?expectations/i, /blew my mind/i,
]

const SERVICE_WORDS = /waiter|waitress|server|staff|service|host|bartender|chef/i
const AMBIANCE_WORDS = /noise|loud|quiet|cozy|decor|atmosphere|vibe|ambiance|seating/i
const PRICE_WORDS = /price|cheap|expensive|affordable|worth|value|overpriced|reasonable/i

export function genericPhraseCount(text) {
  return GENERIC_PHRASES.filter(p => p.test(text)).length
}

export function isSuspiciousLength(text) {
  return text.trim().length < 50
}

export function hasSpecificDetails(text) {
  return (
    SERVICE_WORDS.test(text) ||
    AMBIANCE_WORDS.test(text) ||
    PRICE_WORDS.test(text)
  )
}

export function isReviewerSuspicious(reviewer) {
  const flags = []
  if (reviewer.totalReviews < 3) flags.push('new_account')
  if (reviewer.totalReviews > 500) flags.push('review_mill')
  if (!reviewer.hasPhotos) flags.push('no_photos')
  if (reviewer.isLocalGuide && reviewer.totalReviews < 5) flags.push('fake_local_guide')
  return flags
}

export function isPostedInBurst(reviewDate, allReviewDates, windowDays = 3, threshold = 5) {
  const date = new Date(reviewDate)
  const nearby = allReviewDates.filter(d => {
    const diff = Math.abs(new Date(d) - date) / (1000 * 60 * 60 * 24)
    return diff <= windowDays
  })
  return nearby.length >= threshold
}

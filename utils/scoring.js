import {
  genericPhraseCount,
  hasSpecificDetails,
  isPostedInBurst,
} from './signals.js'
import { crossReferenceMenu } from './menu.js'

// Returns 0-100 trust score + breakdown of reasons
//
// Reliable signals only — removed: account photos, yearsActive (unreadable from DOM),
// and short-review penalty (length alone doesn't indicate fakeness).
//
// Score tiers: ≥65 trusted, 40–64 mixed, <40 suspicious
export function computeTrustScore(review, reviewer, menuItems, allReviewDates = []) {
  let score = 50
  const flags = []
  const boosts = []

  // --- Reviewer history (only extreme values are meaningful) ---
  if (reviewer.totalReviews === 0) {
    score -= 15; flags.push('No review history')
  } else if (reviewer.totalReviews <= 3) {
    score -= 8; flags.push('Very new account')
  } else if (reviewer.totalReviews >= 4 && reviewer.totalReviews <= 300) {
    score += 8; boosts.push('Established reviewer')
  } else if (reviewer.totalReviews > 500) {
    score -= 10; flags.push('Unusually high review count')
  }

  // --- Content quality (strongest reliable signals) ---
  const menuMatch = crossReferenceMenu(review.text, menuItems)
  if (menuMatch.verified) { score += 20; boosts.push(`Mentions real dish: ${menuMatch.dishes[0]}`) }

  if (review.photoCount > 0) { score += 15; boosts.push('Includes photo') }
  else { score -= 10; flags.push('No photo') }

  if (review.text.length > 300)      { score += 15; boosts.push('Detailed review') }
  else if (review.text.length > 150) { score += 8;  boosts.push('Moderate detail') }

  if (hasSpecificDetails(review.text)) { score += 15; boosts.push('Mentions service/ambiance/price') }

  // --- Red flags ---
  const genericCount = genericPhraseCount(review.text)
  if (genericCount >= 3)      { score -= 15; flags.push('Mostly generic phrases') }
  else if (genericCount >= 1) { score -= 5;  flags.push('Generic phrasing') }

  // Burst posting is a strong fake signal — many reviews posted in same window
  if (isPostedInBurst(review.date, allReviewDates)) { score -= 20; flags.push('Posted during review burst') }

  return {
    score: Math.max(0, Math.min(100, score)),
    flags,
    boosts,
    menuMatch,
  }
}

export function trustLabel(score) {
  if (score >= 65) return { label: 'Trusted', emoji: '✓', tier: 'trusted' }
  if (score >= 40) return { label: 'Mixed signals', emoji: '~', tier: 'mixed' }
  return { label: 'Suspicious', emoji: '⚠', tier: 'suspicious' }
}

export function detailLabel(review) {
  let points = 0
  if (review.photoCount > 0) points += 2
  if (review.text.length > 200) points += 2
  if (hasSpecificDetails(review.text)) points += 1
  if (points >= 4) return 'Very detailed'
  if (points >= 2) return 'Somewhat detailed'
  return 'Vague'
}

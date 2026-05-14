// Runs on Google Maps pages — extracts reviews, injects trust badges

const REVIEW_SELECTOR = '[data-review-id]'
const PROCESSED_ATTR = 'data-tr-processed'

let observer = null
let isProcessing = false

function extractReviews() {
  const nodes = document.querySelectorAll(`${REVIEW_SELECTOR}:not([${PROCESSED_ATTR}])`)
  return Array.from(nodes).map(node => {
    const text = node.querySelector('.wiI7pd, [data-expandable-section]')?.textContent?.trim() || ''
    const rating = node.querySelector('[aria-label*="star"]')?.getAttribute('aria-label') || ''
    const reviewerName = node.querySelector('.d4r55')?.textContent?.trim() || ''
    const reviewerMeta = node.querySelector('.RfnDt')?.textContent?.trim() || ''
    const photos = node.querySelectorAll('button[jsaction*="photo"]')

    // Parse reviewer stats from meta text like "142 reviews · 38 photos"
    const reviewMatch = reviewerMeta.match(/(\d+)\s+review/)
    const photoMatch = reviewerMeta.match(/(\d+)\s+photo/)
    const localGuide = reviewerMeta.toLowerCase().includes('local guide')

    return {
      id: node.getAttribute('data-review-id'),
      text,
      rating,
      date: node.querySelector('.rsqaWe')?.textContent?.trim() || '',
      photoCount: photos.length,
      reviewer: {
        name: reviewerName,
        totalReviews: reviewMatch ? parseInt(reviewMatch[1]) : 0,
        hasPhotos: !!photoMatch,
        isLocalGuide: localGuide,
        yearsActive: 0, // not available in DOM without clicking profile
      },
    }
  })
}

function extractPlaceId() {
  const match = location.href.match(/place\/[^/]+\/([\w:]+)/)
  return match?.[1] || null
}

function extractPlaceName() {
  const h1 = document.querySelector('h1.DUwDvf, h1[class*="fontHeadlineLarge"], h1')
  if (h1?.textContent?.trim()) return h1.textContent.trim()
  const titleMatch = document.title.match(/^(.+?)\s*[-–|]/)
  return titleMatch?.[1]?.trim() || ''
}

function extractPlaceCategory() {
  // Google Maps shows a category label (e.g. "Bar", "Coffee shop", "Bakery") near the top
  const selectors = [
    '[jsaction*="pane.rating.category"] span',
    '[jsaction*="pane.rating.category"]',
    'button[jsaction*="category"] span',
    'button[jsaction*="category"]',
    '.DkEaL',
    '[data-item-id="category"]',
  ]
  for (const sel of selectors) {
    const text = document.querySelector(sel)?.textContent?.trim()
    if (text && text.length < 60) return text.toLowerCase()
  }
  return ''
}

function injectBadge(reviewElement, result) {
  if (reviewElement.querySelector('.tr-badge')) return

  const tier =
    result.score >= 65 ? 'trusted' : result.score >= 40 ? 'mixed' : 'suspicious'
  const emoji = tier === 'trusted' ? '✓' : tier === 'mixed' ? '~' : '⚠'
  const label = tier === 'trusted' ? 'Truthful' : tier === 'mixed' ? 'Mixed' : 'Suspicious'
  const score10 = Math.max(1, Math.round(result.score / 10))

  const badge = document.createElement('div')
  badge.className = `tr-badge tr-${tier}`
  badge.innerHTML = `<span class="tr-score">${emoji} ${label} · ${score10}/10</span>`

  reviewElement.insertAdjacentElement('afterbegin', badge)
  reviewElement.setAttribute(PROCESSED_ATTR, '1')
}

function reorderByTrust(results) {
  const container = document.querySelector('[data-review-id]')?.parentElement
  if (!container) return

  const sorted = [...results].sort((a, b) => b.score - a.score)
  sorted.forEach(result => {
    const el = document.querySelector(`[data-review-id="${result.reviewId}"]`)
    if (el) container.appendChild(el) // move to end in trust order
  })
}

function injectNameBadge(results, restaurantAnalysis = {}) {
  const existing = document.getElementById('tr-name-badge')
  if (existing) existing.remove()

  const total = results.length
  if (!total) return

  const { nameMenuMatch } = restaurantAnalysis

  // Primary signal: does the menu match what the restaurant claims to be?
  let tier, primaryText
  if (nameMenuMatch?.checked) {
    if (nameMenuMatch.matched) {
      tier = 'trusted'
      const cuisine = nameMenuMatch.cuisines[0] || 'claimed'
      primaryText = `✓ Menu matches ${cuisine} cuisine`
    } else {
      tier = 'suspicious'
      const cuisine = nameMenuMatch.cuisines[0] || 'claimed'
      primaryText = `⚠ Menu doesn't match ${cuisine} description`
    }
  } else {
    tier = 'mixed'
    primaryText = '~ Menu not verified'
  }

  // Secondary: brief review authenticity note
  const suspicious = results.filter(r => r.score < 40).length
  const avgScore = Math.round(results.reduce((sum, r) => sum + r.score, 0) / total)
  const score10 = Math.max(1, Math.round(avgScore / 10))
  const reviewNote = suspicious / total >= 0.4
    ? ` · ${suspicious}/${total} reviews suspicious`
    : ` · Reviews ${score10}/10`

  const badge = document.createElement('div')
  badge.id = 'tr-name-badge'
  badge.className = `tr-name-badge tr-name-${tier}`
  badge.innerHTML = `<span class="tr-name-primary">${primaryText}</span><span class="tr-name-reviews">${reviewNote}</span>`

  const h1 = document.querySelector('h1.DUwDvf, h1[class*="fontHeadlineLarge"], h1')
  if (h1) h1.insertAdjacentElement('afterend', badge)
}

async function processReviews() {
  if (isProcessing) return
  const reviews = extractReviews()
  if (!reviews.length) return

  isProcessing = true
  if (observer) observer.disconnect()

  // Guard: extension context is invalidated when the extension is reloaded mid-session
  if (!chrome?.runtime?.sendMessage) {
    if (observer) observer.disconnect()
    isProcessing = false
    return
  }

  const placeId = extractPlaceId()
  const placeName = extractPlaceName()
  const placeCategory = extractPlaceCategory()
  chrome.runtime.sendMessage(
    { type: 'ANALYZE_REVIEWS', payload: { reviews, placeId, placeName, placeCategory } },
    response => {
      if (chrome.runtime.lastError || !response) { isProcessing = false; startObserver(); return }
      if (response.notRestaurant) { isProcessing = false; startObserver(); return }
      const { reviews: results, restaurantAnalysis } = response
      results.forEach(result => {
        const el = document.querySelector(`[data-review-id="${result.reviewId}"]`)
        if (el) injectBadge(el, result)
      })
      injectNameBadge(results, restaurantAnalysis)
      reorderByTrust(results)
      isProcessing = false
      startObserver()
    }
  )
}

function startObserver() {
  if (observer) observer.disconnect()
  observer = new MutationObserver(() => {
    clearTimeout(window._trDebounce)
    window._trDebounce = setTimeout(processReviews, 800)
  })
  observer.observe(document.body, { childList: true, subtree: true })
}

// Kick off on load and watch for Google Maps' dynamic navigation
processReviews()
startObserver()

import { computeTrustScore } from './utils/scoring.js'
import { fetchPlaceInfo, isRestaurantPlace } from './utils/menu.js'
import { checkNameMenuMatch, detectCuisineFromName, getCuisineKeywords } from './utils/cuisine.js'

// Matches category labels shown by Google Maps (e.g. "Bar", "Coffee shop", "Bakery")
// and falls back to place name when the category can't be read from the DOM
const NON_RESTAURANT_RE = /\b(bar|pub|tavern|brewery|taproom|saloon|bakery|boulangerie|patisserie|caf[eé]|coffee|tea\s+house|night\s*club|jazz\s+club|lounge|winery|wine\s+bar|cocktail|dispensary|salon|spa|barbershop)\b/i

function isNonRestaurant(category, name) {
  // Category label is reliable ("Bar", "Coffee shop", etc.) — prefer it over name
  if (category) return NON_RESTAURANT_RE.test(category)
  // Fall back to name only when Maps didn't expose a category
  return NON_RESTAURANT_RE.test(name)
}


chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message.type === 'ANALYZE_REVIEWS') {
    handleAnalysis(message.payload).then(sendResponse)
    return true // keep channel open for async
  }
})

async function handleAnalysis({ reviews, placeId, placeName = '', placeCategory = '' }) {
  const { googleApiKey } = await chrome.storage.sync.get(['googleApiKey'])

  // realMenuItems = actual items from Google API, used for name-menu consistency check
  // menuItems     = real items or cuisine-keyword surrogates, used for per-review dish scoring
  let realMenuItems = []
  let menuItems = []

  if (googleApiKey) {
    const info = await fetchPlaceInfo(placeId, googleApiKey)
    if (!isRestaurantPlace(info.types)) return { notRestaurant: true }
    realMenuItems = info.menuItems
    menuItems = realMenuItems
  } else if (isNonRestaurant(placeCategory, placeName)) {
    return { notRestaurant: true }
  }

  // No real menu — build surrogate keywords from the place name so per-review
  // dish scoring still works (e.g. "gyros" gets credit at a Greek restaurant)
  if (!menuItems.length) {
    const cuisines = detectCuisineFromName(placeName)
    if (cuisines.length) menuItems = getCuisineKeywords(cuisines)
  }

  const allDates = reviews.map(r => r.date)

  const scored = reviews.map(review => {
    const heuristic = computeTrustScore(review, review.reviewer, menuItems, allDates)
    return {
      reviewId: review.id,
      score: Math.max(0, Math.min(100, heuristic.score)),
      flags: heuristic.flags,
      boosts: heuristic.boosts,
      menuMatch: heuristic.menuMatch,
    }
  })

  const menuMatchCount = scored.filter(r => r.menuMatch?.verified).length
  const noPhotoCount = reviews.filter(r => !r.photoCount).length

  return {
    reviews: scored.sort((a, b) => b.score - a.score),
    restaurantAnalysis: {
      nameMenuMatch: checkNameMenuMatch(placeName, realMenuItems),
      menuMatchRate: { matched: menuMatchCount, total: scored.length },
      noPhotoRate: { noPhoto: noPhotoCount, total: reviews.length },
    },
  }
}

// Menu extraction and cross-reference

const RESTAURANT_TYPES = new Set([
  'restaurant',
  'fast_food_restaurant',
  'meal_delivery',
  'meal_takeaway',
])

export function isRestaurantPlace(types = []) {
  return types.some(t => RESTAURANT_TYPES.has(t) || t.endsWith('_restaurant'))
}

export async function fetchPlaceInfo(placeId, googleApiKey) {
  try {
    const res = await fetch(
      `https://places.googleapis.com/v1/places/${placeId}`,
      {
        headers: {
          'X-Goog-Api-Key': googleApiKey,
          'X-Goog-FieldMask': 'displayName,menuItems,types',
        },
      }
    )
    const data = await res.json()
    return {
      menuItems: (data.menuItems || []).map(item => item.displayName?.text || item.name || ''),
      types: data.types || [],
    }
  } catch {
    return { menuItems: [], types: [] }
  }
}

// Keep for backward compatibility
export async function fetchMenuItems(placeId, googleApiKey) {
  const { menuItems } = await fetchPlaceInfo(placeId, googleApiKey)
  return menuItems
}

// Fallback: scrape menu items visible in the Maps DOM
export function extractMenuFromDOM() {
  const items = []
  // Google Maps renders menu sections under aria-label="Menu" in some regions
  document.querySelectorAll('[aria-label="Menu"] span, [data-section-id="menu"] span').forEach(el => {
    const text = el.textContent.trim()
    if (text.length > 2 && text.length < 60) items.push(text)
  })
  return [...new Set(items)]
}

export function crossReferenceMenu(reviewText, menuItems) {
  if (!menuItems.length) return { verified: false, dishes: [] }
  const lower = reviewText.toLowerCase()
  const matched = menuItems.filter(item => lower.includes(item.toLowerCase()))
  return { verified: matched.length > 0, dishes: matched }
}

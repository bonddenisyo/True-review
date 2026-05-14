// Cuisine keyword maps and name-to-menu verification

const CUISINE_MAP = {
  greek:         ['souvlaki', 'gyros', 'gyro', 'moussaka', 'tzatziki', 'spanakopita', 'feta', 'dolmades', 'baklava', 'pita', 'kebab', 'halloumi', 'saganaki', 'loukoumades'],
  italian:       ['pizza', 'pasta', 'risotto', 'tiramisu', 'carbonara', 'lasagna', 'bruschetta', 'gelato', 'gnocchi', 'arancini', 'focaccia', 'cannoli', 'prosciutto', 'calzone', 'osso buco'],
  japanese:      ['sushi', 'ramen', 'tempura', 'miso', 'edamame', 'teriyaki', 'udon', 'sashimi', 'katsu', 'yakitori', 'takoyaki', 'bento', 'gyoza', 'tonkatsu', 'wagyu'],
  chinese:       ['dim sum', 'dumpling', 'fried rice', 'wonton', 'spring roll', 'char siu', 'congee', 'lo mein', 'chow mein', 'baozi', 'mapo tofu', 'peking duck'],
  mexican:       ['taco', 'burrito', 'quesadilla', 'guacamole', 'enchilada', 'salsa', 'nachos', 'churro', 'tamale', 'carnitas', 'elote', 'mole', 'chile relleno'],
  thai:          ['pad thai', 'satay', 'tom yum', 'larb', 'mango sticky rice', 'green curry', 'massaman', 'papaya salad', 'thai basil', 'tom kha'],
  indian:        ['curry', 'naan', 'biryani', 'samosa', 'tikka masala', 'dal', 'paneer', 'vindaloo', 'korma', 'tandoori', 'chutney', 'masala', 'chapati', 'paratha'],
  french:        ['croissant', 'baguette', 'crepe', 'ratatouille', 'bouillabaisse', 'escargot', 'coq au vin', 'tarte tatin', 'foie gras', 'quiche'],
  spanish:       ['paella', 'tapas', 'gazpacho', 'jamon', 'chorizo', 'patatas bravas', 'croqueta', 'empanada', 'albondigas'],
  korean:        ['kimchi', 'bibimbap', 'bulgogi', 'japchae', 'tteokbokki', 'galbi', 'samgyeopsal', 'sundubu', 'pajeon'],
  vietnamese:    ['pho', 'banh mi', 'bun bo', 'com tam', 'bun cha', 'goi cuon', 'banh xeo'],
  mediterranean: ['hummus', 'falafel', 'shawarma', 'kebab', 'tabbouleh', 'fattoush', 'pita', 'baba ganoush', 'mezze'],
  american:      ['burger', 'hot dog', 'mac and cheese', 'fries', 'wings', 'ribs', 'brisket', 'pulled pork', 'coleslaw'],
  seafood:       ['fish', 'shrimp', 'lobster', 'crab', 'oyster', 'scallop', 'salmon', 'tuna', 'cod', 'clam', 'mussel', 'calamari'],
  steakhouse:    ['steak', 'ribeye', 'filet mignon', 'sirloin', 't-bone', 'porterhouse', 'prime rib'],
}

const NAME_TRIGGERS = {
  greek:         ['greek', 'hellenic', 'athenian', 'olymp', 'acropol', 'zorba', 'mykonos', 'santorini', 'athens', 'thessalon', 'sparta', 'agora', 'taverna'],
  italian:       ['italian', 'italia', 'trattoria', 'osteria', 'ristorante', 'pizzeria', 'roman', 'venice', 'venetian', 'milan', 'tuscany', 'tuscan', 'sicilian', 'napoli', 'naples'],
  japanese:      ['japanese', 'japan', 'tokyo', 'osaka', 'kyoto', 'izakaya', 'teppanyaki', 'yakitori'],
  chinese:       ['chinese', 'china', 'beijing', 'shanghai', 'cantonese', 'szechuan', 'hunan', 'mandarin', 'hong kong', 'dim sum'],
  mexican:       ['mexican', 'mexico', 'taqueria', 'cantina', 'jalisco', 'oaxaca', 'aztec', 'mayan'],
  thai:          ['thai', 'thailand', 'bangkok', 'phuket', 'siamese'],
  indian:        ['indian', 'india', 'delhi', 'mumbai', 'tandoor', 'punjabi', 'bengali', 'kerala'],
  french:        ['french', 'france', 'paris', 'parisian', 'bistro', 'brasserie', 'bordeaux', 'lyon', 'provence'],
  spanish:       ['spanish', 'spain', 'tapas', 'madrid', 'barcelona', 'seville', 'iberian'],
  korean:        ['korean', 'korea', 'seoul', 'busan'],
  vietnamese:    ['vietnamese', 'vietnam', 'saigon', 'hanoi', 'viet'],
  mediterranean: ['mediterranean', 'mediter'],
  seafood:       ['seafood', 'fish market', 'oyster bar', 'crab shack', "fisherman"],
  steakhouse:    ['steakhouse', 'steak house', 'chophouse', 'chop house'],
}

export function getCuisineKeywords(cuisines) {
  return [...new Set(cuisines.flatMap(c => CUISINE_MAP[c] || []))]
}

export function detectCuisineFromName(placeName) {
  const lower = placeName.toLowerCase()
  const found = []
  for (const [cuisine, triggers] of Object.entries(NAME_TRIGGERS)) {
    if (triggers.some(t => lower.includes(t))) found.push(cuisine)
  }
  return found
}

export function checkNameMenuMatch(placeName, menuItems) {
  const cuisines = detectCuisineFromName(placeName)
  if (!cuisines.length || !menuItems.length) {
    return { checked: false, cuisines: [], matched: false, matchedKeywords: [], details: '' }
  }

  const menuText = menuItems.map(i => i.toLowerCase()).join(' ')
  const scored = cuisines.map(cuisine => {
    const keywords = CUISINE_MAP[cuisine] || []
    const matched = keywords.filter(kw => menuText.includes(kw))
    return { cuisine, matched, ratio: matched.length / Math.max(keywords.length, 1) }
  }).sort((a, b) => b.ratio - a.ratio)

  const best = scored[0]
  const isMatch = best.matched.length >= 1

  return {
    checked: true,
    cuisines,
    matched: isMatch,
    matchedKeywords: best.matched.slice(0, 4),
    details: isMatch
      ? `Menu matches ${best.cuisine} cuisine (${best.matched.slice(0, 3).join(', ')})`
      : `Menu doesn't match expected ${cuisines.join('/')} cuisine`,
  }
}

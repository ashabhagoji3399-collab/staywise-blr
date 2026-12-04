// Local, dependency-free intent + matching engine for the StayWise BLR chatbot.
// All matching runs against the real `properties` array from AppContext.

import { BENGALURU_LOCALITIES } from '../data/localities.js';

const FACILITY_KEYWORDS = [
  { key: 'food', pattern: /\b(food|meal|meals|hungry|eat|eats|tiffin|breakfast|lunch|dinner|mess)\b/i },
  { key: 'wifi', pattern: /\b(wi-?fi|internet|net|network|bandwidth|broadband)\b/i },
  { key: 'ac', pattern: /\b(ac|a\.c\.|air\s?condition(?:er|ing)?|aircon|cooling|cool room)\b/i },
];

const GENDER_PATTERNS = [
  { gender: 'Female', pattern: /\b(girl|girls|lady|ladies|women|woman|female|her|she)\b/i },
  { gender: 'Male', pattern: /\b(boy|boys|man|men|male|guy|guys|him|he)\b/i },
  { gender: 'Co-living', pattern: /\b(co-?living|co-living|mixed|couple|unisex|anyone)\b/i },
];

// Common spellings / shorthand for Bengaluru localities. Each alias maps to
// the canonical locality name used in `properties[].locality`.
const LOCALITY_ALIASES = [
  { alias: 'j p nagar', canonical: 'jp nagar' },
  { alias: 'jp nagar', canonical: 'jp nagar' },
  { alias: 'jayanagar', canonical: 'jayanagar' },
  { alias: 'hsr', canonical: 'hsr layout' },
  { alias: 'hsr layout', canonical: 'hsr layout' },
  { alias: 'btm', canonical: 'btm layout' },
  { alias: 'btm layout', canonical: 'btm layout' },
  { alias: 'm g road', canonical: 'mg road' },
  { alias: 'mg road', canonical: 'mg road' },
  { alias: 'kormangala', canonical: 'koramangala' },
  { alias: 'koramangla', canonical: 'koramangala' },
  { alias: 'koramangala', canonical: 'koramangala' },
  { alias: 'indira nagar', canonical: 'indiranagar' },
  { alias: 'indiranagar', canonical: 'indiranagar' },
  { alias: 'bellendhur', canonical: 'bellandur' },
  { alias: 'bellendur', canonical: 'bellandur' },
  { alias: 'bellandur', canonical: 'bellandur' },
  { alias: 'marathahalli', canonical: 'marathahalli' },
  { alias: 'marathalli', canonical: 'marathahalli' },
  { alias: 'heball', canonical: 'hebbal' },
  { alias: 'hebbal', canonical: 'hebbal' },
  { alias: 'yelahanaka', canonical: 'yelahanka' },
  { alias: 'yelahanka new town', canonical: 'yelahanka' },
  { alias: 'yelahanka', canonical: 'yelahanka' },
  { alias: 'whitefield', canonical: 'whitefield' },
  { alias: 'itpl', canonical: 'whitefield' },
  { alias: 'electronic city phase 1', canonical: 'electronic city' },
  { alias: 'electronic city phase 2', canonical: 'electronic city' },
  { alias: 'electronic city', canonical: 'electronic city' },
  { alias: 'ecity', canonical: 'electronic city' },
  { alias: 'sarjapur', canonical: 'sarjapur road' },
  { alias: 'sarjapura', canonical: 'sarjapur road' },
  { alias: 'sarjapur road', canonical: 'sarjapur road' },
  { alias: 'rt nagar', canonical: 'rt nagar' },
  { alias: 'kadubeesanahalli', canonical: 'kadubeesanahalli' },
  { alias: 'kadugodi', canonical: 'kadubeesanahalli' },
  { alias: 'mahadevapura', canonical: 'mahadevapura' },
  { alias: 'brookefield', canonical: 'brookefield' },
  { alias: 'k r puram', canonical: 'kr puram' },
  { alias: 'kr puram', canonical: 'kr puram' },
  { alias: 'krishnarajapuram', canonical: 'kr puram' },
  { alias: 'peenya', canonical: 'peenya' },
  { alias: 'yeshwanthpur', canonical: 'yeshwanthpur' },
  { alias: 'yeswanthpur', canonical: 'yeshwanthpur' },
  { alias: 'vijayanagar', canonical: 'vijayanagar' },
  { alias: 'rajajinagar', canonical: 'rajajinagar' },
  { alias: 'basavanagudi', canonical: 'basavanagudi' },
  { alias: 'basavangudi', canonical: 'basavanagudi' },
  { alias: 'bommanahalli', canonical: 'bommanahalli' },
  { alias: 'domlur', canonical: 'domlur' },
  { alias: 'devenahalli', canonical: 'devanahalli' },
  { alias: 'devanahalli', canonical: 'devanahalli' },
  { alias: 'jakkur', canonical: 'jakkur' },
  { alias: 'thanisandra', canonical: 'thanisandra' },
  { alias: 'hennur', canonical: 'hennur' },
  { alias: 'nagawara', canonical: 'nagawara' },
  { alias: 'nagarwara', canonical: 'nagawara' },
  { alias: 'sahakar nagar', canonical: 'sahakar nagar' },
  { alias: 'sahakara nagar', canonical: 'sahakar nagar' },
  { alias: 'hoodi', canonical: 'hoodi' },
  { alias: 'begur', canonical: 'begur' },
  { alias: 'bannerghatta', canonical: 'bannerghatta road' },
  { alias: 'bannerghatta road', canonical: 'bannerghatta road' },
  { alias: 'kundalahalli', canonical: 'kundalahalli' },
  { alias: 'varthur', canonical: 'varthur' },
  { alias: 'cv raman nagar', canonical: 'cv raman nagar' },
  { alias: 'shivaji nagar', canonical: 'shivaji nagar' },
  { alias: 'malleswaram', canonical: 'malleswaram' },
  { alias: 'malleshwaram', canonical: 'malleswaram' },
  { alias: 'nagarbhavi', canonical: 'nagarbhavi' },
  { alias: 'nagarabhavi', canonical: 'nagarbhavi' },
  { alias: 'rr nagar', canonical: 'rr nagar' },
  { alias: 'kodathi', canonical: 'kodathi' },
].sort((a, b) => b.alias.length - a.alias.length);

export function extractSearchCriteria(text, properties = []) {
  const lower = text.toLowerCase();
  const criteria = { locality: '', gender: '', maxRent: null, minRent: null, facilities: [] };

  // Locality — match against known localities AND whatever exists in data
  const localityNames = new Set(BENGALURU_LOCALITIES.map((l) => l.name.toLowerCase()));
  (properties || []).forEach((p) => {
    if (p.locality) localityNames.add(p.locality.toLowerCase());
  });
  // longest names first so "hsr layout" wins over a shorter partial match
  const sortedNames = [...localityNames].sort((a, b) => b.length - a.length);
  for (const name of sortedNames) {
    const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\b${escaped}\\b`, 'i').test(lower)) {
      criteria.locality = name;
      break;
    }
  }

  // Spelling variants / shorthand ("j p nagar", "hsr", "m g road", "sarjapur")
  if (!criteria.locality) {
    for (const { alias, canonical } of LOCALITY_ALIASES) {
      const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`\\b${escaped}\\b`, 'i').test(lower)) {
        criteria.locality = canonical;
        break;
      }
    }
  }

  // Gender
  for (const { gender, pattern } of GENDER_PATTERNS) {
    if (pattern.test(lower)) {
      criteria.gender = gender;
      break;
    }
  }

  // Budget numbers — supports "under 10000", "10k", "between 8k and 12k"
  const moneyMatches = [...lower.matchAll(/(\d{3,6})\s*(k)?/g)];
  const numbers = moneyMatches
    .map((m) => {
      const base = parseInt(m[1], 10);
      return m[2] ? base * 1000 : base;
    })
    .filter((n) => n >= 2000 && n <= 200000);

  if (numbers.length >= 2 && /\bbetween\b|\bfrom\b.+\bto\b/.test(lower)) {
    criteria.minRent = Math.min(numbers[0], numbers[1]);
    criteria.maxRent = Math.max(numbers[0], numbers[1]);
  } else if (numbers.length > 0) {
    // Use the first sensible number; with "between X and Y" handled above
    const first = numbers[0];
    const second = numbers[1];
    if (second && /\band\b|\-/.test(lower) && !/\b(under|below|max|upto|less|budget)\b/.test(lower)) {
      criteria.minRent = first;
      criteria.maxRent = second;
    } else {
      criteria.maxRent = first;
    }
  }

  // Facilities
  FACILITY_KEYWORDS.forEach(({ key, pattern }) => {
    if (pattern.test(lower) && !criteria.facilities.includes(key)) {
      criteria.facilities.push(key);
    }
  });

  return criteria;
}

export function searchProperties(text, properties = []) {
  const criteria = extractSearchCriteria(text, properties);
  const lower = text.toLowerCase();
  const hasLocality = !!criteria.locality;
  const hasGender = !!criteria.gender;
  const hasBudget = criteria.maxRent != null || criteria.minRent != null;
  const hasFacilities = criteria.facilities.length > 0;
  const isSearch = hasLocality || hasGender || hasBudget || hasFacilities || /\b(pg|pgs|hostel|stay|room|rent|flat|accommodation|paying guest)\b/.test(lower);

  if (!isSearch) return null;

  let results = (properties || []).filter((p) => p && p.available !== false);

  if (hasLocality) {
    const loc = criteria.locality;
    results = results.filter(
      (p) =>
        (p.locality || '').toLowerCase().includes(loc) ||
        (p.address || '').toLowerCase().includes(loc) ||
        (p.landmark || '').toLowerCase().includes(loc)
    );
  }
  if (hasGender) {
    results = results.filter(
      (p) => (p.genderPreference || '').toLowerCase().replace(/[\s-]+/g, '') === criteria.gender.toLowerCase().replace(/[\s-]+/g, '')
    );
  }
  // Listings without a published rent can never satisfy a budget filter.
  if (criteria.maxRent != null) {
    results = results.filter((p) => p.monthlyRent != null && Number(p.monthlyRent) <= criteria.maxRent);
  }
  if (criteria.minRent != null) {
    results = results.filter((p) => p.monthlyRent != null && Number(p.monthlyRent) >= criteria.minRent);
  }
  criteria.facilities.forEach((key) => {
    results = results.filter((p) => p.facilities?.[key] === true);
  });

  // Sort: featured first, then by rent ascending (unknown rent last)
  results = [...results].sort((a, b) => {
    if (!!a.featured !== !!b.featured) return a.featured ? -1 : 1;
    return (a.monthlyRent ?? Infinity) - (b.monthlyRent ?? Infinity);
  });

  return { criteria, results: results.slice(0, 4), total: results.length };
}

function describeCriteria(criteria) {
  const parts = [];
  if (criteria.locality) parts.push(`in ${criteria.locality}`);
  if (criteria.gender) parts.push(`for ${criteria.gender.toLowerCase()}`);
  if (criteria.maxRent != null && criteria.minRent != null) {
    parts.push(`between ₹${criteria.minRent.toLocaleString('en-IN')} and ₹${criteria.maxRent.toLocaleString('en-IN')}`);
  } else if (criteria.maxRent != null) {
    parts.push(`under ₹${criteria.maxRent.toLocaleString('en-IN')}/month`);
  } else if (criteria.minRent != null) {
    parts.push(`above ₹${criteria.minRent.toLocaleString('en-IN')}/month`);
  }
  const labels = { food: 'food', wifi: 'Wi-Fi', ac: 'AC' };
  if (criteria.facilities.length) {
    parts.push(`with ${criteria.facilities.map((f) => labels[f] || f).join(', ')}`);
  }
  return parts.join(' ');
}

const FAQS = [
  {
    pattern: /\b(deposit|security deposit|advance|token|booking amount|caution)\b/i,
    answer:
      'Security deposits on StayWise BLR typically range from ₹10,000 to ₹25,000 depending on the PG — usually around 1–2 months of rent. Every listing shows its exact deposit on the detail page before you enquire. Always pay deposits only after visiting the property and speaking with the owner.',
  },
  {
    pattern: /\b(food|meal|meals|mess|tiffin|hungry|eat)\b/i,
    answer:
      'Many Bengaluru PGs include homely meals. On each listing you will see the exact meal plan (e.g. breakfast & dinner, or 3 meals daily) under "Meal Details", and the "Meals" amenity tag. Want me to find PGs with food included? Just tell me the locality and budget.',
  },
  {
    pattern: /\b(safe|safety|secure|women|ladies|girls safe|theft|cctv|security)\b/i,
    answer:
      'For women\'s safety, prefer listings marked "Female" or "Ladies" — these are women-only PGs with controlled entry. Look for 24/7 CCTV, biometric entry, and on-site managers. Never pay a full year\'s rent or deposit before visiting and verifying the property.',
  },
  {
    pattern: /\b(book|booking|enquiry|enquire|contact|owner|visit|schedule)\b/i,
    answer:
      'Booking is easy: open any listing, check the photos and amenities, then use the Enquiry form on the detail page to send your move-in date, occupancy preference and message to the owner. The owner typically responds with a visit slot. You can also sign in to track all your enquiries in one place.',
  },
  {
    pattern: /\b(rent|price|cost|budget|cheap|expensive|affordable)\b/i,
    answer:
      'Rents on StayWise BLR range roughly from ₹7,800 to ₹16,200/month depending on locality, room type and amenities. Koramangala, Indiranagar and Whitefield are premium; HSR Layout, BTM and Electronic City are more budget-friendly. Tell me your locality and budget and I\'ll show matching PGs.',
  },
  {
    pattern: /\b(localit|area|where|which area|neighbourhood|location)\b/i,
    answer:
      'We currently have live listings in Koramangala, Indiranagar, HSR Layout, Whitefield, BTM Layout, Electronic City, Bellandur, Jayanagar and Hebbal. Ask me e.g. "PG in Koramangala under 15000" and I\'ll pull matching listings with rent and links.',
  },
  {
    pattern: /\b(notice|leave|vacate|lock-?in|contract|agreement|documents)\b/i,
    answer:
      'Most Bengaluru PGs ask for a 30-day notice period before you vacate (a few student hostels are 15 days). Check the "Notice Period" field on each listing before shortlisting. It\'s always wise to get a simple written agreement covering rent, deposit refund terms and maintenance charges.',
  },
  {
    pattern: /\b(visit|see|view|photos|images|look)\b/i,
    answer:
      'Every listing has real photos, address, landmark and amenities. Open the listing page to see everything, then send an enquiry to request a visit — owners usually confirm a slot within a day. Always visit before paying anything.',
  },
];

const GREETING = /^(hi|hii+|hello|hey|yo|hola|namaste|good\s?(morning|afternoon|evening))\b/i;
const THANKS = /\b(thanks|thank you|thx|ty|great|awesome|perfect|nice)\b/i;
const COMPARE_INTENT = /\b(compare|comparison|vs|versus|difference between|side by side)\b/i;

export function getSuggestedQuestions(properties = []) {
  const localities = [...new Set((properties || []).map((p) => p.locality).filter(Boolean))];
  const loc = localities[0] || 'Koramangala';
  const loc2 = localities[1] || 'HSR Layout';
  return [
    `PG in ${loc} under 15000`,
    `Girls PG with food and AC in ${loc2}`,
    'PG under 10000 for boys with Wi-Fi',
    'What is the security deposit?',
    'How do I book a PG safely?',
    'Compare PGs',
  ];
}

export function processUserMessage(text, properties = []) {
  const trimmed = (text || '').trim();
  if (!trimmed) return null;

  const search = searchProperties(trimmed, properties);
  const lower = trimmed.toLowerCase();
  const criteria = search?.criteria;

  // "Strong" search signals — an explicit locality, a budget number, an
  // imperative verb, or gender+amenity combos. Questions like "how do I book
  // a PG?" or "is it safe for girls?" have none of these, so FAQs win.
  const strongSearch = !!(
    criteria &&
    (criteria.locality ||
      criteria.maxRent != null ||
      criteria.minRent != null ||
      /\b(find|show|search|looking|need|want|get me|list|available)\b/.test(lower) ||
      (criteria.facilities.length > 0 && criteria.gender))
  );

  if (GREETING.test(lower)) {
    return {
      text: "Hi! I'm the StayWise BLR assistant. I can search PGs by locality, budget, gender and amenities — or answer questions about deposits, food, safety and booking. What are you looking for?",
      results: [],
      followups: getSuggestedQuestions(properties).slice(0, 4),
    };
  }

  if (COMPARE_INTENT.test(lower) && !strongSearch) {
    return {
      text: 'You can compare PGs side-by-side! Run any search (e.g. "PG in Koramangala"), then tap the "Compare" button on the listings you want. Or tell me which PGs by name, like "compare Banyan Grove and ITPL Canopy".',
      results: [],
      followups: ['PG in Koramangala', 'PG in HSR Layout', 'What is the security deposit?'],
    };
  }

  if (!strongSearch) {
    for (const faq of FAQS) {
      if (faq.pattern.test(lower)) {
        return {
          text: faq.answer,
          results: [],
          followups: getSuggestedQuestions(properties).slice(0, 3),
        };
      }
    }
  }

  // Search intent — explicit listings request
  if (search) {
    const { results, total } = search;
    const desc = describeCriteria(criteria);
    const where = desc ? ` ${desc}` : '';
    if (results.length > 0) {
      return {
        text: total > results.length
          ? `Found ${total} PGs${where}. Showing the top ${results.length} — tap any card for full details, rent and amenities.`
          : `Here are ${total} PG${total === 1 ? '' : 's'}${where}. Tap a card to see photos, deposit and full details.`,
        results,
        followups: ['What is the security deposit?', 'How do I book safely?', 'Compare these PGs'],
      };
    }
    // Honest empty result — suggest relaxing filters
    const availableLocs = [...new Set((properties || []).map((p) => p.locality).filter(Boolean))];
    return {
      text: `I searched our current listings${desc ? ` (${desc})` : ''} but couldn't find a match. Try a nearby locality (${availableLocs.slice(0, 4).join(', ')}…) or a higher budget — or ask me about deposits, food and booking safety.`,
      results: [],
      followups: ['Show all PGs under 15000', 'What is the security deposit?', 'How do I book safely?'],
    };
  }

  if (THANKS.test(lower)) {
    return {
      text: "You're welcome! Anything else — more PG searches, comparisons, or rental questions — just ask.",
      results: [],
      followups: getSuggestedQuestions(properties).slice(0, 3),
    };
  }

  // Generic fallback
  return {
    text: "I didn't quite catch that. I can search PGs (try \"PG in Indiranagar under 15000 for girls with food and Wi-Fi\"), compare listings, or answer questions about deposits, meals, safety and booking. What would you like to do?",
    results: [],
    followups: getSuggestedQuestions(properties).slice(0, 4),
  };
}

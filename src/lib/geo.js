// Approximate locality-hub coordinates for Bengaluru PG listings.
// Fallback pins are ONLY used for user-submitted listings that carry no
// coordinates. Public-directory listings (realListings.js) must have their
// own verified coordinates or they get no map pin at all.
export const LOCALITY_CENTERS = {
  Koramangala: { lat: 12.9352, lng: 77.6245 },
  Indiranagar: { lat: 12.978, lng: 77.6408 },
  'HSR Layout': { lat: 12.9116, lng: 77.6474 },
  Whitefield: { lat: 12.9698, lng: 77.75 },
  'BTM Layout': { lat: 12.9166, lng: 77.6101 },
  'Electronic City': { lat: 12.8452, lng: 77.6602 },
  Bellandur: { lat: 12.9263, lng: 77.6767 },
  Jayanagar: { lat: 12.9298, lng: 77.5833 },
  'JP Nagar': { lat: 12.9077, lng: 77.5854 },
  Marathahalli: { lat: 12.9591, lng: 77.6974 },
  Hebbal: { lat: 13.0358, lng: 77.597 },
  Malleswaram: { lat: 12.9986, lng: 77.5699 },
  Yelahanka: { lat: 13.1007, lng: 77.5963 },
  Mahadevapura: { lat: 12.9916, lng: 77.6938 },
  'RR Nagar': { lat: 12.9076, lng: 77.5239 },
  Kundalahalli: { lat: 12.9606, lng: 77.7136 },
  'Shivaji Nagar': { lat: 12.986, lng: 77.6095 },
  'CV Raman Nagar': { lat: 12.9166, lng: 77.6101 },
  Kodathi: { lat: 12.8949, lng: 77.7159 },
};

export function getPropertyCoordinates(property) {
  if (property?.coordinates?.lat && property?.coordinates?.lng) {
    return { lat: Number(property.coordinates.lat), lng: Number(property.coordinates.lng) };
  }
  // Public-directory listings must never fall back to a locality-centre pin —
  // an approximate marker would misrepresent the real PG location.
  if (property?.listingSource === 'public-directory') return null;
  return LOCALITY_CENTERS[property?.locality] || null;
}

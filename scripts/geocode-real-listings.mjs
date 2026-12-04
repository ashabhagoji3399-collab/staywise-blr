// One-off helper: geocode street-level published addresses in realListings.js
// via OpenStreetMap Photon (Nominatim-compatible, free, no key).
// Writes geocode-results.json: { id: { lat, lng } }
import { REAL_LISTINGS } from '../src/data/realListings.js';
import { writeFileSync } from 'node:fs';

const BBOX = '77.40,12.80,77.95,13.25'; // Bengaluru metro bbox (lon,lat)
const results = {};
const skipped = [];

function looksStreetLevel(address) {
  if (!address) return false;
  // Needs at least one number (door no / plot / cross) to be street-level.
  return /\d/.test(address) && address.length > 25;
}

for (const p of REAL_LISTINGS) {
  if (p.coordinates || !looksStreetLevel(p.address)) {
    skipped.push(p.id);
    continue;
  }
  const q = `${p.address}, Bengaluru, Karnataka, India`;
  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=3&bbox=${BBOX}`;
    let data = null;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const res = await fetch(url, { headers: { 'User-Agent': 'staywise-blr-directory/1.0' }, signal: AbortSignal.timeout(15000) });
        if (res.status === 503 || res.status === 429 || res.status === 502) {
          await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)));
          continue;
        }
        if (!res.ok) { data = null; break; }
        data = await res.json();
        break;
      } catch {
        await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)));
      }
    }
    if (!data) { skipped.push(`${p.id} (fetch failed)`); continue; }
    const feat = (data.features || [])[0];
    if (!feat) { skipped.push(`${p.id} (no result)`); continue; }
    const [lng, lat] = feat.geometry.coordinates;
    const props = feat.properties || {};
    // Sanity: must be inside Bengaluru bbox-ish and have some street context.
    if (lat < 12.8 || lat > 13.25 || lng < 77.4 || lng > 77.95) {
      skipped.push(`${p.id} (out of bbox)`);
      continue;
    }
    results[p.id] = { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)), name: props.name || '', street: props.street || '', city: props.city || '' };
    writeFileSync(new URL('./geocode-results.json', import.meta.url), JSON.stringify(results, null, 2));
    console.log(`OK  ${p.id} -> ${lat.toFixed(5)},${lng.toFixed(5)} (${props.name || props.street || '?'})`);
    await new Promise((r) => setTimeout(r, 1200));
  } catch (e) {
    skipped.push(`${p.id} (${e.message})`);
  }
}

writeFileSync(new URL('./geocode-results.json', import.meta.url), JSON.stringify(results, null, 2));
console.log(`\nGeocoded: ${Object.keys(results).length}, skipped: ${skipped.length}`);
console.log('Skipped:', skipped.join(', '));

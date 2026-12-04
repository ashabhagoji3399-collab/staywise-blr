// One-off codemod: inject `images` (from photo-results.json) and
// `coordinates`/`coordinatesNote` (from geocode-results.json) into
// src/data/realListings.js entries, inserting before each entry's
// `createdAt:` line.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const dir = fileURLToPath(new URL('.', import.meta.url));
const FILE = new URL('../src/data/realListings.js', import.meta.url);
const photos = existsSync(new URL('./photo-results.json', import.meta.url))
  ? JSON.parse(readFileSync(new URL('./photo-results.json', import.meta.url), 'utf8'))
  : {};
const geo = existsSync(new URL('./geocode-results.json', import.meta.url))
  ? JSON.parse(readFileSync(new URL('./geocode-results.json', import.meta.url), 'utf8'))
  : {};

let src = readFileSync(FILE, 'utf8');
let injectedImages = 0;
let injectedCoords = 0;

function injectForId(id, lines) {
  // Find the entry block: from `id: '<id>'` to the next `createdAt:` line.
  const idMarker = `id: '${id}'`;
  const idIdx = src.indexOf(idMarker);
  if (idIdx === -1) { console.log(`MISS ${id}`); return; }
  const createdIdx = src.indexOf('createdAt:', idIdx);
  if (createdIdx === -1) { console.log(`NO createdAt ${id}`); return; }
  // Ensure we don't cross into the next entry (createdAt belongs to this entry
  // since it appears once per entry and id is unique).
  src = src.slice(0, createdIdx) + lines.join('\n') + '    ' + src.slice(createdIdx);
}

for (const [id, data] of Object.entries(photos)) {
  if (!data.images?.length) continue;
  const arr = data.images.map((u) => `'${u}'`).join(', ');
  injectForId(id, [`    images: [${arr}],`]);
  injectedImages++;
}

for (const [id, g] of Object.entries(geo)) {
  injectForId(id, [
    `    coordinates: { lat: ${g.lat}, lng: ${g.lng} },`,
    `    coordinatesNote: 'Geocoded from the published street address via OpenStreetMap — verify the exact pin before visiting.',`,
  ]);
  injectedCoords++;
}

writeFileSync(FILE, src);
console.log(`Injected images into ${injectedImages} entries, coordinates into ${injectedCoords} entries.`);

// One-off helper: collect genuine photos from each listing's sourceUrl.
// Extracts og:image / JSON-LD image / content <img> URLs, downloads up to 4
// per property into public/pg-photos/, writes photo-results.json.
import { REAL_LISTINGS } from '../src/data/realListings.js';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = fileURLToPath(new URL('.', import.meta.url));
const OUT_DIR = join(__dirname, '..', 'public', 'pg-photos');
mkdirSync(OUT_DIR, { recursive: true });

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function decodeEntities(s) {
  return String(s || '')
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n));
}

function extractImageUrls(html, pageUrl) {
  const urls = [];
  const push = (u) => {
    if (!u) return;
    u = decodeEntities(u).trim();
    if (u.startsWith('//')) u = 'https:' + u;
    if (u.startsWith('/')) {
      try { u = new URL(u, pageUrl).href; } catch { return; }
    }
    if (!/^https?:\/\//i.test(u)) return;
    if (!/\.(jpe?g|png|webp|avif)(\?|#|$)/i.test(u) && !/\/(image|photo|img|uploads?|media|cdn|property|pg)\//i.test(u)) return;
    if (/\b(logo|icon|sprite|avatar|banner-ad|pixel|tracking|spinner|loading|placeholder|default[-_]?user)/i.test(u)) return;
    if (!urls.includes(u)) urls.push(u);
  };

  // og:image / twitter:image
  for (const m of html.matchAll(/<meta[^>]+(?:property|name)=["'](?:og:image(?::secure_url|:url)?|twitter:image(?::src)?)['"][^>]+content=["']([^"']+)["']/gi)) push(m[1]);
  for (const m of html.matchAll(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image(?::secure_url|:url)?|twitter:image(?::src)?)['"]/gi)) push(m[1]);

  // JSON-LD image fields
  for (const m of html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const walk = (node) => {
        if (!node || typeof node !== 'object') return;
        if (Array.isArray(node)) return node.forEach(walk);
        for (const [k, v] of Object.entries(node)) {
          if ((k === 'image' || k === 'photo' || k === 'thumbnailUrl') && typeof v === 'string') push(v);
          else if ((k === 'image' || k === 'photo') && Array.isArray(v)) v.forEach((x) => typeof x === 'string' ? push(x) : walk(x));
          else if (typeof v === 'object') walk(v);
        }
      };
      walk(JSON.parse(m[1]));
    } catch { /* ignore */ }
  }

  // <img src> / srcset candidates — prefer ones that look like property photos
  const imgRe = /<img[^>]+(?:src|data-src|data-lazy-src)=["']([^"']+)["']/gi;
  const candidates = [];
  for (const m of html.matchAll(imgRe)) {
    const tag = m[0];
    const alt = (tag.match(/alt=["']([^"']*)["']/i) || [])[1] || '';
    candidates.push({ url: m[1], alt });
  }
  // Score: photo-ish keywords in url or alt win
  const score = (u, alt) => {
    let s = 0;
    if (/\b(pg|property|room|bed|hostel|stay|flat|apartment|gallery|photo)\b/i.test(u + ' ' + alt)) s += 2;
    if (/uploads|media|cdn|images|photos|property/i.test(u)) s += 1;
    if (/logo|icon|avatar|banner|ad[-_]|sprite|loading|placeholder/i.test(u)) s -= 5;
    return s;
  };
  candidates
    .map((c) => ({ u: c.url, s: score(c.url, c.alt) }))
    .filter((c) => c.s > 0)
    .sort((a, b) => b.s - a.s)
    .forEach((c) => push(c.u));

  return urls.slice(0, 8);
}

async function downloadImage(url, destNoExt) {
  try {
    const res = await fetch(url, { headers: { 'User-Agent': UA, Referer: new URL(url).origin + '/' }, redirect: 'follow' });
    if (!res.ok) return null;
    const ct = res.headers.get('content-type') || '';
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 3000 || buf.length > 8 * 1024 * 1024) return null;
    let ext = '.jpg';
    if (/png/i.test(ct)) ext = '.png';
    else if (/webp/i.test(ct)) ext = '.webp';
    else if (/avif/i.test(ct)) ext = '.avif';
    else {
      const e = extname(new URL(url).pathname).toLowerCase();
      if (['.png', '.webp', '.avif', '.jpg', '.jpeg'].includes(e)) ext = e === '.jpeg' ? '.jpg' : e;
      else if (!/jpe?g|png|webp|avif/i.test(ct)) return null;
    }
    const file = `${destNoExt}${ext}`;
    writeFileSync(join(OUT_DIR, file), buf);
    return `/pg-photos/${file}`;
  } catch { return null; }
}

const results = {};
const failures = [];

const resultsPath = new URL('./photo-results.json', import.meta.url);
const prev = existsSync(new URL('./photo-results.json', import.meta.url))
  ? JSON.parse((await import('node:fs')).readFileSync(resultsPath, 'utf8'))
  : {};
Object.assign(results, prev);

const targets = REAL_LISTINGS.filter(
  (p) => p.sourceUrl && /^https?:\/\//.test(p.sourceUrl) && !results[p.id]
);
console.log(`Fetching photos for ${targets.length} listings...`);

for (const p of targets) {
  try {
    let res = await fetch(p.sourceUrl, { headers: { 'User-Agent': UA }, redirect: 'follow' });
    if (res.status === 429) {
      await sleep(8000);
      res = await fetch(p.sourceUrl, { headers: { 'User-Agent': UA }, redirect: 'follow' });
    }
    if (!res.ok) { failures.push(`${p.id} (http ${res.status})`); await sleep(1500); continue; }
    const html = await res.text();
    const candidates = extractImageUrls(html, p.sourceUrl);
    const saved = [];
    for (let i = 0; i < Math.min(candidates.length, 4); i++) {
      const local = await downloadImage(candidates[i], `${p.id}-${i + 1}`);
      if (local) saved.push(local);
      await sleep(200);
      if (saved.length >= 3) break;
    }
    if (saved.length) {
      results[p.id] = { images: saved, source: candidates.slice(0, saved.length) };
      console.log(`OK  ${p.id}: ${saved.length} photo(s)`);
    } else {
      failures.push(`${p.id} (no usable images)`);
    }
  } catch (e) {
    failures.push(`${p.id} (${e.message})`);
  }
  await sleep(500);
}

writeFileSync(new URL('./photo-results.json', import.meta.url), JSON.stringify(results, null, 2));
console.log(`\nListings with photos: ${Object.keys(results).length}`);
console.log(`No photos: ${failures.length}`);
console.log(failures.slice(0, 60).join('\n'));

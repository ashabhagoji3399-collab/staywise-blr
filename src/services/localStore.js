import { DEMO_ACCOUNTS } from '../data/demoData';

const KEYS = {
  properties: 'staywise_demo_properties_v1',
  enquiries: 'staywise_demo_enquiries_v1',
  users: 'staywise_demo_users_v1',
  session: 'staywise_demo_session_v1',
  favorites: 'staywise_favorites_v1',
};

// Legacy sample listings shipped before the real-listings migration.
// They are purged from storage on read; user-submitted listings (long
// timestamp ids / non-demo owners) are always preserved.
const LEGACY_DEMO_ID = /^demo-pg-\d{1,2}$/;
const LEGACY_DEMO_ENQ = /^demo-enq-\d{1,2}$/;

function isLegacyDemoProperty(p) {
  return Boolean(p?.isDemo) && (LEGACY_DEMO_ID.test(String(p?.id || '')) || String(p?.ownerId || '').startsWith('demo-owner'));
}

function isLegacyDemoEnquiry(e) {
  return Boolean(e?.isDemo) && LEGACY_DEMO_ENQ.test(String(e?.id || ''));
}

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

function purgeLegacyDemoData() {
  const props = readJson(KEYS.properties, []);
  if (Array.isArray(props)) {
    const cleaned = props.filter((p) => !isLegacyDemoProperty(p));
    if (cleaned.length !== props.length) writeJson(KEYS.properties, cleaned);
  }
  const enqs = readJson(KEYS.enquiries, []);
  if (Array.isArray(enqs)) {
    const cleaned = enqs.filter((e) => !isLegacyDemoEnquiry(e) && !isLegacyDemoProperty({ id: e?.propertyId, isDemo: true }));
    if (cleaned.length !== enqs.length) writeJson(KEYS.enquiries, cleaned);
  }
}

export function ensureDemoSeeded() {
  purgeLegacyDemoData();
  if (!localStorage.getItem(KEYS.properties)) {
    writeJson(KEYS.properties, []);
  }
  if (!localStorage.getItem(KEYS.enquiries)) {
    writeJson(KEYS.enquiries, []);
  }
  if (!localStorage.getItem(KEYS.users)) {
    writeJson(KEYS.users, [
      { ...DEMO_ACCOUNTS.tenant, password: 'demo-password' },
      { ...DEMO_ACCOUNTS.owner, password: 'demo-password' },
    ]);
  }
}

export function resetAllDemoData() {
  purgeLegacyDemoData();
  writeJson(KEYS.properties, []);
  writeJson(KEYS.enquiries, []);
  writeJson(KEYS.users, [
    { ...DEMO_ACCOUNTS.tenant, password: 'demo-password' },
    { ...DEMO_ACCOUNTS.owner, password: 'demo-password' },
  ]);
}

export function getLocalProperties() {
  ensureDemoSeeded();
  const list = readJson(KEYS.properties, []);
  return Array.isArray(list) ? list.filter((p) => !isLegacyDemoProperty(p)) : [];
}

export function saveLocalProperties(list) {
  writeJson(KEYS.properties, list);
}

export function getLocalEnquiries() {
  ensureDemoSeeded();
  const list = readJson(KEYS.enquiries, []);
  return Array.isArray(list) ? list.filter((e) => !isLegacyDemoEnquiry(e)) : [];
}

export function saveLocalEnquiries(list) {
  writeJson(KEYS.enquiries, list);
}

export function getLocalUsers() {
  ensureDemoSeeded();
  return readJson(KEYS.users, []);
}

export function saveLocalUsers(users) {
  writeJson(KEYS.users, users);
}

export function getLocalSession() {
  return readJson(KEYS.session, null);
}

export function setLocalSession(user) {
  if (!user) {
    localStorage.removeItem(KEYS.session);
  } else {
    writeJson(KEYS.session, user);
  }
}

export function getGuestFavorites(scopeKey = 'guest') {
  const all = readJson(KEYS.favorites, {});
  return Array.isArray(all[scopeKey]) ? all[scopeKey] : [];
}

export function setGuestFavorites(scopeKey = 'guest', ids = []) {
  const all = readJson(KEYS.favorites, {});
  all[scopeKey] = ids;
  writeJson(KEYS.favorites, all);
}

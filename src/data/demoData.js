// Demo auth accounts for Local Demo Mode (no Firebase configured).
// NOTE: StayWise BLR no longer ships sample PG listings. Real directory
// listings live in src/data/realListings.js and user submissions are stored
// per-browser. These accounts only exist so auth flows can be tested offline.

export const DEMO_ACCOUNTS = {
  tenant: {
    uid: 'demo-tenant-01',
    name: 'Aarav Demo Tenant',
    email: 'tenant.demo@staywiseblr.example',
    phone: '+91 98000 11111',
    role: 'tenant',
    isDemo: true,
  },
  owner: {
    uid: 'demo-owner-01',
    name: 'Bengaluru Demo Host',
    email: 'owner.demo@staywiseblr.example',
    phone: '+91 98000 22222',
    role: 'owner',
    isDemo: true,
  },
};

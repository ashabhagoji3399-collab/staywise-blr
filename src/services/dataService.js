import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  addDoc,
  arrayRemove,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, db, isFirebaseConfigured, storage } from '../lib/firebase';
import { compressImageToDataUrl } from '../lib/formatters';
import { DEMO_ACCOUNTS } from '../data/demoData';
import { REAL_LISTINGS } from '../data/realListings';
import {
  getGuestFavorites,
  getLocalEnquiries,
  getLocalProperties,
  getLocalSession,
  getLocalUsers,
  resetAllDemoData,
  saveLocalEnquiries,
  saveLocalProperties,
  saveLocalUsers,
  setGuestFavorites,
  setLocalSession,
} from './localStore';

const authListeners = new Set();

function notifyLocalAuth(user) {
  authListeners.forEach((cb) => cb(user));
}

function mapFirebaseAuthError(err) {
  const code = err?.code || '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please sign in instead.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment before trying again.';
    default:
      return err?.message || 'Authentication failed. Please try again.';
  }
}

function normalizeTimestamp(val) {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (typeof val?.toDate === 'function') return val.toDate().toISOString();
  return new Date().toISOString();
}

// ==========================================
// AUTHENTICATION
// ==========================================

export function subscribeToAuth(callback) {
  if (!isFirebaseConfigured) {
    authListeners.add(callback);
    callback(getLocalSession());
    return () => authListeners.delete(callback);
  }

  return onAuthStateChanged(auth, async (fbUser) => {
    if (!fbUser) {
      callback(null);
      return;
    }
    try {
      const userSnap = await getDoc(doc(db, 'users', fbUser.uid));
      const profile = userSnap.exists() ? userSnap.data() : {};
      callback({
        uid: fbUser.uid,
        email: fbUser.email || '',
        name: profile.name || fbUser.displayName || fbUser.email?.split('@')[0] || 'User',
        phone: profile.phone || '',
        role: profile.role || 'tenant',
        isDemo: false,
      });
    } catch {
      callback({
        uid: fbUser.uid,
        email: fbUser.email || '',
        name: fbUser.displayName || 'User',
        phone: '',
        role: 'tenant',
        isDemo: false,
      });
    }
  });
}

export async function registerUser({ name, email, password, phone, role }) {
  const cleanEmail = email.trim().toLowerCase();
  if (!name.trim()) throw new Error('Full name is required.');
  if (!cleanEmail) throw new Error('Email address is required.');
  if (!password || password.length < 6) {
    throw new Error('Password must be at least 6 characters.');
  }

  if (!isFirebaseConfigured) {
    const users = getLocalUsers();
    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      throw new Error('An account with this email already exists in Demo Mode.');
    }
    const newUser = {
      uid: `demo-user-${Date.now()}`,
      name: name.trim(),
      email: cleanEmail,
      phone: phone?.trim() || '',
      role: role === 'owner' ? 'owner' : 'tenant',
      isDemo: true,
    };
    saveLocalUsers([...users, { ...newUser, password }]);
    setLocalSession(newUser);
    notifyLocalAuth(newUser);
    return newUser;
  }

  try {
    const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    await updateProfile(cred.user, { displayName: name.trim() });
    const profile = {
      uid: cred.user.uid,
      name: name.trim(),
      email: cleanEmail,
      phone: phone?.trim() || '',
      role: role === 'owner' ? 'owner' : 'tenant',
      createdAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'users', cred.user.uid), profile);
    return { ...profile, isDemo: false };
  } catch (err) {
    throw new Error(mapFirebaseAuthError(err));
  }
}

export async function loginUser({ email, password }) {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    throw new Error('Please enter both email and password.');
  }

  if (!isFirebaseConfigured) {
    const users = getLocalUsers();
    const match = users.find(
      (u) => u.email.toLowerCase() === cleanEmail && u.password === password
    );
    if (!match) {
      throw new Error('Invalid email or password in Local Demo Mode.');
    }
    const { password: _ignored, ...safeUser } = match;
    setLocalSession(safeUser);
    notifyLocalAuth(safeUser);
    return safeUser;
  }

  try {
    const cred = await signInWithEmailAndPassword(auth, cleanEmail, password);
    const snap = await getDoc(doc(db, 'users', cred.user.uid));
    const data = snap.exists() ? snap.data() : {};
    return {
      uid: cred.user.uid,
      email: cred.user.email || cleanEmail,
      name: data.name || cred.user.displayName || 'User',
      phone: data.phone || '',
      role: data.role || 'tenant',
      isDemo: false,
    };
  } catch (err) {
    throw new Error(mapFirebaseAuthError(err));
  }
}

export async function loginWithDemoAccount(role = 'tenant') {
  if (isFirebaseConfigured) {
    throw new Error('Demo quick login is only available in Local Demo Mode.');
  }
  const account = role === 'owner' ? DEMO_ACCOUNTS.owner : DEMO_ACCOUNTS.tenant;
  setLocalSession(account);
  notifyLocalAuth(account);
  return account;
}

export async function logoutUser() {
  if (!isFirebaseConfigured) {
    setLocalSession(null);
    notifyLocalAuth(null);
    return;
  }
  await signOut(auth);
}

// ==========================================
// IMAGE UPLOAD (FIREBASE STORAGE / LOCAL)
// ==========================================

export async function uploadPropertyImages(files, ownerId) {
  if (!files || files.length === 0) return [];

  if (!isFirebaseConfigured) {
    const uploads = [];
    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) {
        throw new Error(`"${file.name}" exceeds the 5 MB limit.`);
      }
      const dataUrl = await compressImageToDataUrl(file);
      uploads.push(dataUrl);
    }
    return uploads;
  }

  const urls = [];
  for (const file of files) {
    if (file.size > 5 * 1024 * 1024) {
      throw new Error(`"${file.name}" exceeds the 5 MB limit.`);
    }
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storageRef = ref(storage, `properties/${ownerId}/${Date.now()}_${safeName}`);
    await uploadBytes(storageRef, file);
    const url = await getDownloadURL(storageRef);
    urls.push(url);
  }
  return urls;
}

// ==========================================
// PROPERTIES (FIRESTORE / LOCAL DEMO)
// ==========================================

export async function fetchAllProperties() {
  // Partner/real-operator listings are merged on top of user/demo listings so
  // they appear consistently in both Local Demo Mode and Firebase mode.
  if (!isFirebaseConfigured) {
    const list = getLocalProperties();
    return [...REAL_LISTINGS, ...list].sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
  }

  const q = query(collection(db, 'properties'), orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);
  const remote = snapshot.docs.map((d) => ({
    id: d.id,
    ...d.data(),
    createdAt: normalizeTimestamp(d.data().createdAt),
  }));
  return [...REAL_LISTINGS, ...remote];
}

export async function fetchPropertyById(id) {
  const partner = REAL_LISTINGS.find((p) => p.id === id);
  if (partner) return partner;

  if (!isFirebaseConfigured) {
    const list = getLocalProperties();
    return list.find((p) => p.id === id) || null;
  }

  const snap = await getDoc(doc(db, 'properties', id));
  if (!snap.exists()) return null;
  const data = snap.data();
  return {
    id: snap.id,
    ...data,
    createdAt: normalizeTimestamp(data.createdAt),
  };
}

export async function fetchOwnerProperties(ownerId) {
  if (!ownerId) return [];
  if (!isFirebaseConfigured) {
    const list = getLocalProperties();
    return list
      .filter((p) => p.ownerId === ownerId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  const q = query(collection(db, 'properties'), where('ownerId', '==', ownerId));
  const snapshot = await getDocs(q);
  return snapshot.docs
    .map((d) => ({
      id: d.id,
      ...d.data(),
      createdAt: normalizeTimestamp(d.data().createdAt),
    }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function createProperty(payload, owner) {
  if (!owner?.uid) throw new Error('You must be signed in as an owner to create a listing.');

  const docData = {
    title: payload.title.trim(),
    locality: payload.locality,
    address: payload.address.trim(),
    landmark: payload.landmark?.trim() || '',
    description: payload.description.trim(),
    monthlyRent: Number(payload.monthlyRent),
    securityDeposit: Number(payload.securityDeposit || 0),
    noticePeriodDays: Number(payload.noticePeriodDays || 30),
    genderPreference: payload.genderPreference,
    occupancies: payload.occupancies,
    facilities: payload.facilities,
    mealDetails: payload.mealDetails?.trim() || '',
    images: payload.images,
    ownerId: owner.uid,
    ownerName: payload.ownerName?.trim() || owner.name,
    ownerPhone: payload.ownerPhone?.trim() || owner.phone || '',
    ownerEmail: owner.email,
    featured: Boolean(payload.featured),
    available: payload.available !== false,
    isDemo: !isFirebaseConfigured,
    createdAt: isFirebaseConfigured ? serverTimestamp() : new Date().toISOString(),
  };

  if (!isFirebaseConfigured) {
    const newProp = {
      ...docData,
      id: `demo-pg-${Date.now()}`,
    };
    const list = getLocalProperties();
    saveLocalProperties([newProp, ...list]);
    return newProp;
  }

  const refDoc = await addDoc(collection(db, 'properties'), docData);
  return {
    ...docData,
    id: refDoc.id,
    createdAt: new Date().toISOString(),
  };
}

export async function updateProperty(propertyId, updates, ownerId) {
  if (!isFirebaseConfigured) {
    const list = getLocalProperties();
    const index = list.findIndex((p) => p.id === propertyId);
    if (index === -1) throw new Error('Listing not found.');
    if (list[index].ownerId !== ownerId) throw new Error('Unauthorized to edit this listing.');
    const updated = {
      ...list[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    list[index] = updated;
    saveLocalProperties(list);
    return updated;
  }

  const docRef = doc(db, 'properties', propertyId);
  await updateDoc(docRef, {
    ...updates,
    updatedAt: serverTimestamp(),
  });
  return fetchPropertyById(propertyId);
}

export async function deleteProperty(propertyId, ownerId) {
  if (!isFirebaseConfigured) {
    const list = getLocalProperties();
    const target = list.find((p) => p.id === propertyId);
    if (!target) throw new Error('Listing not found.');
    if (target.ownerId !== ownerId) throw new Error('Unauthorized to delete this listing.');
    saveLocalProperties(list.filter((p) => p.id !== propertyId));
    // Also remove related enquiries in demo store
    const enquiries = getLocalEnquiries();
    saveLocalEnquiries(enquiries.filter((e) => e.propertyId !== propertyId));
    return;
  }

  await deleteDoc(doc(db, 'properties', propertyId));
}

// ==========================================
// ENQUIRIES
// ==========================================

export async function submitEnquiry(payload) {
  const enquiryData = {
    propertyId: payload.propertyId,
    propertyTitle: payload.propertyTitle,
    propertyLocality: payload.propertyLocality,
    ownerId: payload.ownerId,
    tenantId: payload.tenantId || null,
    tenantName: payload.tenantName.trim(),
    tenantEmail: payload.tenantEmail.trim(),
    tenantPhone: payload.tenantPhone.trim(),
    preferredOccupancy: payload.preferredOccupancy || 'Double',
    moveInDate: payload.moveInDate || '',
    message: payload.message.trim(),
    status: 'New',
    ownerNote: '',
    isDemo: !isFirebaseConfigured,
    createdAt: isFirebaseConfigured ? serverTimestamp() : new Date().toISOString(),
  };

  if (!isFirebaseConfigured) {
    const created = {
      ...enquiryData,
      id: `demo-enq-${Date.now()}`,
    };
    const existing = getLocalEnquiries();
    saveLocalEnquiries([created, ...existing]);
    return created;
  }

  const docRef = await addDoc(collection(db, 'enquiries'), enquiryData);
  return {
    ...enquiryData,
    id: docRef.id,
    createdAt: new Date().toISOString(),
  };
}

export async function fetchOwnerEnquiries(ownerId) {
  if (!ownerId) return [];
  if (!isFirebaseConfigured) {
    return getLocalEnquiries()
      .filter((e) => e.ownerId === ownerId)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  }

  const q = query(collection(db, 'enquiries'), where('ownerId', '==', ownerId));
  const snapshot = await getDocs(q);
  return snapshot.docs
    .map((d) => ({
      id: d.id,
      ...d.data(),
      createdAt: normalizeTimestamp(d.data().createdAt),
    }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function updateEnquiry(enquiryId, { status, ownerNote }) {
  if (!isFirebaseConfigured) {
    const list = getLocalEnquiries();
    const index = list.findIndex((e) => e.id === enquiryId);
    if (index === -1) throw new Error('Enquiry not found.');
    list[index] = {
      ...list[index],
      ...(status !== undefined ? { status } : {}),
      ...(ownerNote !== undefined ? { ownerNote } : {}),
    };
    saveLocalEnquiries(list);
    return list[index];
  }

  const docRef = doc(db, 'enquiries', enquiryId);
  await updateDoc(docRef, {
    ...(status !== undefined ? { status } : {}),
    ...(ownerNote !== undefined ? { ownerNote } : {}),
  });
}

// ==========================================
// FAVOURITES
// ==========================================

export async function fetchFavorites(user) {
  if (!isFirebaseConfigured || !user?.uid) {
    return getGuestFavorites(user?.uid || 'guest');
  }

  const snap = await getDoc(doc(db, 'users', user.uid));
  if (!snap.exists()) return getGuestFavorites('guest');
  const data = snap.data();
  return Array.isArray(data.favorites) ? data.favorites : [];
}

export async function toggleFavoriteProperty(user, propertyId, currentlySaved) {
  if (!isFirebaseConfigured || !user?.uid) {
    const scope = user?.uid || 'guest';
    const current = getGuestFavorites(scope);
    const next = currentlySaved
      ? current.filter((id) => id !== propertyId)
      : Array.from(new Set([...current, propertyId]));
    setGuestFavorites(scope, next);
    return next;
  }

  const userRef = doc(db, 'users', user.uid);
  await setDoc(
    userRef,
    {
      favorites: currentlySaved ? arrayRemove(propertyId) : arrayUnion(propertyId),
    },
    { merge: true }
  );
  return fetchFavorites(user);
}

export function resetDemoWorkspace() {
  if (!isFirebaseConfigured) {
    resetAllDemoData();
  }
}

// ==========================================
// LISTING REPORTS
// ==========================================

const LOCAL_REPORTS_KEY = 'staywise_pg_reports';

export function getLocalReports() {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_REPORTS_KEY) || '[]');
  } catch {
    return [];
  }
}

export async function submitReport({ propertyId, propertyTitle, reason, details, reporterEmail }) {
  const report = {
    propertyId,
    propertyTitle: propertyTitle || '',
    reason: reason || 'other',
    details: (details || '').trim(),
    reporterEmail: (reporterEmail || '').trim(),
    status: 'New',
    createdAt: new Date().toISOString(),
  };

  if (!isFirebaseConfigured) {
    const list = getLocalReports();
    list.unshift(report);
    localStorage.setItem(LOCAL_REPORTS_KEY, JSON.stringify(list));
    return { ...report, id: `local-report-${Date.now()}` };
  }

  const docRef = await addDoc(collection(db, 'reports'), report);
  return { ...report, id: docRef.id };
}

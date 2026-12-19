import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { FactorId, RelationStatus, SocialSite } from '../types';
import { db, handleFirestoreError, OperationType } from './firebase';

const FACTOR_KEYS: FactorId[] = [
  'integrity',
  'empathy',
  'resilience',
  'humility',
  'curiosity',
  'discipline',
  'community',
  'balance',
];

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned.length > 0 ? cleaned : `id-${Date.now()}`;
}

function sanitizePhotoUrl(url: string | null | undefined): string {
  if (!url) return '';
  const trimmed = url.trim().slice(0, 500);
  return trimmed.startsWith('https://') ? trimmed : '';
}

function clampInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, Math.round(value)));
}

function sanitizeFactors(input: Record<FactorId, number>): Record<FactorId, number> {
  const out = {} as Record<FactorId, number>;
  for (const key of FACTOR_KEYS) {
    out[key] = clampInt(input[key], 1, 100, 75);
  }
  return out;
}

export interface LoadedUserData {
  profile: {
    displayName: string;
    city: string;
    state: string;
    age: number;
    bio: string;
    photoURL: string;
    socialAccessAllowed: boolean;
    factors: Record<FactorId, number>;
  };
  privateInfo: {
    email: string;
    phone: string;
  };
  sites: SocialSite[];
  relations: Record<string, RelationStatus>;
}

export async function ensureAndLoadUserProfile(
  user: User,
  defaultFactors: Record<FactorId, number>,
  defaultSites: SocialSite[]
): Promise<LoadedUserData> {
  const uid = user.uid;
  const profilePath = `users/${uid}`;
  const privatePath = `users/${uid}/private/account`;

  const profileRef = doc(db, 'users', uid);
  const privateRef = doc(db, 'users', uid, 'private', 'account');

  let profileSnap;
  try {
    profileSnap = await getDoc(profileRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  let profileData: LoadedUserData['profile'];
  let privateData: LoadedUserData['privateInfo'] = {
    email: (user.email ?? '').slice(0, 160),
    phone: '',
  };

  if (!profileSnap.exists()) {
    const cleanFactors = sanitizeFactors(defaultFactors);
    const displayName = (user.displayName?.trim() || user.email?.split('@')[0] || 'Member').slice(
      0,
      80
    );
    const photoURL = sanitizePhotoUrl(user.photoURL);

    profileData = {
      displayName,
      city: 'Bengaluru',
      state: 'Karnataka',
      age: 26,
      bio: 'Personal Circle Persona profile.',
      photoURL,
      socialAccessAllowed: true,
      factors: cleanFactors,
    };

    try {
      const batch = writeBatch(db);
      batch.set(profileRef, {
        ownerId: uid,
        ...profileData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(privateRef, {
        ownerId: uid,
        email: privateData.email,
        phone: privateData.phone,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, profilePath);
    }

    return {
      profile: profileData,
      privateInfo: privateData,
      sites: defaultSites,
      relations: {},
    };
  }

  const raw = profileSnap.data();
  profileData = {
    displayName: typeof raw.displayName === 'string' ? raw.displayName : 'Member',
    city: typeof raw.city === 'string' ? raw.city : '',
    state: typeof raw.state === 'string' ? raw.state : '',
    age: clampInt(Number(raw.age), 1, 100, 26),
    bio: typeof raw.bio === 'string' ? raw.bio : '',
    photoURL: sanitizePhotoUrl(typeof raw.photoURL === 'string' ? raw.photoURL : ''),
    socialAccessAllowed: Boolean(raw.socialAccessAllowed),
    factors: sanitizeFactors((raw.factors as Record<FactorId, number>) ?? defaultFactors),
  };

  try {
    const privSnap = await getDoc(privateRef);
    if (privSnap.exists()) {
      const p = privSnap.data();
      privateData = {
        email: typeof p.email === 'string' ? p.email : privateData.email,
        phone: typeof p.phone === 'string' ? p.phone : '',
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, privatePath);
  }

  // Load saved social sites (bounded query)
  const sitesPath = `users/${uid}/sites`;
  let savedSites: SocialSite[] = [];
  try {
    const q = query(collection(db, 'users', uid, 'sites'), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    savedSites = snap.docs.map((d) => {
      const s = d.data();
      const grade = s.grade === 'A' || s.grade === 'B' || s.grade === 'C' ? s.grade : 'C';
      return {
        id: d.id,
        name: String(s.name ?? '').slice(0, 60),
        domain: String(s.domain ?? '').slice(0, 120),
        categoryLabel: String(s.categoryLabel ?? '').slice(0, 60),
        grade,
        connected: Boolean(s.connected),
        handle: String(s.handle ?? '').slice(0, 80),
        rating: grade === 'C' ? null : typeof s.rating === 'number' ? clampInt(s.rating, 1, 100, 75) : null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, sitesPath);
  }

  // Merge saved site overrides over defaults so all A/B/C categories remain populated
  const savedById = new Map(savedSites.map((s) => [s.id, s]));
  const mergedSites: SocialSite[] = defaultSites.map((d) => savedById.get(d.id) ?? d);
  for (const s of savedSites) {
    if (!defaultSites.some((d) => d.id === s.id)) {
      mergedSites.unshift(s);
    }
  }

  // Load saved block/ban relations (bounded query)
  const relPath = `users/${uid}/relations`;
  const relations: Record<string, RelationStatus> = {};
  try {
    const q = query(
      collection(db, 'users', uid, 'relations'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      const r = d.data();
      if (r.status === 'connected' || r.status === 'blocked' || r.status === 'banned') {
        relations[d.id] = r.status;
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, relPath);
  }

  return {
    profile: profileData,
    privateInfo: privateData,
    sites: mergedSites,
    relations,
  };
}

export async function savePersonalProfile(
  uid: string,
  input: {
    displayName: string;
    city: string;
    state: string;
    age: number;
    bio: string;
    photoURL: string;
    email: string;
    phone: string;
  }
): Promise<void> {
  const profileRef = doc(db, 'users', uid);
  const privateRef = doc(db, 'users', uid, 'private', 'account');

  const safeProfile = {
    displayName: (input.displayName.trim() || 'Member').slice(0, 80),
    city: input.city.trim().slice(0, 60),
    state: input.state.trim().slice(0, 60),
    age: clampInt(input.age, 1, 100, 26),
    bio: input.bio.trim().slice(0, 240),
    photoURL: sanitizePhotoUrl(input.photoURL),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(profileRef, safeProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }

  try {
    await updateDoc(privateRef, {
      email: input.email.trim().slice(0, 160),
      phone: input.phone.trim().slice(0, 24),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/private/account`);
  }
}

export async function saveUserFactors(uid: string, factors: Record<FactorId, number>): Promise<void> {
  const profileRef = doc(db, 'users', uid);
  try {
    await updateDoc(profileRef, {
      factors: sanitizeFactors(factors),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function saveSocialAccess(uid: string, allowed: boolean): Promise<void> {
  const profileRef = doc(db, 'users', uid);
  try {
    await updateDoc(profileRef, {
      socialAccessAllowed: Boolean(allowed),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function upsertUserSite(uid: string, site: SocialSite): Promise<void> {
  const safeId = sanitizeId(site.id);
  const siteRef = doc(db, 'users', uid, 'sites', safeId);
  const safeRating =
    site.grade === 'C'
      ? null
      : site.rating === null
        ? null
        : clampInt(site.rating, 1, 100, 75);

  try {
    const existingSnap = await getDoc(siteRef);
    if (existingSnap.exists()) {
      await updateDoc(siteRef, {
        connected: Boolean(site.connected),
        handle: site.handle.trim().slice(0, 80),
        rating: safeRating,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(siteRef, {
        ownerId: uid,
        name: site.name.trim().slice(0, 60),
        domain: site.domain.trim().slice(0, 120),
        categoryLabel: site.categoryLabel.trim().slice(0, 60),
        grade: site.grade,
        connected: Boolean(site.connected),
        handle: site.handle.trim().slice(0, 80),
        rating: safeRating,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/sites/${safeId}`);
  }
}

export async function saveUserRelation(
  uid: string,
  targetId: string,
  status: RelationStatus
): Promise<void> {
  const safeTargetId = sanitizeId(targetId);
  const relRef = doc(db, 'users', uid, 'relations', safeTargetId);
  try {
    const existingSnap = await getDoc(relRef);
    if (existingSnap.exists()) {
      await updateDoc(relRef, {
        status,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(relRef, {
        ownerId: uid,
        targetId: safeTargetId,
        status,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}/relations/${safeTargetId}`);
  }
}

import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { OperationType, auth, db, googleProvider, handleFirestoreError } from '../firebase';
import {
  ADMIN_EMAIL,
  AdCampaign,
  AdCampaignInput,
  AdMediaType,
  AdPlacement,
  createAdDocId,
  validateAdCampaignInput,
} from './adValidation';

export * from './adValidation';

function toMillis(ts: unknown): number {
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof ts === 'number') return ts;
  return 0;
}

function mapDocToAdCampaign(id: string, raw: Record<string, unknown>): AdCampaign {
  const mediaType: AdMediaType =
    raw.mediaType === 'video' || raw.mediaType === 'adsense'
      ? raw.mediaType
      : 'image';
  const placement: AdPlacement =
    raw.placement === 'both' ? 'both' : 'vote_store';

  return {
    id,
    title: typeof raw.title === 'string' ? raw.title : '',
    sponsorName: typeof raw.sponsorName === 'string' ? raw.sponsorName : '',
    description: typeof raw.description === 'string' ? raw.description : '',
    mediaType,
    mediaUrl: typeof raw.mediaUrl === 'string' ? raw.mediaUrl : '',
    targetUrl: typeof raw.targetUrl === 'string' ? raw.targetUrl : '',
    ctaText: typeof raw.ctaText === 'string' ? raw.ctaText : 'Visit Sponsor',
    adClient: typeof raw.adClient === 'string' ? raw.adClient : '',
    adSlot: typeof raw.adSlot === 'string' ? raw.adSlot : '',
    rewardVotes: typeof raw.rewardVotes === 'number' ? raw.rewardVotes : 250,
    durationSec: typeof raw.durationSec === 'number' ? raw.durationSec : 5,
    placement,
    active: Boolean(raw.active),
    impressions: typeof raw.impressions === 'number' ? raw.impressions : 0,
    clicks: typeof raw.clicks === 'number' ? raw.clicks : 0,
    createdBy: typeof raw.createdBy === 'string' ? raw.createdBy : '',
    createdAtMs: toMillis(raw.createdAt),
    updatedAtMs: toMillis(raw.updatedAt),
  };
}

export function isPrimaryAdminUser(user: User | null): boolean {
  return Boolean(
    user &&
      user.emailVerified &&
      user.email &&
      user.email.toLowerCase() === ADMIN_EMAIL
  );
}

export async function checkIsAdminUser(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (isPrimaryAdminUser(user)) return true;
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists() && snap.data()?.role === 'admin';
  } catch {
    return false;
  }
}

export function subscribeAuthUser(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, cb);
}

export async function signInAdminWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

export function subscribeActiveAds(
  onAds: (ads: AdCampaign[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = 'ads';
  const q = query(collection(db, path), where('active', '==', true), limit(20));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapDocToAdCampaign(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onAds(list);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }
  );
}

export function subscribeAllAdsForAdmin(
  onAds: (ads: AdCampaign[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const path = 'ads';
  const q = query(collection(db, path), limit(30));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapDocToAdCampaign(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onAds(list);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    }
  );
}

export async function saveAdminAdCampaign(
  rawInput: AdCampaignInput,
  editingAdId?: string
): Promise<string> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Verified Google admin sign-in is required.');
  }
  const validated = validateAdCampaignInput(rawInput);
  if (validated.ok === false) {
    throw new Error(validated.error);
  }
  const clean = validated.data;

  if (editingAdId) {
    const path = `ads/${editingAdId}`;
    try {
      await updateDoc(doc(db, 'ads', editingAdId), {
        title: clean.title,
        sponsorName: clean.sponsorName,
        description: clean.description,
        mediaType: clean.mediaType,
        mediaUrl: clean.mediaUrl,
        targetUrl: clean.targetUrl,
        ctaText: clean.ctaText,
        adClient: clean.adClient,
        adSlot: clean.adSlot,
        rewardVotes: clean.rewardVotes,
        durationSec: clean.durationSec,
        placement: clean.placement,
        active: clean.active,
        updatedAt: serverTimestamp(),
      });
      return editingAdId;
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const newId = createAdDocId();
  const path = `ads/${newId}`;
  try {
    await setDoc(doc(db, 'ads', newId), {
      title: clean.title,
      sponsorName: clean.sponsorName,
      description: clean.description,
      mediaType: clean.mediaType,
      mediaUrl: clean.mediaUrl,
      targetUrl: clean.targetUrl,
      ctaText: clean.ctaText,
      adClient: clean.adClient,
      adSlot: clean.adSlot,
      rewardVotes: clean.rewardVotes,
      durationSec: clean.durationSec,
      placement: clean.placement,
      active: clean.active,
      impressions: 0,
      clicks: 0,
      createdBy: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return newId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleAdminAdActive(ad: AdCampaign): Promise<void> {
  const path = `ads/${ad.id}`;
  try {
    await updateDoc(doc(db, 'ads', ad.id), {
      active: !ad.active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAdminAdCampaign(adId: string): Promise<void> {
  const path = `ads/${adId}`;
  try {
    await deleteDoc(doc(db, 'ads', adId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function recordAdImpression(adId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const path = `ads/${adId}`;
  try {
    await updateDoc(doc(db, 'ads', adId), {
      impressions: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking metrics update
  }
}

export async function recordAdClick(adId: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const path = `ads/${adId}`;
  try {
    await updateDoc(doc(db, 'ads', adId), {
      clicks: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking metrics update
  }
}

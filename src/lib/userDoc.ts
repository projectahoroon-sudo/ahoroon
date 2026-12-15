import { doc, getDoc, type DocumentData } from 'firebase/firestore';
import { db } from './firebase';

// One read of users/{uid} per page session, shared by the loyalty context, checkout and profile.
const cache = new Map<string, Promise<DocumentData | null>>();

export function getUserDoc(uid: string): Promise<DocumentData | null> {
  let p = cache.get(uid);
  if (!p) {
    p = getDoc(doc(db, 'users', uid))
      .then(s => (s.exists() ? s.data() : null))
      .catch(err => { cache.delete(uid); throw err; });
    cache.set(uid, p);
  }
  return p;
}

/** Call after writing to users/{uid} so the next read sees the change. */
export function forgetUserDoc(uid?: string) {
  if (uid) cache.delete(uid); else cache.clear();
}

import { onAuthStateChanged, type User } from 'firebase/auth';
import { useEffect, useState } from 'react';
import type { FirebaseServices } from './firebase.ts';
import { ensureUserDoc, isAdmin, isInvited, watchProfile } from './users.ts';

/**
 * What the page shows. This decides only which screen to draw: the content itself is released by Firestore, whose
 * rules check the same conditions on the server for every read (firestore.rules).
 */
export type Access =
  | { readonly kind: 'loading' }
  | { readonly kind: 'signedOut' }
  | { readonly kind: 'pending'; readonly user: User }
  | { readonly kind: 'approved'; readonly user: User; readonly isAdmin: boolean }
  | { readonly kind: 'error'; readonly message: string };

interface UserAccess {
  readonly uid: string;
  readonly access: Access;
}

/** Tracks the signed-in user and whether they have access (admin, approved or invited), live. */
export function useAccess(fb: FirebaseServices): Access {
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [userAccess, setUserAccess] = useState<UserAccess | null>(null);

  useEffect(() => onAuthStateChanged(fb.auth, setUser), [fb]);

  useEffect(() => {
    if (!user) return undefined;
    const effect = { cancelled: false };
    let unsubscribe: (() => void) | undefined;
    const set = (access: Access) => {
      if (!effect.cancelled) setUserAccess({ uid: user.uid, access });
    };
    const fail = (e: unknown) => {
      set({ kind: 'error', message: e instanceof Error ? e.message : String(e) });
    };
    void (async () => {
      try {
        const [admin, invited] = await Promise.all([isAdmin(fb), isInvited(fb, user.email)]);
        await ensureUserDoc(fb, user);
        if (effect.cancelled) return;
        unsubscribe = watchProfile(
          fb,
          user.uid,
          (p) => {
            set(
              admin || invited || p?.approved === true
                ? { kind: 'approved', user, isAdmin: admin }
                : { kind: 'pending', user },
            );
          },
          fail,
        );
      } catch (e) {
        fail(e);
      }
    })();
    return () => {
      effect.cancelled = true;
      unsubscribe?.();
    };
  }, [fb, user]);

  if (user === undefined) return { kind: 'loading' };
  if (user === null) return { kind: 'signedOut' };
  if (userAccess?.uid !== user.uid) return { kind: 'loading' };
  return userAccess.access;
}

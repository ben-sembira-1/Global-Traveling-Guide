import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import type { FirebaseServices } from './firebase.ts';

/**
 * Firestore layout of access (enforced by firestore.rules):
 *   users/{uid}       – { email, displayName, approved, requestedAt }   a sign-in's access request
 *   invites/{email}   – { invitedBy, invitedAt }                         an email pre-approved by an admin
 *   config/access     – { adminEmails: string[] }   readable by admins only; edited in the Firebase console
 * A person has access if they are an admin, their users doc is approved, or their (verified) email is invited.
 */

export interface UserProfile {
  readonly uid: string;
  readonly email: string;
  readonly displayName: string;
  readonly approved: boolean;
  readonly requestedAt: Date | null;
}

export interface Invite {
  readonly email: string;
  readonly invitedBy: string;
  readonly invitedAt: Date | null;
}

/** Invites are keyed by the lower-cased email, as the rules look them up. */
export const inviteId = (email: string): string => email.trim().toLowerCase();

export const isEmail = (s: string): boolean => /^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(s.trim());

export function parseProfile(uid: string, data: Record<string, unknown> | undefined): UserProfile | null {
  if (data === undefined) return null;
  const requestedAt = data['requestedAt'] as Timestamp | null | undefined;
  return {
    uid,
    email: typeof data['email'] === 'string' ? data['email'] : '',
    displayName: typeof data['displayName'] === 'string' ? data['displayName'] : '',
    approved: data['approved'] === true,
    requestedAt: requestedAt?.toDate() ?? null,
  };
}

/** Files an access request for a user signing in for the first time. */
export async function ensureUserDoc({ db }: FirebaseServices, user: User): Promise<void> {
  const ref = doc(db, 'users', user.uid);
  const snap = await getDoc(ref);
  if (snap.exists()) return;
  await setDoc(ref, {
    email: user.email ?? '',
    displayName: user.displayName ?? '',
    approved: false,
    requestedAt: serverTimestamp(),
  });
}

/** Only admins can read config/access, so a successful read means the user is an admin. */
export async function isAdmin({ db }: FirebaseServices): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'config', 'access'));
    return snap.exists();
  } catch {
    return false;
  }
}

/** Whether an admin invited this email (each person can read only their own invite). */
export async function isInvited({ db }: FirebaseServices, email: string | null): Promise<boolean> {
  if (email === null || email === '') return false;
  try {
    return (await getDoc(doc(db, 'invites', inviteId(email)))).exists();
  } catch {
    return false;
  }
}

export function watchProfile(
  { db }: FirebaseServices,
  uid: string,
  onProfile: (p: UserProfile | null) => void,
  onError: (e: Error) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, 'users', uid),
    (snap) => {
      onProfile(parseProfile(uid, snap.data()));
    },
    onError,
  );
}

export function watchAllUsers(
  { db }: FirebaseServices,
  onUsers: (users: readonly UserProfile[]) => void,
  onError: (e: Error) => void,
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'users'), orderBy('requestedAt', 'desc')),
    (snap) => {
      onUsers(snap.docs.flatMap((d) => parseProfile(d.id, d.data()) ?? []));
    },
    onError,
  );
}

export function watchInvites(
  { db }: FirebaseServices,
  onInvites: (invites: readonly Invite[]) => void,
  onError: (e: Error) => void,
): Unsubscribe {
  return onSnapshot(
    collection(db, 'invites'),
    (snap) => {
      onInvites(
        snap.docs.map((d) => {
          const data = d.data();
          return {
            email: d.id,
            invitedBy: typeof data['invitedBy'] === 'string' ? data['invitedBy'] : '',
            invitedAt: (data['invitedAt'] as Timestamp | null | undefined)?.toDate() ?? null,
          };
        }),
      );
    },
    onError,
  );
}

export async function setApproved({ db }: FirebaseServices, uid: string, approved: boolean): Promise<void> {
  await updateDoc(doc(db, 'users', uid), { approved });
}

/** Revokes everything that grants a person access: their approval and any invite of their email. */
export async function revoke({ db }: FirebaseServices, user: UserProfile): Promise<void> {
  const batch = writeBatch(db);
  batch.update(doc(db, 'users', user.uid), { approved: false });
  if (user.email !== '') batch.delete(doc(db, 'invites', inviteId(user.email)));
  await batch.commit();
}

export async function deleteUser({ db }: FirebaseServices, uid: string): Promise<void> {
  await deleteDoc(doc(db, 'users', uid));
}

export async function invite({ db }: FirebaseServices, email: string, by: string): Promise<void> {
  await setDoc(doc(db, 'invites', inviteId(email)), { invitedBy: by, invitedAt: serverTimestamp() });
}

export async function uninvite({ db }: FirebaseServices, email: string): Promise<void> {
  await deleteDoc(doc(db, 'invites', inviteId(email)));
}

/**
 * Tests for firestore.rules, run in the Firestore emulator (`npm run test:rules`). They prove the access control
 * holds on the server, whatever the page's JavaScript does: every case below talks to Firestore directly, the way
 * someone who edited the page (or wrote their own client) would.
 */
import { readFileSync } from 'node:fs';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestContext,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import {
  Bytes,
  deleteDoc,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  type Firestore,
} from 'firebase/firestore';

let env: RulesTestEnvironment;

const ADMIN = { uid: 'admin', email: 'boss@example.com' };
const APPROVED = { uid: 'ann', email: 'ann@example.com' };
const PENDING = { uid: 'pat', email: 'pat@example.com' };
const INVITED = { uid: 'ivy', email: 'Ivy@Example.com' };
const STRANGER = { uid: 'sam', email: 'sam@example.com' };

function as(user: { uid: string; email: string }, verified = true): Firestore {
  const ctx: RulesTestContext = env.authenticatedContext(user.uid, {
    email: user.email,
    email_verified: verified,
  });
  return ctx.firestore() as unknown as Firestore;
}
const anonymous = (): Firestore => env.unauthenticatedContext().firestore() as unknown as Firestore;

beforeAll(async () => {
  env = await initializeTestEnvironment({
    projectId: 'demo-global-traveling-guide',
    firestore: { rules: readFileSync('firestore.rules', 'utf8') },
  });
});

afterAll(async () => {
  await env.cleanup();
});

beforeEach(async () => {
  await env.clearFirestore();
  // Seed with the rules switched off (as the Firebase console would).
  await env.withSecurityRulesDisabled(async (ctx) => {
    const db = ctx.firestore() as unknown as Firestore;
    const at = Timestamp.fromDate(new Date('2026-12-01'));
    await setDoc(doc(db, 'config', 'access'), { adminEmails: [ADMIN.email] });
    await setDoc(doc(db, 'users', APPROVED.uid), {
      email: APPROVED.email,
      displayName: 'Ann',
      approved: true,
      requestedAt: at,
    });
    await setDoc(doc(db, 'users', PENDING.uid), {
      email: PENDING.email,
      displayName: 'Pat',
      approved: false,
      requestedAt: at,
    });
    await setDoc(doc(db, 'invites', 'ivy@example.com'), { invitedBy: ADMIN.email, invitedAt: at });
    await setDoc(doc(db, 'content', 'meta'), { version: 'v1', sheets: 1, places: 1 });
    await setDoc(doc(db, 'content', 'data'), { json: '[]' });
    await setDoc(doc(db, 'content', 'photos'), { json: '{}' });
    await setDoc(doc(db, 'sheets', '00'), { webp: Bytes.fromUint8Array(new Uint8Array([1, 2, 3])) });
  });
});

describe('the content is readable only with access', () => {
  const reads = ['content/meta', 'content/data', 'content/photos', 'sheets/00'];

  test.each(reads)('%s: signed-out visitors are refused', async (path) => {
    await assertFails(getDoc(doc(anonymous(), path)));
  });

  test.each(reads)('%s: a signed-in stranger is refused', async (path) => {
    await assertFails(getDoc(doc(as(STRANGER), path)));
  });

  test.each(reads)('%s: a pending request is refused', async (path) => {
    await assertFails(getDoc(doc(as(PENDING), path)));
  });

  test.each(reads)('%s: an unverified email is refused, even an invited one', async (path) => {
    await assertFails(getDoc(doc(as(INVITED, false), path)));
  });

  test.each(reads)('%s: approved, invited and admin users can read', async (path) => {
    await assertSucceeds(getDoc(doc(as(APPROVED), path)));
    await assertSucceeds(getDoc(doc(as(INVITED), path)));
    await assertSucceeds(getDoc(doc(as(ADMIN), path)));
  });

  test('nobody but admins can change the content', async () => {
    await assertFails(setDoc(doc(as(APPROVED), 'content', 'data'), { json: '[1]' }));
    await assertFails(
      setDoc(doc(as(APPROVED), 'sheets', '01'), { webp: Bytes.fromUint8Array(new Uint8Array(1)) }),
    );
    await assertSucceeds(setDoc(doc(as(ADMIN), 'content', 'data'), { json: '[1]' }));
    await assertSucceeds(
      setDoc(doc(as(ADMIN), 'sheets', '01'), { webp: Bytes.fromUint8Array(new Uint8Array(1)) }),
    );
    await assertFails(setDoc(doc(as(ADMIN), 'content', 'other'), { json: '' }));
  });
});

describe('nobody can grant themselves access', () => {
  test('a first sign-in files a pending request for its own email only', async () => {
    const db = as(STRANGER);
    await assertFails(
      setDoc(doc(db, 'users', STRANGER.uid), {
        email: STRANGER.email,
        displayName: 'Sam',
        approved: true,
        requestedAt: serverTimestamp(),
      }),
    );
    await assertFails(
      setDoc(doc(db, 'users', STRANGER.uid), {
        email: APPROVED.email,
        displayName: 'Sam',
        approved: false,
        requestedAt: serverTimestamp(),
      }),
    );
    await assertFails(
      setDoc(doc(db, 'users', 'someone-else'), {
        email: STRANGER.email,
        displayName: 'Sam',
        approved: false,
        requestedAt: serverTimestamp(),
      }),
    );
    await assertSucceeds(
      setDoc(doc(db, 'users', STRANGER.uid), {
        email: STRANGER.email,
        displayName: 'Sam',
        approved: false,
        requestedAt: serverTimestamp(),
      }),
    );
  });

  test('a pending user cannot approve themselves', async () => {
    await assertFails(updateDoc(doc(as(PENDING), 'users', PENDING.uid), { approved: true }));
  });

  test('a user cannot invite themselves', async () => {
    await assertFails(
      setDoc(doc(as(PENDING), 'invites', PENDING.email), {
        invitedBy: PENDING.email,
        invitedAt: serverTimestamp(),
      }),
    );
  });

  test('nobody can edit the admin list from a client, not even an admin', async () => {
    await assertFails(setDoc(doc(as(PENDING), 'config', 'access'), { adminEmails: [PENDING.email] }));
    await assertFails(
      setDoc(doc(as(ADMIN), 'config', 'access'), { adminEmails: [ADMIN.email, PENDING.email] }),
    );
    await assertFails(getDoc(doc(as(APPROVED), 'config', 'access')));
  });

  test('approved users cannot see other people or approve them', async () => {
    await assertFails(getDoc(doc(as(APPROVED), 'users', PENDING.uid)));
    await assertFails(updateDoc(doc(as(APPROVED), 'users', PENDING.uid), { approved: true }));
    await assertFails(getDoc(doc(as(APPROVED), 'invites', 'ivy@example.com')));
  });
});

describe('admins manage access', () => {
  test('approve, revoke and reject', async () => {
    const db = as(ADMIN);
    await assertSucceeds(updateDoc(doc(db, 'users', PENDING.uid), { approved: true }));
    await assertSucceeds(getDoc(doc(as(PENDING), 'content', 'data')));
    await assertSucceeds(updateDoc(doc(db, 'users', PENDING.uid), { approved: false }));
    await assertFails(getDoc(doc(as(PENDING), 'content', 'data')));
    await assertFails(updateDoc(doc(db, 'users', PENDING.uid), { email: 'other@example.com' }));
    await assertSucceeds(deleteDoc(doc(db, 'users', PENDING.uid)));
  });

  test('invite and uninvite by email', async () => {
    const db = as(ADMIN);
    await assertSucceeds(
      setDoc(doc(db, 'invites', STRANGER.email), { invitedBy: ADMIN.email, invitedAt: serverTimestamp() }),
    );
    await assertSucceeds(getDoc(doc(as(STRANGER), 'content', 'meta')));
    await assertSucceeds(getDoc(doc(as(STRANGER), 'invites', STRANGER.email)));
    await assertSucceeds(deleteDoc(doc(db, 'invites', STRANGER.email)));
    await assertFails(getDoc(doc(as(STRANGER), 'content', 'meta')));
    await assertFails(
      setDoc(doc(db, 'invites', 'Upper@Example.com'), {
        invitedBy: ADMIN.email,
        invitedAt: serverTimestamp(),
      }),
    );
  });

  test('admins can list everyone', async () => {
    await assertSucceeds(getDoc(doc(as(ADMIN), 'users', PENDING.uid)));
    await assertSucceeds(getDoc(doc(as(ADMIN), 'config', 'access')));
  });
});

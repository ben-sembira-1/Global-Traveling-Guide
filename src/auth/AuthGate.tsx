import { GoogleAuthProvider, signInWithCredential, signInWithPopup, signOut } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Atlas } from '../atlas/Atlas.tsx';
import { firestoreSheets, loadContent, type ContentMeta } from '../content/firestoreContent.ts';
import type { Content } from '../content/types.ts';
import { AdminCenter } from './AdminPanel.tsx';
import { people } from './people.ts';
import type { FirebaseServices } from './firebase.ts';
import { GoogleSignInButton } from './GoogleSignInButton.tsx';
import { HeaderActions } from './HeaderActions.tsx';
import { useAccess, type Access } from './useAccess.ts';
import { useAdminData } from './useAdminData.ts';
import { useHashRoute } from './useHashRoute.ts';

export function Screen({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <main className="screen">
      <div className="card">
        <div className="card-brand">Global Traveling Guide</div>
        <h1>{title}</h1>
        {children}
      </div>
    </main>
  );
}

export interface AccessScreenProps {
  readonly access: Exclude<Access, { kind: 'approved' }>;
  /** The sign-in control shown to signed-out visitors. */
  readonly signIn: React.ReactNode;
  readonly onSignOut: () => void;
  readonly signInError: string | null;
}

/** Everything a visitor sees before they have access. */
export function AccessScreen({ access, signIn, onSignOut, signInError }: AccessScreenProps) {
  switch (access.kind) {
    case 'loading':
      return <Screen title="Loading…" />;
    case 'signedOut':
      return (
        <Screen title="Sign in to continue">
          <p>This site is private. Sign in with Google to ask for access.</p>
          {signIn}
          {signInError !== null && <p role="alert">{signInError}</p>}
        </Screen>
      );
    case 'pending':
      return (
        <Screen title="Request sent">
          <p>
            Your request for access ({access.user.email}) is waiting for the site&apos;s admin. Once it is
            approved, this page opens by itself.
          </p>
          <button type="button" className="btn" onClick={onSignOut}>
            Sign out
          </button>
        </Screen>
      );
    case 'error':
      return (
        <Screen title="Something went wrong">
          <p>{access.message}</p>
          <button type="button" className="btn" onClick={onSignOut}>
            Sign out
          </button>
        </Screen>
      );
  }
}

type ContentState =
  | { readonly kind: 'loading' }
  | { readonly kind: 'empty' }
  | { readonly kind: 'ready'; readonly meta: ContentMeta; readonly content: Content }
  | { readonly kind: 'error'; readonly message: string };

/** The content, read from Firestore: the rules release it only to approved users and admins. */
function useContent(fb: FirebaseServices): [ContentState, () => void] {
  const [state, setState] = useState<ContentState>({ kind: 'loading' });
  const [generation, setGeneration] = useState(0);
  useEffect(() => {
    let active = true;
    loadContent(fb.db)
      .then((r) => {
        if (active) setState(r === null ? { kind: 'empty' } : { kind: 'ready', ...r });
      })
      .catch((e: unknown) => {
        if (active) setState({ kind: 'error', message: e instanceof Error ? e.message : String(e) });
      });
    return () => {
      active = false;
    };
  }, [fb, generation]);
  const reload = useCallback(() => {
    setGeneration((g) => g + 1);
  }, []);
  return [state, reload];
}

function SignedInSite({
  fb,
  access,
  onSignOut,
}: {
  fb: FirebaseServices;
  access: Extract<Access, { kind: 'approved' }>;
  onSignOut: () => void;
}) {
  const [route, navigate] = useHashRoute();
  const [content, reloadContent] = useContent(fb);
  const admin = useAdminData(fb, access.isAdmin);
  const sheets = useMemo(() => firestoreSheets(fb.db), [fb]);
  const adminOpen = access.isAdmin && route === 'admin';
  const pendingCount = people(admin.users, admin.invites, []).pending.filter(
    (p) => p.user?.uid !== access.user.uid,
  ).length;
  const email = access.user.email ?? '';
  const actions = (
    <HeaderActions
      email={email}
      isAdmin={access.isAdmin}
      adminOpen={adminOpen}
      pendingCount={pendingCount}
      onAdmin={() => {
        navigate(adminOpen ? 'year' : 'admin');
      }}
      onSignOut={onSignOut}
    />
  );

  if (adminOpen) {
    return (
      <>
        <div className="admin-bar">{actions}</div>
        <AdminCenter
          fb={fb}
          selfUid={access.user.uid}
          selfEmail={email}
          data={admin}
          meta={content.kind === 'ready' ? content.meta : null}
          onContentChanged={reloadContent}
          onBack={() => {
            navigate('year');
          }}
        />
      </>
    );
  }
  switch (content.kind) {
    case 'loading':
      return <Screen title="Loading the adventures…" />;
    case 'error':
      return (
        <Screen title="Couldn't load the content">
          <p>{content.message}</p>
          <button type="button" className="btn" onClick={reloadContent}>
            Try again
          </button>
        </Screen>
      );
    case 'empty':
      return (
        <Screen title="Nothing here yet">
          <p>The content hasn&apos;t been uploaded yet.</p>
          {access.isAdmin && (
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                navigate('admin');
              }}
            >
              Open the admin center to upload it
            </button>
          )}
          <button type="button" className="btn" onClick={onSignOut}>
            Sign out
          </button>
        </Screen>
      );
    case 'ready':
      return (
        <Atlas
          content={content.content}
          sheets={sheets}
          view={route === 'ranked' ? 'ranked' : 'year'}
          onView={navigate}
          actions={actions}
        />
      );
  }
}

function PopupSignInButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" className="btn primary" onClick={onClick}>
      Sign in with Google
    </button>
  );
}

export interface AuthGateProps {
  readonly fb: FirebaseServices;
  /** OAuth web client ID for Google Identity Services; `null` falls back to Firebase's popup. */
  readonly clientId: string | null;
}

export function AuthGate({ fb, clientId }: AuthGateProps) {
  const access = useAccess(fb);
  const [signInError, setSignInError] = useState<string | null>(null);
  const fail = useCallback((e: unknown) => {
    setSignInError(e instanceof Error ? e.message : String(e));
  }, []);
  const onPopup = useCallback(() => {
    setSignInError(null);
    signInWithPopup(fb.auth, fb.provider).catch(fail);
  }, [fb, fail]);
  const onCredential = useCallback(
    (idToken: string) => {
      setSignInError(null);
      signInWithCredential(fb.auth, GoogleAuthProvider.credential(idToken)).catch(fail);
    },
    [fb, fail],
  );
  const onSignOut = useCallback(() => {
    void signOut(fb.auth);
  }, [fb]);

  if (access.kind !== 'approved') {
    const signIn =
      clientId === null ? (
        <PopupSignInButton onClick={onPopup} />
      ) : (
        <GoogleSignInButton clientId={clientId} onCredential={onCredential} onError={fail} />
      );
    return <AccessScreen access={access} signIn={signIn} onSignOut={onSignOut} signInError={signInError} />;
  }
  return <SignedInSite key={access.user.uid} fb={fb} access={access} onSignOut={onSignOut} />;
}

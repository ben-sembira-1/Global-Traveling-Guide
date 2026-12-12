import { useMemo } from 'react';
import { Atlas } from './atlas/Atlas.tsx';
import { AuthGate, Screen } from './auth/AuthGate.tsx';
import { firebaseConfig, googleClientId, initFirebase } from './auth/firebase.ts';
import { useHashRoute } from './auth/useHashRoute.ts';
import { SAMPLE_CONTENT } from './content/sample.ts';

/** Local development without Firebase: the fictional sample content, no sign-in. */
function DevSite() {
  const [route, navigate] = useHashRoute();
  return (
    <Atlas
      content={SAMPLE_CONTENT}
      sheets={null}
      view={route === 'ranked' ? 'ranked' : 'year'}
      onView={navigate}
      notice={
        <p className="notice">
          Development build: fictional sample content. The real content is served from Firestore to approved
          users only.
        </p>
      }
    />
  );
}

export function Root() {
  const fb = useMemo(() => {
    const config = firebaseConfig();
    return config === null ? null : initFirebase(config);
  }, []);

  if (fb !== null) return <AuthGate fb={fb} clientId={googleClientId()} />;
  if (import.meta.env.DEV) return <DevSite />;
  return (
    <Screen title="Not configured yet">
      <p>This build is missing its sign-in settings (Firebase).</p>
    </Screen>
  );
}

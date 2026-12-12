import { doc, getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { parseBundle, type Bundle } from '../content/bundle.ts';
import { uploadBundle, type ContentMeta } from '../content/firestoreContent.ts';
import type { FirebaseServices } from './firebase.ts';
import type { AdminData } from './useAdminData.ts';
import { people, type Person } from './people.ts';
import { deleteUser, invite, isEmail, revoke, setApproved, uninvite } from './users.ts';

const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' });

function PersonLine({ p }: { p: Person }) {
  const name = p.user?.displayName ?? '';
  const initial = (name || p.email).trim().charAt(0).toUpperCase() || '?';
  return (
    <div className="person">
      <span className="avatar" aria-hidden="true">
        {initial}
      </span>
      <div className="person-text">
        <b>{name || p.email}</b>
        <span>{p.email}</span>
        <span className="muted">
          {p.admin
            ? 'Admin (managed in the Firebase console)'
            : p.user === null
              ? `Invited${p.invite?.invitedAt ? ` ${dateFormat.format(p.invite.invitedAt)}` : ''}; hasn't signed in yet`
              : p.invite !== null && !p.user.approved
                ? 'Invited by email'
                : p.user.requestedAt !== null
                  ? `Requested ${dateFormat.format(p.user.requestedAt)}`
                  : ''}
        </span>
      </div>
    </div>
  );
}

export interface AdminViewProps {
  readonly selfUid: string;
  readonly data: AdminData;
  readonly adminEmails: readonly string[];
  readonly error: string | null;
  readonly meta: ContentMeta | null;
  readonly onApprove: (uid: string) => void;
  readonly onReject: (uid: string) => void;
  readonly onRevoke: (p: Person) => void;
  readonly onInvite: (email: string) => void;
  readonly onUpload: (bundle: Bundle) => Promise<void>;
  readonly onBack: () => void;
}

function ContentSection({
  meta,
  onUpload,
}: {
  meta: ContentMeta | null;
  onUpload: AdminViewProps['onUpload'];
}) {
  const [bundle, setBundle] = useState<Bundle | null>(null);
  const [state, setState] = useState<'idle' | 'reading' | 'uploading' | 'done'>('idle');
  const [message, setMessage] = useState<string | null>(null);
  return (
    <section className="admin-card" aria-labelledby="content-title">
      <h2 id="content-title">Content</h2>
      {meta === null ? (
        <p className="muted">
          No content uploaded yet. Approved people see an empty site until you upload it.
        </p>
      ) : (
        <p>
          Version <b>{meta.version}</b>: {meta.places} places, {meta.sheets} photo sheets
          {meta.uploadedAt !== null && `, uploaded ${dateFormat.format(meta.uploadedAt)}`}
          {meta.uploadedBy !== '' && ` by ${meta.uploadedBy}`}.
        </p>
      )}
      <p className="muted">
        Upload a content bundle (<code>*.bundle.json</code>, docs/CONTENT.md) to replace everything the site
        shows. Keep the file private: it is the content itself.
      </p>
      <label className="file">
        <span className="btn">Choose a bundle…</span>
        <input
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file === undefined) return;
            setState('reading');
            setMessage(null);
            file
              .text()
              .then((text) => {
                setBundle(parseBundle(text));
                setState('idle');
              })
              .catch((err: unknown) => {
                setBundle(null);
                setState('idle');
                setMessage(`Not a valid bundle: ${err instanceof Error ? err.message : String(err)}`);
              });
          }}
        />
      </label>
      {state === 'reading' && <p className="muted">Reading the file…</p>}
      {bundle !== null && state !== 'done' && (
        <div className="upload">
          <p>
            Bundle <b>{bundle.version}</b>: {bundle.places.length} places, {Object.keys(bundle.photos).length}{' '}
            photos in {bundle.sheets.length} sheets.
          </p>
          <button
            type="button"
            className="btn primary"
            disabled={state === 'uploading'}
            onClick={() => {
              setState('uploading');
              setMessage(null);
              onUpload(bundle)
                .then(() => {
                  setState('done');
                  setMessage(`Uploaded version ${bundle.version}.`);
                })
                .catch((err: unknown) => {
                  setState('idle');
                  setMessage(`Upload failed: ${err instanceof Error ? err.message : String(err)}`);
                });
            }}
          >
            {state === 'uploading' ? 'Uploading…' : 'Upload and replace the content'}
          </button>
        </div>
      )}
      {message !== null && (
        <p role="status" className="admin-message">
          {message}
        </p>
      )}
    </section>
  );
}

/** The admin center page. */
export function AdminView(props: AdminViewProps) {
  const { selfUid, data, adminEmails, error, meta, onApprove, onReject, onRevoke, onInvite, onBack } = props;
  const [email, setEmail] = useState('');
  const { pending, access } = people(data.users, data.invites, adminEmails);
  const others = access.filter((p) => p.user?.uid !== selfUid);
  return (
    <main className="admin-center">
      <div className="admin-inner">
        <div className="admin-title">
          <h1>Admin center</h1>
          <button type="button" className="btn" onClick={onBack}>
            Back to the site
          </button>
        </div>
        {(error ?? data.error) !== null && (
          <div className="admin-error" role="alert">
            {error ?? data.error}
          </div>
        )}

        <section className="admin-card" aria-labelledby="pending-title">
          <h2 id="pending-title">
            Access requests <span className="count">{pending.length}</span>
          </h2>
          {pending.length === 0 ? (
            <p className="muted">No new requests.</p>
          ) : (
            <ul aria-label="Access requests">
              {pending.map((p) => (
                <li key={p.user?.uid ?? p.email}>
                  <PersonLine p={p} />
                  <span className="actions">
                    <button
                      type="button"
                      className="btn primary"
                      onClick={() => {
                        if (p.user) onApprove(p.user.uid);
                      }}
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        if (p.user) onReject(p.user.uid);
                      }}
                    >
                      Reject
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="admin-card" aria-labelledby="invite-title">
          <h2 id="invite-title">Invite by email</h2>
          <p className="muted">
            Pre-approve a Google account: the person gets in on their first sign-in, with no request to
            approve.
          </p>
          <form
            className="invite"
            onSubmit={(e) => {
              e.preventDefault();
              if (!isEmail(email)) return;
              onInvite(email);
              setEmail('');
            }}
          >
            <input
              type="email"
              placeholder="name@gmail.com"
              aria-label="Email to invite"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
              }}
            />
            <button type="submit" className="btn primary" disabled={!isEmail(email)}>
              Invite
            </button>
          </form>
        </section>

        <section className="admin-card" aria-labelledby="approved-title">
          <h2 id="approved-title">
            People with access <span className="count">{others.length}</span>
          </h2>
          {others.length === 0 ? (
            <p className="muted">Nobody else has access yet.</p>
          ) : (
            <ul aria-label="People with access">
              {others.map((p) => (
                <li key={p.user?.uid ?? p.email}>
                  <PersonLine p={p} />
                  {!p.admin && (
                    <span className="actions">
                      <button
                        type="button"
                        className="btn danger"
                        onClick={() => {
                          onRevoke(p);
                        }}
                      >
                        {p.user === null ? 'Cancel invite' : 'Revoke access'}
                      </button>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
          <p className="muted">
            Admins: {adminEmails.length > 0 ? adminEmails.join(', ') : '—'}. Admins are edited only in the
            Firebase console (<code>config/access</code>), so nobody can make themselves an admin from the
            site.
          </p>
        </section>

        <ContentSection meta={meta} onUpload={props.onUpload} />
      </div>
    </main>
  );
}

export function AdminCenter({
  fb,
  selfUid,
  selfEmail,
  data,
  meta,
  onContentChanged,
  onBack,
}: {
  fb: FirebaseServices;
  selfUid: string;
  selfEmail: string;
  data: AdminData;
  meta: ContentMeta | null;
  onContentChanged: () => void;
  onBack: () => void;
}) {
  const [actionError, setActionError] = useState<string | null>(null);
  const [adminEmails, setAdminEmails] = useState<readonly string[]>([]);
  useEffect(() => {
    getDoc(doc(fb.db, 'config', 'access'))
      .then((snap) => {
        const list: unknown = snap.data()?.['adminEmails'];
        setAdminEmails(Array.isArray(list) ? list.filter((x): x is string => typeof x === 'string') : []);
      })
      .catch(() => undefined);
  }, [fb]);
  const run = (p: Promise<void>) => {
    setActionError(null);
    p.catch((e: unknown) => {
      setActionError(e instanceof Error ? e.message : String(e));
    });
  };
  return (
    <AdminView
      selfUid={selfUid}
      data={data}
      adminEmails={adminEmails}
      error={actionError}
      meta={meta}
      onApprove={(uid) => {
        run(setApproved(fb, uid, true));
      }}
      onReject={(uid) => {
        run(deleteUser(fb, uid));
      }}
      onRevoke={(p) => {
        run(p.user === null ? uninvite(fb, p.email) : revoke(fb, p.user));
      }}
      onInvite={(email) => {
        run(invite(fb, email, selfEmail));
      }}
      onUpload={async (bundle) => {
        await uploadBundle(fb.db, bundle, selfEmail, meta?.sheets ?? 0, () => undefined);
        onContentChanged();
      }}
      onBack={onBack}
    />
  );
}

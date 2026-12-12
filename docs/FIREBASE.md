# Sign-in and access (Firebase)

GitHub Pages only serves static files, so sign-in and the content use Firebase (the free Spark plan is enough):

- **Firebase Authentication**: Google sign-in.
- **Cloud Firestore**: who has access (`users`, `invites`, `config/access`) and the content itself (`content/*`,
  `sheets/*`). [`firestore.rules`](../firestore.rules) decides who may read and write what.

## How access is enforced

The page you download from GitHub Pages contains **no content**: no places, prices, attractions or photos (the
repository holds none either; see [CONTENT.md](CONTENT.md)). The content lives only in
Firestore, and Firestore releases it only to people with access:

1. Signing in with Google gives the browser a Firebase ID token, signed by Google, that names the user's uid and
   verified email. It can't be forged or edited in the page.
2. Every read of `content/*` or `sheets/*` goes to Firestore with that token. Firestore evaluates
   `firestore.rules` **on Google's servers** and returns the document only if the token's user is an admin
   (`config/access.adminEmails`), has an approved `users/{uid}` document, or has a verified email that an admin
   invited (`invites/{email}`). Anything else gets `permission-denied`.
3. Only admins can approve, invite, revoke or upload content, and **nobody** can write `config/access` from a
   client: admins are added only in the Firebase console. A user's own first sign-in can only file a request with
   `approved: false` for their own email.

So editing or replacing the page's JavaScript only changes what that browser draws: it can't read a single
document it isn't entitled to. [`rules/firestore.rules.test.ts`](../rules/firestore.rules.test.ts) proves each case
against the Firestore emulator, the way a hand-written client would try it, and CI runs it on every PR
(`npm run test:rules`).

What this can't stop: someone with access can copy what they see. Revoking them stops further reads.

The Firebase web config in the page (`apiKey`, `projectId`, …) is public by design; it identifies the project
and grants nothing on its own.

## One-time setup

1. Create a project at <https://console.firebase.google.com/> (Analytics not needed).
2. **Authentication → Sign-in method**: enable **Google**.
   **Authentication → Settings → Authorized domains**: add `ben-sembira-1.github.io`.
3. **Firestore Database**: create a database (production mode).
4. **Firestore rules**: paste [`firestore.rules`](../firestore.rules) in **Firestore → Rules** and publish, or run
   `npx firebase-tools deploy --only firestore:rules --project <project-id>`. Do it again whenever a PR changes
   the file.
5. **Admins**: in **Firestore → Data**, create collection `config`, document `access`, with field `adminEmails`
   (array) containing the admin's Google email in lower case. Admins see the **Admin center** and always have
   access.
6. **Web app**: **Project settings → Your apps → Add app (Web)**. Copy `apiKey`, `authDomain`, `projectId` and
   `appId` into GitHub **Settings → Secrets and variables → Actions → Variables** as `VITE_FIREBASE_API_KEY`,
   `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`.
7. **Google sign-in button (needed for phones)**: copy the **Web client ID** from **Authentication → Sign-in method
   → Google → Web SDK configuration** into a repository variable `VITE_GOOGLE_CLIENT_ID`. In
   <https://console.cloud.google.com/apis/credentials> (same project), open that OAuth client ("Web client (auto
   created by Google Service)") and add to **Authorized JavaScript origins**: `https://ben-sembira-1.github.io`
   (and `http://localhost:5173` for local development). Without it, the site falls back to Firebase's popup, which
   fails on many phones.
8. Optional: restrict the Firebase web API key (Google Cloud → **APIs & Services → Credentials → Browser key (auto
   created by Firebase)** → **Websites**) to `https://ben-sembira-1.github.io/*` (by origin, not a path).
9. Re-run **Release and deploy** (or merge any PR), then upload the content ([CONTENT.md](CONTENT.md)).

## Managing access

In the **Admin center** (the button in the header, admins only):

- **Access requests**: people who signed in; approve or reject.
- **Invite by email**: pre-approve a Google account; they get in on their first sign-in.
- **People with access**: revoke anyone (their approval and their invite are both removed).
- **Content**: what's uploaded, and uploading a new bundle.

The page of a person who is approved opens by itself; a revoked person's next read is refused.

## Free-plan limits

Each visit reads ~3 content documents, and the ranked list reads up to 20 photo sheets (~9 MB) as rows come into
view. The Spark plan's free 50,000 reads a day and 10 GiB of monthly egress cover a private group comfortably.

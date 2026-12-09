# CommUnity — Firebase setup and deployment

This version replaces shared LocalStorage persistence with Firebase Authentication and Cloud Firestore. It intentionally does not configure Cloud Storage; newly uploaded photos remain in the submitting browser's local cache, while other devices display the category illustration until image hosting is added.

## 1. Firebase Console checklist

In the Firebase project `community-civic-platform`:

1. **Authentication → Sign-in method:** enable **Email/Password**.
2. **Authentication → Settings → Authorized domains:** add `juggernut317.github.io` if it is not already listed. Keep `localhost` for local testing.
3. **Firestore Database:** create the default database in Production mode. Your existing database is already created.
4. **Firestore Database → Rules:** replace the rules with the contents of `firestore.rules`, then click **Publish**.
5. Do not enable Cloud Storage or upgrade the Firebase plan for this version.

## 2. Firebase web configuration

`firebase-config.js` contains the project's Firebase web configuration. It is designed to be public in a browser app. Never put a Firebase service-account JSON file, private key, or API secret in this repository.

The Firebase SDK is loaded through the official Firebase compat CDN scripts in `index.html`. No npm install or build step is required.

## 3. First run

1. Open the site over HTTPS (GitHub Pages) or through VS Code Live Server / `http://localhost`.
2. Sign in using one of the built-in demo accounts shown on the landing page. On first use, the demo account is created in Firebase Authentication with the shared demo password `demo123`.
3. Alternatively, use **Get Started** to create a real Email/Password account.
4. On the first authenticated session, CommUnity seeds the sample problems, initiatives, petitions, simulated funding campaigns, notifications, moderation words and recovery metadata into Firestore.
5. Open the deployed site on another device and sign in with the same account or another account. Changes to shared records should arrive through Firestore listeners.

### Built-in demo accounts

All one-click demo accounts use `demo123`:

- `ananya.citizen@community.demo`
- `arjun.student@community.demo`
- `civiccell@metrotech.demo`
- `csr@apexinfra.demo`
- `ward151@municipality.demo`
- `admin@community.demo`

The first time each built-in demo account is used, the app creates the corresponding Firebase Authentication account. These are public demonstration credentials, not secure administrator credentials. Do not use them for a real deployment.

## 4. Data model

Firestore collections used by this prototype:

- `profiles/{uid}` — account profile (passwords are never written here).
- `problems/{problemId}` — civic reports, supporters and discussion threads.
- `initiatives/{initiativeId}` — collaboration initiatives.
- `petitions/{petitionId}` — petitions and signatures.
- `fundingCampaigns/{campaignId}` — simulated campaigns and pledges only.
- `notifications/{notificationId}` — activity notifications.
- `eLetters/{letterId}` — letters submitted to authority accounts.
- `appMeta/state` — moderation list and recovery-bin data.
- `appMeta/bootstrap` — one-time sample-data initialization marker.

The application keeps a local cache for resilience and writes changes to Firestore after a short debounce. E-letters are visible within the demonstration platform to signed-in accounts; do not use the prototype for confidential or sensitive correspondence. Firestore snapshots provide updates to other signed-in devices.

## 5. Important prototype limitations

- Firestore rules allow any authenticated user to read and write the shared civic data collections. Role restrictions are primarily enforced by the UI, so this is **not production-grade authorization**. Before a public launch, implement server-enforced role checks (for example, verified custom claims / trusted backend functions), field-level validation, abuse controls and audit logging.
- Users can select a stakeholder role during public registration. Government, university and industry accounts are not institutionally verified.
- The built-in demo administrator is a public demo account. Do not treat it as a secure administrator identity.
- Photo files selected through the form are retained locally in the submitting browser. The Firestore record stores a category illustration instead of a data URL to avoid Firestore's document-size limits. Image hosting is a separate future integration.
- GPS coordinates and user-submitted content are not independently verified by Firebase.
- Funding amounts and pledges remain simulated; no payments are processed.
- The app's document-level synchronization is designed for a small academic demonstration. It is not a substitute for a production collaboration backend with server-side validation and conflict handling.

## 6. Running locally

Use VS Code Live Server or run:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`. The Firebase Authentication authorized domains must include `localhost` (usually pre-authorized).

## 7. GitHub Pages

Commit and push all project files, including:

- `firebase-config.js`
- `firebase-service.js`
- `firestore.rules`
- `FIREBASE_SETUP.md`

Keep the GitHub Pages URL under Firebase Authentication's authorized domains. After deployment, test sign-in and cross-device updates using two different browsers/devices.


## 8. CommUnity feature updates

- GPS capture uses the browser Geolocation API with high-accuracy mode, six-decimal coordinate display, accuracy metadata and a Google Maps link. Device coordinates are not independently verified. Demo coordinates are clearly labelled and are optional.
- If a reporter does not upload a photograph, a locally bundled category stock image is displayed. The supplied images are mapped to roads, sanitation, water, electricity, environment, public safety, transportation and education. "Other" uses an original hand-authored SVG illustration.
- E-letters are stored in the Firestore `eLetters` collection and surfaced to government/admin accounts. They are not delivered to an external government email inbox.
- A user can delete their own comments; admins can moderate any comment.
- Notifications are sorted newest-first. Clearing read notifications hides them only for that account.
- Funding contributions are simulations only. A user's history is calculated from contributions associated with their account. Campaign contribution buttons disappear once the target is reached.


## Cloudinary image uploads (no Firebase changes)

Problem photographs are uploaded directly from the browser to Cloudinary using the unsigned preset configured in `cloudinary-config.js`. Firestore stores only the returned `secure_url` and `public_id`; no Firebase Storage bucket or new Firestore collection is needed.

Current client configuration:
- Cloud name: `zyuowyin`
- Unsigned preset: `community_uploads`
- Accepted browser MIME types: JPEG, PNG and WebP
- Client-side maximum file size: 5 MB

In Cloudinary, confirm that `community_uploads` is set to **Unsigned** and configure `allowed_formats` to `jpg,png,webp` in the preset if the console offers that field. Client-side validation is a convenience, not a security boundary; Cloudinary's preset must enforce formats. Do not expose the Cloudinary API Secret in this repository. Anyone who knows an unsigned preset name can attempt uploads, so this is a demonstration setup rather than a production security design.

# CommUnity — Civic Engagement Platform

A responsive civic engagement demonstration connecting citizens, students, universities, industries and local authorities to report and collaborate on community problems.

## Run locally

Run the folder through VS Code Live Server or a local HTTP server (the Geolocation API requires HTTPS or localhost):

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Firebase setup

Follow [`FIREBASE_SETUP.md`](FIREBASE_SETUP.md). The project uses Firebase Authentication (Email/Password) and Cloud Firestore. Cloudinary handles user-uploaded problem photographs using an unsigned upload preset; Firestore stores the resulting secure image URL. Firebase Storage is not required.

## Implemented demonstration features

- Role-specific dashboards and a responsive navigation system.
- Firebase Authentication and shared Firestore-backed civic data.
- Problem reporting, category filtering, comments, support and status updates.
- High-accuracy browser GPS capture, accuracy metadata and Google Maps links.
- In-platform e-letters addressed to authority accounts (not external email delivery).
- User-owned comment deletion and per-account notification read/clear controls.
- Newest-first notifications.
- Simulated funding, goal caps, goal-reached status and personal contribution history.
- Category-matched stock imagery supplied for the prototype, with Cloudinary-hosted user photographs shared across devices.

## Important limitations

This is an academic prototype, not a production civic reporting system. GPS coordinates are device-reported and not independently verified. E-letters remain inside CommUnity. Funding is simulated and no money is transferred. Firestore rules are permissive for authenticated prototype collaboration and require stronger server-enforced role authorization before public production use. Cloudinary unsigned uploads are suitable for this controlled prototype only. Restrict the preset to JPG/PNG/WebP, keep the 5 MB client-side limit, monitor usage, and move to server-signed uploads with moderation and abuse controls before public production.

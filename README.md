# CommUnity — Civic Engagement Platform

A responsive civic engagement demonstration connecting citizens, students, universities, industries and local authorities to report and collaborate on community problems.

## Run locally

Run the folder through VS Code Live Server or a local HTTP server (the Geolocation API requires HTTPS or localhost):

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`.

## Firebase setup

Follow [`FIREBASE_SETUP.md`](FIREBASE_SETUP.md). The project uses Firebase Authentication (Email/Password) and Cloud Firestore. Cloud Storage is intentionally not enabled; user-uploaded photos are local to the submitting browser and category stock images are used on other devices.

## Implemented demonstration features

- Role-specific dashboards and a responsive navigation system.
- Firebase Authentication and shared Firestore-backed civic data.
- Problem reporting, category filtering, comments, support and status updates.
- High-accuracy browser GPS capture, accuracy metadata and Google Maps links.
- In-platform e-letters addressed to authority accounts (not external email delivery).
- User-owned comment deletion and per-account notification read/clear controls.
- Newest-first notifications.
- Simulated funding, goal caps, goal-reached status and personal contribution history.
- Category-matched stock imagery supplied for the prototype.

## Important limitations

This is an academic prototype, not a production civic reporting system. GPS coordinates are device-reported and not independently verified. E-letters remain inside CommUnity. Funding is simulated and no money is transferred. Firestore rules are permissive for authenticated prototype collaboration and require stronger server-enforced role authorization before public production use. User-uploaded image files are not cloud-hosted in this version.

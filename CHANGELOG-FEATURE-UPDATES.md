# CommUnity feature updates

## Implemented in this build

- Browser GPS capture requests high-accuracy coordinates, stores latitude/longitude, capture time and reported accuracy, and provides an external Google Maps link.
- Added an in-platform e-letter workflow. Members can submit letters linked to civic problems; government and admin demo roles can view the inbox and acknowledge receipt.
- Comment authors can delete their own comments; admins can moderate comments. Deletion requires confirmation.
- Notifications are sorted newest-first. Users can mark notifications read and clear read items from their own account view.
- Clicking the CommUnity brand in the app sidebar returns to the role's dashboard.
- Simulated contributions show a thank-you confirmation with the amount.
- Contributions cannot exceed the remaining campaign target. When the goal is reached, the contribution button is removed and a Goal reached badge is shown.
- Funding view includes a personal contribution total, number of supported campaigns and contribution history.
- Added the eight supplied category stock photographs and a hand-authored generic SVG for Other. Seed data and new reports use the category-matched image by default.

## Prototype limitations

- GPS is device-reported and is not independent proof of physical presence or photo authenticity.
- The Google Maps action opens coordinates in Google Maps; it does not embed a map in CommUnity.
- E-letters are stored inside CommUnity and are not sent to an external government email address.
- Funding is simulated only. No payment gateway or actual transfer is involved.
- Cloud Storage was intentionally skipped. A user-uploaded photo remains local to the submitting browser; the category stock image is used for shared display on other devices.
- Firestore rules permit authenticated prototype users to collaborate on shared collections. This is not production-grade role authorization or confidential correspondence storage.

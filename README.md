# CampusFound — Campus Lost & Found

CampusFound is a responsive campus lost-and-found web application. Students create accounts with email/password, complete a private student profile, publish lost/found reports, browse shared campus listings, send private claim requests and track their own reports. Reports are synchronised in real time through Cloud Firestore after Firebase is configured.

> **Setup required:** this project is wired for Firebase but is not connected to your personal Firebase project until you add your Web app config, enable Email/Password Authentication, create Firestore and publish `firestore.rules`. Follow [`SETUP-FIREBASE.md`](./SETUP-FIREBASE.md) before testing.

## Features

| Feature | Implementation |
|---|---|
| Email/password sign-in | Firebase Authentication |
| Create account and password reset | Firebase Authentication |
| One-time student onboarding | Full name, division, roll number and student ID |
| Private student profile | `/users/{uid}`; user can read and update only their own profile |
| Campus lost/found reports | Cloud Firestore `reports` collection |
| Live updates | Firestore `onSnapshot()` listener |
| Search, category filters and sorting | Browser-side filtering of the live report feed |
| My Reports | Filtered to the signed-in Firebase UID |
| Claim requests | Private nested collection under each report |
| Owner review and return status | Firestore security rules restrict changes to report owners |

## Project files

```text
campusfound-project/
├── index.html
├── css/styles.css
├── js/app.js
├── js/firebase-client.js
├── js/firebase-config.js
├── firestore.rules
├── firebase.json
├── SETUP-FIREBASE.md
├── docs/
└── start-local.bat / start-local.sh
```

## Connect Firebase

1. Create a Firebase project and register a Web app.
2. Paste the Web app values into `js/firebase-config.js`.
3. Enable Email/Password in Firebase Authentication.
4. Create a Cloud Firestore Standard database.
5. Publish the included `firestore.rules`.
6. Add `localhost` and your deployed hostname to Authentication → Settings → Authorized domains.

Detailed screenshots-free steps and troubleshooting are in [`SETUP-FIREBASE.md`](./SETUP-FIREBASE.md).

## Run locally

Extract the whole ZIP first. Do not open the HTML from inside the ZIP, and do not use `file://` for Firebase modules. On Windows, double-click `start-local.bat`, or open a terminal in the project folder and run:

```bash
py -m http.server 5500
```

Then visit `http://localhost:5500`. macOS/Linux can use `python3 -m http.server 5500` or `./start-local.sh`. Firebase requires an internet connection.

## Hosting

This is a static site; no build command is required. Publish the project root (the directory containing `index.html`) using GitHub Pages, Netlify, Vercel or Firebase Hosting. For GitHub Pages, follow [`GITHUB-PAGES-DEPLOYMENT.md`](./GITHUB-PAGES-DEPLOYMENT.md). Keep the challenge's repository requirements in mind: public repository, one branch, and under 10 MB. Add the hosted hostname to Firebase Authentication's Authorized domains.

`firebase.json` is included for optional Firebase Hosting and Firestore rules deployment using the Firebase CLI. The app can still be hosted on GitHub Pages or Netlify; Firestore rules must then be published in the Firebase console or by CLI.

## Data privacy and security

- Full name, division, roll number and student ID are stored in the signed-in user's profile document. Firestore rules permit only that UID to read/write the profile. These fields are not copied into public report documents.
- Email addresses and passwords are managed by Firebase Authentication and are not shown in item cards.
- Public reports are readable only to signed-in users. Only the report owner can mark their report returned or delete it.
- Claim proof is stored separately from the public report and can be read only by the claimant and the report owner.
- Student ID entered by a user is **not independently verified** against college records. For a real campus pilot, obtain approval and define an appropriate verification process.
- Do not put phone numbers, student ID numbers, serial numbers, passwords or unique ownership clues into a public description.

## Current limitations

- **Live photo uploads are not enabled.** The form uses descriptive item details for now. Current Firebase documentation says Cloud Storage for Firebase requires the Blaze pay-as-you-go plan for new projects. Do not enable billing simply to test Authentication and Firestore. A future image upload feature should use restricted Storage rules, file type/size validation and budget oversight.
- No push/email notifications are sent when claims arrive. Report owners can review requests from the item details.
- No administrator account or campus moderation queue is included yet.

## Testing checklist

1. Create a test account and finish the student profile.
2. Sign out and sign in again; confirm the profile step is skipped.
3. Open a second browser profile and create a second test account.
4. Publish a report in account A and confirm it appears in account B without refreshing.
5. Send a claim from account B; confirm only account A (report owner) can review its proof.
6. Confirm account A can mark its report returned and account B cannot.
7. Sign out and confirm the dashboard is hidden.

## Official references

- [Firebase Web setup](https://firebase.google.com/docs/web/setup)
- [Email/password authentication](https://firebase.google.com/docs/auth/web/password-auth)
- [Cloud Firestore quickstart](https://firebase.google.com/docs/firestore/quickstart)
- [Realtime Firestore listeners](https://firebase.google.com/docs/firestore/query-data/listen)
- [Firestore security rules](https://firebase.google.com/docs/firestore/security/get-started)

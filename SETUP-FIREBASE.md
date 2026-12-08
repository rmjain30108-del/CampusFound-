# Connect CampusFound to your Firebase project

This build uses **Firebase Authentication (Email/Password)** for accounts and **Cloud Firestore** for live shared reports. The website is already wired to Firebase, but it cannot connect to your personal Firebase project until you add its Web app configuration and publish the rules below.

> Do not send anyone your Google password, Firebase console password, student password, or a Firebase service-account JSON file. The Web app config is designed to be included in a browser app; database access is protected by the Firestore rules.

## 1. Create a Firebase project and register the website

1. Open [Firebase Console](https://console.firebase.google.com/) and sign in to the Google account you want to own the project.
2. Create a project, for example `campusfound-your-college`.
3. In Project Overview, choose **Add app → Web** (`</>`). Give it the nickname `CampusFound Web` and register it.
4. Firebase will display a `firebaseConfig` object. Copy the values for `apiKey`, `authDomain`, `projectId`, and `appId`.
5. Open `js/firebase-config.js` and replace the four placeholder values. Do not paste a service-account key here.

Example shape (use your own values):

```js
export const firebaseConfig = {
  apiKey: "your-web-api-key",
  authDomain: "your-project.firebaseapp.com",
  projectId: "your-project-id",
  appId: "your-web-app-id"
};
```

## 2. Enable email and password sign-in

1. In Firebase Console, open **Authentication**.
2. Choose **Get started** if prompted.
3. Open **Sign-in method** and enable **Email/Password**.
4. Save.

The website starts with a sign-in screen. New students choose **Create account**, enter an email and password, then complete the student profile form. Returning students sign in and go straight to the workspace after their profile is found.

## 3. Create the Firestore database

1. Open **Firestore Database** (sometimes shown under **Build → Firestore Database** or **Databases & Storage → Firestore**).
2. Choose **Create database** and select the **Standard** edition.
3. Choose a location appropriate for your campus. The location cannot easily be changed after creation.
4. Start in **production mode**. Do not leave the database in open test mode.
5. Open the **Rules** tab, replace the editor with the complete contents of `firestore.rules`, and click **Publish**.

The security rules are important: student profile documents (name, division, roll number and student ID) are readable only by that student's signed-in account. Campus reports are readable to authenticated users. Claim proof is readable only by the person who sent the claim and the owner of that report.

## 4. Add the local and hosted domains to Authentication

1. In Authentication, open **Settings**.
2. Find **Authorized domains**.
3. Add `localhost` for local testing if it is not already listed.
4. Add your deployed website host, for example `yourname.github.io` or your custom domain. Add only the hostname, not `https://` or a page path. Some recent Firebase projects do not automatically list `localhost`, so add it manually for local testing.

Firebase Authentication projects created after April 28, 2025 may not include `localhost` automatically, so check this setting before testing locally.

## 5. Run the website locally

Do not open the HTML from inside the ZIP. Extract the project folder and serve it through localhost.

On Windows, use `start-local.bat`, or open a terminal in the project folder and run:

```bash
py -m http.server 5500
```

Then visit `http://localhost:5500`. Use a current Chrome, Edge or Firefox browser and an internet connection.

## 6. Deploy and confirm it is live

1. Push the complete project folder to your public GitHub repository (keep the challenge's one-branch requirement).
2. Deploy the site through GitHub Pages, Netlify or another static host.
3. Confirm the deployed domain is in Firebase Authentication's Authorized domains.
4. Open the deployed site, create a test student account and complete the profile.
5. In another browser profile or device, create a second test account. Publish a test lost/found report from one account; it should appear in the other account's Browse items page without refreshing.
6. Delete test accounts and test listings before a real campus launch, where appropriate.

## What is live in this build

- Email/password account creation, sign-in, sign-out and password reset.
- One-time student profile form after sign-in.
- Live Firestore reports using a real-time listener. Changes from other signed-in users are reflected without a page refresh.
- Reports belong to their Firebase Authentication UID. Students can mark only their own reports as returned.
- Private claim requests with owner-only review actions.

## Privacy and feature notes

- The student ID, division and roll number are stored in `/users/{uid}` and the rules allow only that UID to read its profile. These values are never copied into public report documents.
- The app does not verify that a person is genuinely enrolled at your college. An administrator would need a college-approved verification process or verified college email domain before a real launch.
- Live photo uploads are not included in this version. Firebase Cloud Storage now requires the Blaze pay-as-you-go plan for new projects according to the current Firebase documentation. Do not enable billing or add payment details just to test sign-in and Firestore. Photo storage can be added later with appropriate adult/college approval, budget alerts and file security rules.
- Firebase Web config is public client configuration. It is not a password. Security depends on Authentication and the published Firestore rules. Never upload service-account private keys.
- A public web app can receive spam or false reports. Test with a small group first and establish a campus handover policy.

## Troubleshooting

| Message | Check |
|---|---|
| Firebase is not configured | Replace the placeholders in `js/firebase-config.js`. |
| `auth/unauthorized-domain` | Add your current hostname under Authentication → Settings → Authorized domains. |
| `auth/operation-not-allowed` | Enable Email/Password under Authentication → Sign-in method. |
| `permission-denied` | Publish the provided `firestore.rules` in the correct Firebase project. |
| No reports appear | Confirm Firestore Database exists and the page is signed in. |
| Browser module import fails | Run through `http://localhost` or a deployed HTTPS website; do not open via `file://` or inside the ZIP preview. |

## Official Firebase documentation

- [Add Firebase to a web app](https://firebase.google.com/docs/web/setup)
- [Email/password authentication](https://firebase.google.com/docs/auth/web/password-auth)
- [Create a Firestore database](https://firebase.google.com/docs/firestore/quickstart)
- [Realtime Firestore listeners](https://firebase.google.com/docs/firestore/query-data/listen)
- [Firestore security rules](https://firebase.google.com/docs/firestore/security/get-started)
- [Firebase authorized domains](https://firebase.google.com/docs/auth/web/email-link-auth)

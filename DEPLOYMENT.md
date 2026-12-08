# Deployment guide

## Before deploying

1. Follow `SETUP-FIREBASE.md` to configure Firebase.
2. Publish `firestore.rules`.
3. Run the project locally at `http://localhost:5500` and test sign-up, profile setup, report creation, live updates, claim requests and sign-out.
4. Keep the repository public, under 10 MB and on one branch if required by the challenge.

## GitHub Pages

1. Push the entire project root to the `main` branch.
2. Open repository Settings → Pages.
3. Select Deploy from a branch, choose `main` and `/(root)`, then save.
4. Add the resulting hostname (for example `yourname.github.io`) to Firebase Authentication → Settings → Authorized domains.
5. Reopen the deployed site and test with a test account.

## Netlify / Vercel

Import the repository or use static deployment. Set the publish directory to the project root. No build command is needed. Add the deployed hostname to Firebase Authentication's Authorized domains.

## Firebase Hosting (optional)

The included `firebase.json` points Hosting to the project root and Firestore rules to `firestore.rules`. With the Firebase CLI installed and logged in to the intended project, initialise/select the correct project and deploy Hosting plus Firestore rules. Do not commit a service-account private key.

## After deployment

Use two separate test accounts/browser profiles to confirm that reports are shared in real time and that private claim proof is visible only to the requester and report owner. The site is not a verified college identity system; arrange institutional approval before a campus-wide pilot.

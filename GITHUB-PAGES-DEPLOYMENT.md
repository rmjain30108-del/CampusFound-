# Publish CampusFound with GitHub Pages

This package is prepared as a static GitHub Pages site. There is no build command. The ZIP is arranged so that `index.html` is at the repository root after extraction.

## 1. Extract the ZIP correctly

1. Download `CampusFound_GitHub_Pages.zip`.
2. Right-click it and choose **Extract All**.
3. Open the extracted folder. You should see `index.html`, `css/`, `js/`, `assets/`, and `README.md` together.
4. When uploading to GitHub, upload the **contents of this folder**, not an extra enclosing folder. `index.html` must be visible at the top level of the repository.

## 2. Configure Firebase before testing login

1. Open `js/firebase-config.js`.
2. Replace the placeholder values with the Firebase Web app configuration from your own Firebase project.
3. In Firebase Authentication, enable **Email/Password**.
4. Create a Cloud Firestore database and publish the included `firestore.rules`.
5. In Firebase Authentication → Settings → Authorized domains, add your GitHub Pages hostname (for example, `your-user.github.io`).

Follow [`SETUP-FIREBASE.md`](./SETUP-FIREBASE.md) for the full Firebase setup. The Firebase Web config is browser-visible by design; never add a service-account private key or password to this repository. Firestore security rules are essential.

## 3. Create and upload the GitHub repository

1. Sign in to GitHub and create a **public** repository, for example `campusfound`.
2. Keep the default branch named `main` (the challenge asks for one branch only).
3. Use **Add file → Upload files** and drag in all extracted project contents. Confirm that `index.html` is at the repository root.
4. Commit the files to `main`.

The project is lightweight and intended to remain below the challenge's 10 MB repository limit.

## 4. Enable GitHub Pages

1. Open the repository's **Settings → Pages**.
2. Under **Build and deployment**, choose **Deploy from a branch**.
3. Select branch `main` and folder `/(root)`, then save.
4. Wait for the Pages deployment to finish. GitHub will show the public website URL in the Pages section.

For a normal project repository, the URL is usually `https://YOUR-USERNAME.github.io/REPOSITORY-NAME/`. Keep the folder structure intact; the website uses relative paths for its CSS, JavaScript and images.

## 5. Verify the live app

1. Open the published URL using HTTPS.
2. Create a test student account and complete the student profile.
3. Sign out and sign in again.
4. Use a second browser profile or another test account to create a report and confirm it appears in the first account without refreshing.
5. Confirm claim requests and report status changes work as expected.

GitHub Pages only hosts the static front end. Firebase Authentication and Cloud Firestore provide the live account and data services separately. If sign-in is blocked, verify the authorized domain, Firebase configuration and Firestore rules.

/*
 * Paste the Web app config from Firebase Console > Project settings > Your apps.
 * This is public client configuration, not a service-account key. Never add private
 * service-account JSON or passwords to this file.
 */
export const firebaseConfig = {
  apiKey: "PASTE_YOUR_FIREBASE_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  appId: "PASTE_YOUR_FIREBASE_APP_ID"
};

export const isFirebaseConfigured = () =>
  Boolean(firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId &&
    !Object.values(firebaseConfig).some((value) => String(value).startsWith('PASTE_') || String(value).startsWith('YOUR_')));

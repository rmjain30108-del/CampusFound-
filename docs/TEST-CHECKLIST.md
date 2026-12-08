# Testing checklist

## Firebase configuration

- [ ] Replace placeholders in `js/firebase-config.js`.
- [ ] Enable Email/Password Authentication.
- [ ] Create Cloud Firestore and publish `firestore.rules`.
- [ ] Add `localhost` and the production hostname to Authorized domains.

## Authentication and profile

- [ ] New account can be created with email/password.
- [ ] First login displays full name, division, roll number and student ID fields.
- [ ] Profile is saved and the dashboard opens.
- [ ] Returning login skips onboarding.
- [ ] Password reset email can be requested.
- [ ] Sign out returns to the login page and hides the workspace.

## Live lost and found workflow

- [ ] Publish a lost report and a found report.
- [ ] Use another signed-in account to verify new reports appear without a refresh.
- [ ] Search and filter reports.
- [ ] Submit a private claim from a second account.
- [ ] Confirm the item owner can review the claim.
- [ ] Confirm another user cannot read the claim proof.
- [ ] Confirm only the report owner can mark the report returned.

## Privacy and permissions

- [ ] Confirm student ID, division and roll number do not appear in public reports.
- [ ] Confirm one user cannot read another user's profile document.
- [ ] Confirm unauthenticated users cannot read or create reports.
- [ ] Confirm Firestore rules are not left in test mode.

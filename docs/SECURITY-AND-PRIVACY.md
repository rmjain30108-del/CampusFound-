# Security and privacy notes

## Identity and profile data

Firebase Authentication manages passwords. CampusFound stores full name, division, roll number and student ID in `/users/{uid}`. The supplied Firestore rules allow only the signed-in UID to read or modify that profile. These fields are not copied into public report documents.

The project does not verify a student's enrolment against college records. A real deployment should be approved by the institution and use a college-controlled verification process if needed.

## Reports and claims

- Any signed-in campus account can read report listings.
- A report can be created only by a signed-in user with a saved profile.
- Only the owner can update the report's status or delete their report.
- Claim proof is stored in a nested private collection and is readable only by the requester and report owner.
- Never put student ID numbers, passwords, phone numbers, serial numbers or unique ownership clues into public descriptions.

## Deployment safeguards

1. Publish `firestore.rules`; never use open test rules for a public application.
2. Keep student data private and use test accounts for project demonstrations.
3. Do not commit service-account private keys or console passwords. The Firebase Web config is public client config; access control is enforced by Authentication and Security Rules.
4. Add only the app's actual development and production hostnames to Authorized domains.
5. Set budget alerts and review Firebase usage before a real campus rollout.

## Current limitations

Cloud image uploads, push notifications, verified institution enrollment and an admin moderation workflow are not implemented. Do not add Cloud Storage solely for a quick demo: current Firebase documentation requires Blaze pay-as-you-go for Cloud Storage on new projects.

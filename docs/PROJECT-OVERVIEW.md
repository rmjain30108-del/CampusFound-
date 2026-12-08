# Project overview

## Problem

Lost belongings are often reported informally through classmates, classrooms or security desks. Information becomes fragmented, and students have no central way to search reports or follow up.

## Solution

CampusFound provides an authenticated campus board for lost and found items. Signed-in users submit reports, browse live listings, filter by type/category and send private claim requests. Report owners can review claims and mark items returned.

## User journey

1. Student signs in or creates an email/password account.
2. On first sign-in, the student completes their private profile: full name, division, roll number and student ID.
3. Student reports a lost or found item, including item details, date and campus location.
4. Reports sync through Cloud Firestore and appear for other signed-in users without refreshing.
5. A student sends a private claim request containing a verification clue.
6. The report owner reviews the request and later marks the item returned after a safe handover.

## Data model

- `users/{uid}` — private student profile, readable only by that UID.
- `reports/{reportId}` — campus listing, readable by authenticated users and writable by its owner.
- `reports/{reportId}/claims/{claimId}` — private claim proof, readable by the requester and report owner.

## Assumptions and limitations

- Student ID/profile details are user-entered and are not verified against college systems.
- Campus users have to sign in before browsing reports.
- Images, notifications, admin moderation and college enrollment verification are future features.
- Campus staff should define where found items are physically held and how handover is verified.

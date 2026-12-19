# Circle Persona Security Specification

## Data Invariants
1. **Strict Ownership**: Every document under `/users/{userId}` and its subcollections (`/private`, `/sites`, `/relations`) can ONLY be read or written by the authenticated owner whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. **PII Isolation**: Email and phone live exclusively in `/users/{userId}/private/account`, separated from profile display fields.
3. **Immutable Ownership & Creation Timestamps**: `ownerId` and `createdAt` cannot be altered after creation. All `createdAt` and `updatedAt` fields must equal `request.time`.
4. **Grade C Rating Lock**: In `/users/{userId}/sites/{siteId}`, if `grade == 'C'`, `rating` MUST be `null`. Only `grade == 'A'` or `grade == 'B'` sites may store an integer rating between `1` and `100`.
5. **Bounded Personality Factors**: `factors` map in `/users/{userId}` must contain strictly the 8 India ideal factor keys, each an integer between `1` and `100`.
6. **No Blanket List / No Shadow Fields**: No collection exposes blanket `allow list`. Every create/update enforces strict `hasAll` + `hasOnly` and `affectedKeys().hasOnly(...)` action branches.

## Dirty Dozen Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. Unauthenticated read of `/users/userA`.
2. Cross-user read: `userB` attempting `get` on `/users/userA`.
3. Cross-user PII read: `userB` attempting `get` on `/users/userA/private/account`.
4. Unverified email write: `userA` with `email_verified: false` attempting `create` on `/users/userA`.
5. Identity spoofing: `userA` creating `/users/userA` with `ownerId: "userB"`.
6. Shadow field injection: `userA` creating `/users/userA` with extra field `isAdmin: true`.
7. Out-of-range age: `userA` setting `age: 150` or `age: 0`.
8. Grade C rating bypass: `userA` creating `/users/userA/sites/ig` with `grade: "C"` and `rating: 90`.
9. Client timestamp forgery: `userA` creating `/users/userA` with `createdAt` set to a fake past timestamp.
10. ID poisoning: `userA` writing `/users/userA/sites/invalid!id$with*symbols`.
11. Value poisoning on update: `userA` updating `displayName` to a 500-char string.
12. Invalid relation state: `userA` setting `/users/userA/relations/ananya` with `status: "superbanned"`.

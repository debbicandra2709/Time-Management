# Security Specification & Payload-First Verification

## 1. Data Invariants
1. **Super Admin Authority**: Only an authenticated user with verified email `best.candra@gmail.com` (`request.auth.token.email_verified == true`) can create, update, delete, or list all records in `/allowedUsers`.
2. **PII Isolation on Whitelist**: Non-admin verified users can only `get` or `list` the `/allowedUsers` record matching their own verified lowercase email (`resource.data.email == request.auth.token.email.lower()`), preventing scraping of other users' email addresses.
3. **Authorized User Gate on Tasks & Settings**: Only the Super Admin or a verified user whose lowercase email hash exists in `/allowedUsers/{sha256Email}` can create, read, update, or delete their own `/tasks/{taskId}` and `/userSettings/{userId}`.
4. **Strict Ownership & Immutability**: Every `/tasks/{taskId}` document must have `userId == request.auth.uid`, and `userId` and `createdAt` are immutable across updates.
5. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time`.
6. **Strict Schema & Size Limits**: Unknown shadow fields are rejected via `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update; all strings and IDs enforce `size()` and regex bounds.

## 2. The "Dirty Dozen" Attack Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated Task Create**: `{ userId: "u1", title: "Hack", ... }` with `auth == null`.
2. **Email Spoofing Admin**: Calling `/allowedUsers` create with `email: "best.candra@gmail.com"`, `email_verified: false`.
3. **Unauthorized User Task Write**: Verified user `stranger@example.com` (not in `/allowedUsers`) attempting to create `/tasks/t1`.
4. **Identity Spoofing on Task Create**: Allowed user `u1` creating `/tasks/t1` with `userId: "u2"`.
5. **Shadow Field Injection on Task Create**: Allowed user `u1` creating `/tasks/t1` with extra key `isAdmin: true`.
6. **ID Poisoning on Task Create**: Allowed user `u1` creating `/tasks/bad$id..123` (invalid ID characters).
7. **Oversized Title / Denial of Wallet**: Allowed user `u1` creating `/tasks/t1` with 500-char `title` (max 120).
8. **Invalid Quadrant Enum**: Allowed user `u1` creating `/tasks/t1` with `quadrant: "Q5"`.
9. **Client-Forged Timestamp**: Allowed user `u1` creating `/tasks/t1` with `createdAt` not equal to `request.time`.
10. **Immutable Owner Tampering on Update**: Allowed user `u1` updating `/tasks/t1` to change `userId` to `"u2"`.
11. **PII Scraping on AllowedUsers**: Non-admin allowed user `u1` executing `list` on `/allowedUsers` without filtering to their own email.
12. **Privilege Escalation on AllowedUsers**: Non-admin allowed user `u1` attempting to add `friend@example.com` to `/allowedUsers`.

## 3. Verification Harness (`firestore.rules.test.ts`)
See `/firestore.rules.test.ts` for payload assertions verifying all 12 scenarios are rejected by the rules logic.

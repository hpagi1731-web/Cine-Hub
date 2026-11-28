# CineHub 4K — Firestore Security Specification

## 1. Data Invariants

1. **Default-Deny Catch-All**: Every path not explicitly matched is denied (`allow read, write: if false;`).
2. **Verified Admin Boundary**: Only the bootstrapped admin (`hjpagi@gmail.com` with `email_verified == true`) or a verified user present in `/admins/{uid}` may create, update, or delete `/titles/{titleId}` documents or read draft titles.
3. **Public Catalog Visibility**: Public `list` and `get` queries on `/titles/{titleId}` may ONLY return documents where `resource.data.status == 'published'`. Draft titles are strictly hidden from non-admins.
4. **Admin Registry Isolation**: Only the bootstrapped admin (`hjpagi@gmail.com` with `email_verified == true`) may create, update, or delete `/admins/{adminUid}`. Regular users may NEVER self-assign admin roles, nor list other admin documents.
5. **Owner-Only Private Subcollections**: `/users/{userId}/watchlist/{titleId}` and `/users/{userId}/ratings/{titleId}` are readable and writable strictly by `request.auth.uid == userId` (with `email_verified == true` for writes), and every creation must reference an existing `/titles/{titleId}` document.
6. **Immutability & Temporal Integrity**: `createdBy`, `userId`, `titleId`, and `createdAt` are immutable after creation; `createdAt == request.time` on create and `updatedAt == request.time` on create/update.
7. **Strict Schema & Volumetric Bounds**: All document IDs match `^[a-zA-Z0-9_\-]+$` (max 128 chars), every string enforces `.size()`, every array enforces `.size() <= MAX` and first-element type validation, and `keys().hasOnly(...)` blocks shadow fields.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Target Path | Attack Class | Payload / Actor | Expected Result |
|---|-------------|--------------|-----------------|-----------------|
| 1 | `/titles/shadows-of-mumbai` | Privilege Escalation | Non-admin authenticated user attempts `create` on `/titles` | `PERMISSION_DENIED` |
| 2 | `/titles/shadows-of-mumbai` | Email Spoofing | Actor with `email: 'hjpagi@gmail.com'` and `email_verified: false` attempts `create` | `PERMISSION_DENIED` |
| 3 | `/titles/draft-secret` | Draft Data Leak | Unauthenticated or non-admin user attempts `get` on a `status: 'draft'` title | `PERMISSION_DENIED` |
| 4 | `/titles` | Unfiltered List Scraping | Non-admin runs unfiltered `list` query that would include draft titles | `PERMISSION_DENIED` |
| 5 | `/titles/new-movie` | Shadow Field Injection | Verified admin sends valid title payload plus extra ghost field `isVerified: true` | `PERMISSION_DENIED` |
| 6 | `/titles/new-movie` | Resource Poisoning (ID) | Verified admin uses 200-char or invalid-char document ID `../bad$id` | `PERMISSION_DENIED` |
| 7 | `/titles/new-movie` | Value Poisoning (Oversize) | Verified admin updates `synopsis` with a 5,000-character string exceeding `maxLength: 2000` | `PERMISSION_DENIED` |
| 8 | `/titles/new-movie` | Immutable Field Tampering | Verified admin updates `createdBy` or `createdAt` on an existing title | `PERMISSION_DENIED` |
| 9 | `/titles/new-movie` | Timestamp Forgery | Verified admin sets `createdAt` to a past client timestamp instead of `request.time` | `PERMISSION_DENIED` |
| 10 | `/admins/attacker-uid` | Self-Assigned Admin Role | Regular verified user tries to `create` `/admins/{ownUid}` to escalate to admin | `PERMISSION_DENIED` |
| 11 | `/users/victim-uid/watchlist/shadows-of-mumbai` | Cross-User PII / Private Read | User A attempts `get` or `list` on User B's watchlist | `PERMISSION_DENIED` |
| 12 | `/users/user-a/ratings/non-existent-id` | Orphaned Reference & Range Poisoning | User A tries to rate a non-existent title ID or sets `rating: 99` | `PERMISSION_DENIED` |

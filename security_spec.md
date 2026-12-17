# Android Pay Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Owner Isolation**: A user can only `get`, `create`, `update`, or `delete` their own `/users/{userId}` document and subcollections (`/users/{userId}/contacts/{contactId}`, `/users/{userId}/transfers/{transferId}`). Blanket `list` on `/users` is denied.
2. **Verified Identity & Field Integrity**: Writes require an authenticated, email-verified user (`request.auth != null && request.auth.token.email_verified == true`), matching `{userId}` path wildcard, and matching `uid`/`ownerId` in payload.
3. **Immutable Audit & Ownership Fields**: `uid`, `ownerId`, and `createdAt` cannot be modified after creation. Completed transfers (`status == 'completed'`) cannot be updated via client SDKs.
4. **Strict Financial & Volumetric Bounds**: Transfer `amount` must be positive (`> 0 && <= 10000`), wallet `balance` must stay within `[0, 1000000]`, strings are bounded with `.size()`, `referenceCode` must match `^AP-[0-9]{6}$`, and shadow fields are blocked via `hasAll`/`hasOnly` and `affectedKeys().hasOnly(...)`.
5. **Relational & Temporal Integrity**: All `createdAt`/`updatedAt` timestamps must equal `request.time`. Creating a `PeerTransfer` requires the parent `UserWallet` and referenced `WalletContact` to exist atomically (`existsAfter`).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated wallet read** (`auth: null` -> `GET /users/alice`) -> `PERMISSION_DENIED`
2. **Unverified email write** (`email_verified: false` -> `CREATE /users/alice`) -> `PERMISSION_DENIED`
3. **Cross-user wallet read/write** (`auth.uid: bob` -> `GET /users/alice` or `CREATE /users/alice/transfers/tx1`) -> `PERMISSION_DENIED`
4. **Blanket `/users` collection list scrape** (`auth.uid: alice` -> `LIST /users`) -> `PERMISSION_DENIED`
5. **Shadow / ghost field injection** (`CREATE /users/alice` with extra `isAdmin: true`) -> `PERMISSION_DENIED`
6. **Spoofed `ownerId` inside own subcollection** (`auth.uid: alice` -> `CREATE /users/alice/contacts/c1` with `ownerId: 'bob'`) -> `PERMISSION_DENIED`
7. **Negative or zero transfer amount** (`CREATE /users/alice/transfers/tx1` with `amount: -50` or `amount: 0`) -> `PERMISSION_DENIED`
8. **Over-limit transfer amount** (`CREATE /users/alice/transfers/tx1` with `amount: 50000`) -> `PERMISSION_DENIED`
9. **Mutating a completed transfer** (`UPDATE /users/alice/transfers/tx1` changing `amount` from `62.5` to `1.0`) -> `PERMISSION_DENIED`
10. **Forged client timestamp** (`CREATE /users/alice/transfers/tx1` with backdated `createdAt`) -> `PERMISSION_DENIED`
11. **Mutating immutable `uid` / `createdAt` on wallet update** (`UPDATE /users/alice` changing `createdAt`) -> `PERMISSION_DENIED`
12. **Resource poisoning / invalid path ID** (`CREATE /users/alice/contacts/bad..id` or 200-char `note`) -> `PERMISSION_DENIED`

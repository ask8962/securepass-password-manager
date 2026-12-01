# 06 — Firebase and Firestore

**SecurePass V2 · Group G195 · GLA University, Mathura**  
**Prepared:** 1 December 2026 · **Project presentation:** 5 December 2026  
**Purpose:** Explain identity, storage, access rules and setup

> **Evidence note:** This package is based on the AI development report supplied by the project team and the team's nine reported successful live tests. The author did not access the local source repository or independently reproduce the tests. Where code paths are named, they are taken from that report and should be checked against the actual working tree before final submission.

## Firebase Authentication vs Firestore

- **Authentication** answers: "Who is signed in?" Sign-up, password reset, auth observer, account UID, sign-out.
- **Firestore** answers: "Where are encrypted vault documents stored?" It stores the ciphertext and metadata but should not receive master passphrases or plaintext credentials.
- **Security Rules** answer: "May this authenticated UID access this exact path and shape?" They are server-enforced for supported client SDK calls.

## Database layout (reported)

```text
users/{uid}/vaultMetadata/config
users/{uid}/vaultItems/{itemId}
```

The `config` record contains the wrapped vault key and necessary salt, nonce, KDF, version and key-envelope metadata. Each `vaultItems` document contains an encrypted payload and nonsecret format/transport metadata. Exact field names must be confirmed against `vaultService.ts` and `firestore.rules` before including them in a formal schema diagram.

## Rules principle (illustrative only — NOT the deployed full rules)

```js
// Pseudocode to explain intent; NOT a drop-in security ruleset:
allow read, write: if request.auth != null && request.auth.uid == uid;
```

A robust implementation also validates allowed keys, document shapes, field sizes and update constraints. Do not replace your tested `firestore.rules` file with the simplified example above.

## Verification evidence

- Development report: Firestore emulator **4/4** tests passed: anonymous denied; owner CRUD allowed; cross-user denied; invalid/plaintext fields denied.
- User's browser checklist: successful encrypted save, refresh/retrieve and second-user denial.
- **Caution:** Passing tests verifies only tested cases; published rules must match the tested rules. Maintain regression tests.

## What happens when internet fails?

- Sign-in or remote Firestore operations may fail or be delayed.
- Show an accurate error; never mark an unsaved credential as persisted.
- Avoid saving plaintext to browser storage as a convenience workaround.
- If a key and already-loaded ciphertext are in memory, local decryption may be possible until lock, but this is **not** a designed offline vault guarantee.

## Practical Firebase console checks

1. Check correct Firebase project ID (`pass-c6c3a`).
2. Verify Firestore exists in the chosen region.
3. Check strict tested rules are **published**, not only local.
4. Confirm Email/Password provider enabled.
5. Check approved auth domains and email templates.
6. Verify Google provider separately if Google Sign-In is planned.
7. Use two distinct test users and **synthetic** credentials for authorization testing.

## Authentication provider warning

Google OAuth is **not** equivalent to Google Authenticator TOTP. A Google login identifies the account; a TOTP MFA challenge is an additional proof. No Google-login success evidence was supplied in the project report.

## Reference URLs

- https://firebase.google.com/docs/firestore/security/rules-conditions
- https://firebase.google.com/docs/firestore/security/get-started
- https://firebase.google.com/docs/auth/web/start

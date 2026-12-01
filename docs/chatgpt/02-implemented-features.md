# 02 — Implemented Features and Evidence

**SecurePass V2 · Group G195 · GLA University, Mathura**  
**Prepared:** 1 December 2026 · **Project presentation:** 5 December 2026  
**Purpose:** Separate actual functionality from unverified or future claims

> **Evidence note:** This package is based on the AI development report supplied by the project team and the team's nine reported successful live tests. The author did not access the local source repository or independently reproduce the tests. Where code paths are named, they are taken from that report and should be checked against the actual working tree before final submission.

## Status vocabulary

- **Implemented + live tested by team:** Team confirmed working browser workflow; not independently re-run by this documentation author.
- **Implemented + reported automated test:** Development report lists passing unit/emulator test; source not independently reviewed here.
- **Implemented, limited evidence:** Report identifies code/UI but no separately documented full browser pass.
- **Not implemented / not verified:** Do not demonstrate or claim working.

## Feature matrix

| Feature | Reported implementation | Evidence | Reported files / notes | Remaining limitation |
|---|---|---|---|---|
| Registration / Email Login / Logout | Yes | User reports real login PASS; M2 report | `AuthContext.tsx`, `login/page.tsx`, `register/page.tsx` | Full provider/account-linking scenarios not audited |
| Forgot account password | Yes | Code/static checks reported | `login/page.tsx` | Live password-reset email test not explicitly included in nine checks |
| Email verification UI/resend | Yes | Code/static checks reported | Auth UI | Verified email delivery not separately evidenced |
| Master-passphrase vault setup | Yes | User reports PASS | `vaultCrypto.ts`, `VaultGate.tsx` | Recovery key not implemented |
| DEK/KEK authenticated key wrapping | Yes | Unit tests reported | `vaultCrypto.ts` | Memory side-channel/client compromise remains |
| Firestore encrypted storage | Yes | User reports saved ciphertext and reloaded | `vaultService.ts`, `firebase.ts` | Cross-origin/XSS threats still relevant |
| Add and view credential | Yes | User reports live add/retrieve PASS | `vault/page.tsx`, `CredentialModal.tsx` | Full edit/delete live verification not separately stated |
| Search, edit, copy, delete | Yes | Implementation report | `CredentialList.tsx`, `CredentialModal.tsx`, `DeleteConfirmModal.tsx` | Confirm manually before formal demo |
| Firestore user isolation | Yes | 4/4 emulator tests + live cross-user denial reported | `firestore.rules`, `tests/firestoreRules.test.mjs` | Security Rules must remain deployed and reviewed |
| Password generator (8–128) | Yes | Unit tests reported | `passwordGenerator.ts` | Strength feedback is guidance, not a proof |
| Manual vault lock | Yes | Implementation report | `VaultContext.tsx` | Cannot erase browser JS memory with perfect certainty |
| Vault idle auto-lock (60s) | Yes | User browser PASS | `SessionContext.tsx`, `sessionConfig.ts` | Client-side timer can be tampered with |
| Inactivity sign-out (120s) | Yes | User browser PASS | `SessionContext.tsx` | Does not revoke all other devices' tokens |
| Absolute client session lifetime (900s) | Yes | Unit tests reported | Session context | Live 900s browser test not separately reported |
| Multi-tab synchronization | Yes | Implementation report | Session context | Thorough multi-tab edge tests not provided |
| Encrypted backup export | Yes | User browser PASS | `vaultBackup.ts`, Security page | Backup file must survive separately from device |
| Encrypted backup restore | Yes | User browser PASS; unit tests | `vaultBackup.ts` | Encrypted file needs correct key/passphrase; no independent cloud backup |
| Security Center | Yes | Implementation report | `security/page.tsx` | Incident controls such as remote revoke not implemented |
| Google Sign-In | Unknown | **No successful Google OAuth login evidence supplied** | Previously requested | Confirm provider + code + browser test before marking complete |
| True TOTP second factor | No | Explicitly blocked | Identity Platform prerequisite | No false OTP screen |
| Global server-side token revocation | No | Future scope | Trusted backend needed | Client logout is local |

## Encrypted data invariants (security requirements)

1. Firestore receives ciphertext, encryption metadata and nonsecret document information only.
2. Master passphrase is not sent to Firestore or logged.
3. A separate vault key is wrapped by a passphrase-derived key.
4. A fresh AES-GCM nonce is required for each encryption under one key.
5. A wrong master passphrase or tampered ciphertext must fail authenticated decryption.
6. On lock/logout, app discards decrypted state and cryptographic references as far as JS permits.
7. Firestore rules must deny cross-user read/write even though payloads are encrypted.

## Team-reported demonstration passes

1. Login and create vault.
2. Save a synthetic credential.
3. Observe ciphertext rather than plaintext in Firestore.
4. Refresh, unlock and retrieve the record.
5. Wrong passphrase fails.
6. 60s idle auto-lock.
7. 120s idle automatic logout.
8. Encrypted backup export and restore.
9. Second user denied access to first user's vault.

## Don't overclaim

- **Do not say:** "Fully 2FA-enabled." Say: "TOTP MFA is next scope, subject to Identity Platform prerequisites."
- **Do not say:** "Even a stolen unlocked device is safe." Say: "Auto-lock reduces exposure; an unlocked or compromised device remains dangerous."
- **Do not say:** "Zero-knowledge proven." Say: "Client-side encryption is implemented, but a complete independent zero-knowledge security audit has not been performed."
- **Do not say:** "100% crash-proof." Say: "Encrypted export/restore was tested; independent durable backup remains the user's responsibility."

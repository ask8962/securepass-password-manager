# 16 — Phased Future Implementation Roadmap

This roadmap outlines realistic engineering phases beyond the B.Tech December 2026 presentation milestone. No fabricated dates are promised; instead, each phase documents clear technical dependencies, security boundaries, testing steps, and complexity.

---

## Phase A — Core Authentication & Hardening (Near-Term Post-Viva)

### A1. Official Firebase TOTP Two-Factor Authentication (RFC 6238)
- **Why it matters:** Blocks account takeover and vault deletion even if an attacker steals a user's email + password (Scenario 2).
- **Dependencies:** Upgrade Firebase project `pass-c6c3a` to Blaze / **Firebase Authentication with Identity Platform**; enforce verified user emails.
- **Implementation approach:** Replace Security Center placeholder banner with `multiFactor(user).getSession()`, `TotpMultiFactorGenerator.generateSecret()`, QR URI rendering (`qrcode.react`), verification modal, and login `auth/multi-factor-auth-required` resolver (`getMultiFactorResolver`).
- **Security considerations:** Never verify OTPs in client JS; enforce single-use recovery code generation during enrollment so lost phones do not cause silent permanent lockouts.
- **Testing approach:** Enroll Google Authenticator on a test account, verify challenge on login, test wrong/expired 6-digit codes, and test Admin unenrollment recovery.
- **Estimated complexity:** **Medium**

### A2. Content Security Policy (CSP) & Clipboard Auto-Clear
- **Why it matters:** Tightens XSS script restrictions and minimizes clipboard password lifetime after pressing **Copy**.
- **Dependencies:** Next.js `next.config.ts` headers configuration (`script-src`, `connect-src` allowlisting Firebase Auth/Firestore domains cleanly).
- **Implementation approach:** Add CSP + `Strict-Transport-Security` HTTP headers; add optional timed `navigator.clipboard.writeText("")` clear `30s` after password copy (when document focused).
- **Security considerations:** Ensure CSP allows Firebase Identity Toolkit, SecureToken, Firestore endpoints, and Google OAuth popups without overly broad `unsafe-eval`.
- **Testing approach:** Production build header inspection (`curl -I`) + manual Firebase Auth & Google Popup regression tests.
- **Estimated complexity:** **Low**

---

## Phase B — Backend Admin Controls & Key Rotation (Mid-Term)

### B1. Trusted Backend Session Revocation & Audit Alerts
- **Why it matters:** Enables a true **"Sign Out All Devices"** control and revokes stolen refresh tokens on lost devices.
- **Dependencies:** Trusted server runtime (Firebase Cloud Functions or small Python FastAPI / Next.js server route with Firebase Admin SDK service account stored strictly in server secrets).
- **Implementation approach:** Verify user ID token server-side (`verifyIdToken`), call `admin.auth().revokeRefreshTokens(uid)`, record last revocation timestamp, and check `auth_time > revokedAt` in `firestore.rules`.
- **Security considerations:** Service account private key MUST stay strictly server-side (`never NEXT_PUBLIC_*`), protected by rate limiting and Firebase App Check.
- **Testing approach:** Sign in across two distinct browsers, trigger global revocation from Browser A, verify Browser B API calls reject after ID token expiry / forced refresh.
- **Estimated complexity:** **Medium**

### B2. Master Passphrase Change / Key Rotation Flow
- **Why it matters:** Lets users rotate a suspected weak Master Passphrase cleanly without exporting/recreating their entire account.
- **Dependencies:** Current unlocked `VaultContext`, verified current passphrase check.
- **Implementation approach:** Require re-entering current Master Passphrase, extract/re-wrap or decrypt DEK -> re-derive new KEK with fresh 128-bit salt (`PBKDF2-600k`) -> update `users/{uid}/vaultMetadata/config` envelope atomically (`updatedAt` updated, `createdAt` unchanged).
- **Security considerations:** Require confirmation checkbox + verify old passphrase strictly before overwriting `vaultMetadata/config`.
- **Testing approach:** Unit tests validating new envelope unwraps identical DEK and old passphrase rejects cleanly afterward.
- **Estimated complexity:** **Medium**

### B3. Printed Emergency Recovery Key Kit
- **Why it matters:** Solves forgotten Master Passphrases cleanly without breaking zero-knowledge encryption.
- **Dependencies:** `vaultCrypto.ts` v3 metadata envelope supporting dual wrapped DEK copies (`passphraseWrappedKey` + `recoveryWrappedKey`).
- **Implementation approach:** Generate a random 256-bit Recovery Key encoded in printable chunked Base32 (displayed once at vault creation to download/print as PDF), wrap a second copy of the DEK, and validate in `firestore.rules`.
- **Security considerations:** Never store the Recovery Key plaintext in Firestore; keep the secondary wrapped copy bound with AAD `uid`.
- **Testing approach:** Simulate forgotten Master Passphrase -> recover vault using Recovery Key -> rotate Master Passphrase.
- **Estimated complexity:** **Medium**

---

## Phase C — Proactive Security & Health Audits (Mid-Term)

### C1. Password Breach Detection (HaveIBeenPwned k-Anonymity) & `zxcvbn` Analysis
- **Why it matters:** Warns users when saved passwords appear in real-world public data breaches or rely on dictionary patterns.
- **Dependencies:** Unlocked in-memory vault items, `zxcvbn` library, HIBP Pwned Passwords v3 API.
- **Implementation approach:** Inside browser RAM only, hash each password with SHA-1, send only the **first 5 hex characters** (`/range/{prefix}`), and match suffixes locally against the returned range list.
- **Security considerations:** Full password or full SHA-1 hash never leaves browser memory; add opt-in toggle for strict privacy environments.
- **Testing approach:** Unit tests verifying known compromised sample (`password123`) returns positive match while truncating network query strictly to 5 hex chars.
- **Estimated complexity:** **Low**

---

## Phase D — Ecosystem Expansion & Production Audit (Long-Term)

### D1. Argon2id Client KDF Upgrade
- **Why it matters:** Adds memory-hardness against specialized GPU cracking rigs compared to PBKDF2.
- **Dependencies:** Audited Argon2id WebAssembly bundle (`hash-wasm` or `@noble/hashes`) + vault envelope `version: 3` migration support.
- **Implementation approach:** Support decrypting legacy `v2` PBKDF2 vaults while offering one-click upgrade to `v3` Argon2id envelopes.
- **Security considerations:** Carefully tune memory (`64 MiB`) and time parameters so mobile browsers do not crash on OOM.
- **Testing approach:** Cross-device browser benchmarks + migration vector unit tests.
- **Estimated complexity:** **High**

### D2. Browser Autofill Extension (Chrome/Edge Manifest V3) & Mobile App
- **Why it matters:** Prevents phishing via strict origin binding (`location.hostname` matching) and removes manual clipboard exposure.
- **Dependencies:** Shared cryptographic package extracted from `vaultCrypto.ts`, extension message passing / native OS Keystore bindings.
- **Implementation approach:** Package vault sync + domain-matching autofill inside an isolated Manifest V3 extension and React Native mobile client.
- **Security considerations:** Strictly verify HTTPS origin before offering autofill; isolate unlocked state inside extension service worker / memory with idle lock.
- **Testing approach:** Playwright end-to-end tests against mock login pages + phishing subdomain rejection tests.
- **Estimated complexity:** **High**

### D3. Automated E2E Regression Suite & External Security Audit
- **Why it matters:** Mandatory before inviting external commercial users.
- **Dependencies:** Playwright / Cypress test runner configured with local Auth + Firestore emulators; external penetration tester review.
- **Implementation approach:** Automate end-to-end login, Google auth mock/emulator flows, vault CRUD, auto-lock clocks, backup restore, and third-party dependency vulnerability scanning.
- **Security considerations:** Run against Firebase Emulators only in CI; never run automated test suites with real user credentials in Git.
- **Testing approach:** CI workflow running `tsc`, `lint`, `build`, `test:unit`, `test:rules`, and Playwright E2E on every PR.
- **Estimated complexity:** **Medium**

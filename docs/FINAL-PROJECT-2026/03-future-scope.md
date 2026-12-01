# 03 — Future Scope & Clear Feature Boundary

**Important:** None of the items below are implemented in SecurePass V2 today. All current code marks incomplete items transparently (`Prerequisite Pending` / `Coming Soon`) rather than simulating them.

---

## 1. Real TOTP Two-Factor Authentication (RFC 6238)
- **What it is:** Enrollment of authenticator apps (Google Authenticator, Microsoft Authenticator, Authy) via QR code and 6-digit TOTP challenges at sign-in using official `TotpMultiFactorGenerator`.
- **Current status:** **Blocked** on Firebase project `pass-c6c3a` (`Billing Enabled: No`), because Firebase requires Identity Platform activation before enabling `TOTP`.

## 2. Trusted Server-Side Session Revocation
- **What it is:** Backend endpoint / Firebase Cloud Function using **Firebase Admin SDK** (`admin.auth().revokeRefreshTokens(uid)`) to power a true **"Sign Out All Devices"** action and handle lost/stolen device compromises remotely.
- **Current limitation solved:** Currently `Logout This Device` clears only the local browser and sibling tabs via `localStorage` `storage` events.

## 3. Active Device & Session Management Dashboard
- **What it is:** Firestore-tracked device metadata log (`lastSeenAt`, browser family, approximate session ID) paired with per-session token invalidation.

## 4. Account-Security Alerts
- **What it is:** Automated email/in-app alerts triggered on new sign-in providers, failed login bursts, password resets, or new backup exports via Cloud Functions.

## 5. Offline Recovery-Key Mechanism
- **What it is:** One-time high-entropy **Emergency Recovery Key** (e.g., `SPK-...` printed kit) wrapping a secondary copy of the vault DEK so forgetting the Master Passphrase does not automatically mean total lockout when cloud access exists.

## 6. Password Breach Detection (HIBP k-Anonymity)
- **What it is:** Checking only the first 5 hex characters of a SHA-1 password digest against Have I Been Pwned (`/range/{prefix}`) inside the browser, flagging compromised credentials without ever transmitting plaintext passwords or full hashes.

## 7. Advanced Password Health & Reuse Audit
- **What it is:** In-memory analysis across unlocked items flagging weak `zxcvbn` entropy scores, reused passwords across multiple domains, and aged passwords.

## 8. Master Passphrase Rotation & Automated Disaster Recovery
- **What it is:** Authenticated `"Change Master Passphrase"` flow re-wrapping the existing DEK with a newly derived KEK (no need to re-encrypt every credential), plus scheduled reminders/Cloud Storage disaster snapshots.

## 9. Browser Extension (Manifest V3 Autofill)
- **What it is:** Origin-verified Chrome/Edge extension binding domains (`https://github.com`) strictly before filling credentials, preventing phishing domain lookalikes and reducing clipboard exposure.

## 10. Dedicated Mobile Application
- **What it is:** React Native / Flutter mobile companion sharing the exact `vaultCrypto.ts` v2 envelope format (`PBKDF2-SHA-256` + `AES-256-GCM`) with biometric OS keystore unlock (FaceID / Android Keystore).

## 11. Independent Security Audit & Hardening
- **What it is:** Strict `Content-Security-Policy` headers, Firebase App Check (reCAPTCHA Enterprise/Play Integrity), automated Playwright E2E regression tests, and formal external penetration testing prior to public release.

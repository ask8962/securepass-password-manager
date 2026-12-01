# 02. Implemented Features & Verification Matrix

This document records every feature actually implemented in SecurePass V2 alongside its real verification status, without exaggerating unverified or blocked items.

---

## Summary Matrix

| Area | Feature | Key Files | Status |
| :--- | :--- | :--- | :--- |
| **Public UI** | Minimal white homepage (`SecurePass`, `Features`, `Sign In`, `Get Started`), Hero CTAs, About card | `src/app/page.tsx`, `src/components/Header.tsx`, `src/components/Footer.tsx` | **Implemented & Build-Verified** |
| **Email/Password Auth** | Registration, sign-in, displayName save, email verification trigger, password reset email (with Master Passphrase warning) | `src/app/register/page.tsx`, `src/app/login/page.tsx`, `src/context/AuthContext.tsx`, `src/lib/authValidation.ts` | **Implemented & Manually Tested** *(reset/verify email delivery uses Firebase mail service)* |
| **Google Sign-In** | Official `GoogleAuthProvider` + `signInWithPopup`, verified-only `linkWithPopup`, subtle `"or continue with"` button, conflict protection | `src/components/GoogleSignInButton.tsx`, `src/context/AuthContext.tsx`, `src/lib/authValidation.ts`, `src/app/dashboard/settings/page.tsx` | **Code-Implemented & Unit/Build-Tested; Live Popup Verification Pending** *(see Doc `09`)* |
| **Client-Side Cryptography** | 256-bit DEK + 600,000-round `PBKDF2-SHA256` KEK wrapping, `AES-256-GCM`, unique 96-bit IV, UID/itemId AAD binding | `src/lib/vaultCrypto.ts` | **Implemented, Unit-Tested & Manually Verified** |
| **Vault Gate & Memory Hygiene** | Separate Master Passphrase setup (`Create Your Vault`), Unlock screen, F5 re-lock, synchronous wipe on lock/logout/UID change | `src/context/VaultContext.tsx`, `src/components/VaultGate.tsx` | **Implemented & Manually Verified** |
| **Encrypted Cloud Vault** | Add, search/filter, view masked/reveal, one-click copy, edit (fresh IV), delete with confirmation in Cloud Firestore | `src/lib/vaultService.ts`, `src/app/dashboard/vault/page.tsx`, `src/components/CredentialList.tsx`, `src/components/CredentialModal.tsx`, `src/components/DeleteConfirmModal.tsx` | **Implemented & Manually Verified** |
| **Firestore Security Rules** | Deny-by-default rules, `isOwner(userId)`, schema/plaintext rejection (`hasOnly`), immutable `createdAt`, delete-protected metadata | `firestore.rules`, `firebase.json` | **Deployed Live & Verified (4/4 Emulator Rules Tests + Manual Cross-User Test)** |
| **Session & Auto-Lock** | Configurable 60s vault auto-lock, 120s idle logout, 15s warning countdown modal, 900s hard cap, `Date.now()` wakeup/multi-tab sync | `src/lib/sessionConfig.ts`, `src/context/SessionContext.tsx`, `src/components/SessionWarningModal.tsx`, `src/app/dashboard/settings/page.tsx` | **Implemented, Unit-Tested & Manually Verified (60s/120s confirmed)** |
| **Password Generator** | `crypto.getRandomValues()` CSPRNG, rejection sampling (`getUnbiasedRandomInt`), Fisher-Yates shuffle, ambiguous filter (`0O1lI`), strength meter | `src/lib/passwordGenerator.ts`, `src/app/generator/PasswordGeneratorClient.tsx`, `src/app/generator/page.tsx` | **Implemented & Unit-Tested** |
| **Security Center** | Live vault/session countdowns, `"Logout This Device"` honesty notice, email verification card, backup export & restore, threat guidance | `src/app/dashboard/security/page.tsx` | **Implemented & Manually Verified** |
| **Encrypted Backup & Restore** | `securepass-backup` v2 JSON (`PBKDF2 600k` + backup DEK + `AES-256-GCM`), 5 MB check, GCM tag check, non-destructive duplicate skip | `src/lib/vaultBackup.ts`, `src/app/dashboard/security/page.tsx`, `src/context/VaultContext.tsx` | **Implemented, Unit-Tested & Manually Verified** |
| **Encryption Lab** | Interactive step-by-step live demo inspecting Salt, KDF, IV, DEK wrap, and AES-GCM ciphertext outside main vault UI | `src/app/dashboard/crypto-demo/page.tsx` | **Implemented & Build-Verified** |
| **TOTP 2FA (MFA)** | Server-verified `TotpMultiFactorGenerator` second factor | `src/app/dashboard/security/page.tsx`, `docs/FINAL-PROJECT-2026/09-google-login-and-mfa.md` | **Blocked (`Prerequisite Pending` — requires Firebase Identity Platform upgrade)** |

---

## Detail Highlights by Area

### 1. Authentication & Route Protection
- Public routes: `/`, `/login`, `/register`, `/generator`.
- Protected routes wrapped in `src/components/DashboardShell.tsx`: `/dashboard`, `/dashboard/vault`, `/dashboard/security`, `/dashboard/settings`, `/dashboard/crypto-demo`.
- Unauthenticated visitors to protected routes are redirected cleanly to `/login`, while actual Firestore data remains server-protected by `firestore.rules` even if UI routes are bypassed.

### 2. Zero-Knowledge Vault Separation
- Email/Password and Google Sign-In both run exclusively through `AuthContext`.
- Regardless of sign-in provider, `VaultContext` **never** derives a vault key from OAuth tokens or email addresses and **never** unlocks credentials automatically after login.
- Refreshing the page clears React RAM (`vaultKeyRef` + decrypted items), returning cleanly to **Unlock Your Vault**.

### 3. Honest Feature Discipline
- Mock security percentages, fake 6-digit frontend OTP modals, and plaintext local storage caching were explicitly excluded.
- Items dependent on external backend or Identity Platform billing infrastructure (such as remote cross-device token revocation and live TOTP MFA) are clearly labeled planned or blocked in both code and documentation.

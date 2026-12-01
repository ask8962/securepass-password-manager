# 09. Google Sign-In Integration & Two-Factor Authentication Status

This document explains how Google Sign-In works in SecurePass V2, why it remains strictly separated from vault encryption and TOTP MFA, exact Firebase Console requirements, and the honest verification status of both features.

---

## 1. Google Sign-In Implementation (Firebase Modular SDK)

SecurePass V2 implements Google Authentication strictly through the official Firebase Web SDK inside [`src/context/AuthContext.tsx`](../../src/context/AuthContext.tsx), without creating a custom OAuth server or separate user table:

- **Provider & APIs Used:** `GoogleAuthProvider`, `signInWithPopup`, and verified-only `linkWithPopup` imported from `firebase/auth`.
- **Least-Privilege Scopes:** Only default Firebase authentication identity scopes are requested (`new GoogleAuthProvider()` with `prompt: "select_account"`). No Gmail, Drive, or Contacts scopes are requested, and raw OAuth access tokens are never extracted, stored, or logged.
- **UI Placement (`/login` & `/register`):** [`src/components/GoogleSignInButton.tsx`](../../src/components/GoogleSignInButton.tsx) renders an accessible `"or continue with"` hairline separator and `"Continue with Google"` button directly below the Email/Password form (hidden during the password-reset view on `/login`).
- **Error Logging Hygiene:** Both `/login` and `/register` log only Firebase error codes in catch blocks (never raw Firebase `error.customData` objects).

---

## 2. Authentication Flow & Zero-Knowledge Separation

```mermaid
flowchart TD
  U["User Clicks Continue with Google"] --> POP["Firebase signInWithPopup(auth, GoogleAuthProvider)"]
  POP --> AUTH["AuthContext receives authenticated Firebase user.uid"]
  AUTH --> REDIR["Redirect to /dashboard"]
  REDIR --> CHECK{"Does users/{uid}/vaultMetadata/config exist?"}
  CHECK -->|No| CREATE["Show Create Your Vault (User creates NEW Master Passphrase)"]
  CHECK -->|Yes| LOCKED["Show Unlock Your Vault (User enters EXISTING Master Passphrase)"]
  CREATE --> UNLOCKED["256-bit DEK unwrapped in browser RAM only"]
  LOCKED --> UNLOCKED
```

### Critical Security Rules Preserved
1. **Google Login ≠ Vault Unlock:** Signing in with Google only proves account ownership (`user.uid`) to Firebase Authentication and Firestore rules. It **never** decrypts or automatically unlocks the vault.
2. **Google Login ≠ Two-Factor Authentication:** Google Sign-In is an alternate **first-factor** login method, not TOTP 2FA. Security Center explicitly notes this distinction in [`src/app/dashboard/security/page.tsx`](../../src/app/dashboard/security/page.tsx).
3. **No Automatic Vault Merging by Email:** Separate Firebase UIDs are strictly isolated. If an account already exists with Email/Password and someone signs in with another credential (`auth/account-exists-with-different-credential` or `auth/credential-already-in-use`), [`src/lib/authValidation.ts`](../../src/lib/authValidation.ts) shows an explicit error and **never** merges separate encrypted vaults automatically.
4. **Verified-Only Account Linking:** In [`src/app/dashboard/settings/page.tsx`](../../src/app/dashboard/settings/page.tsx), signed-in users may optionally link Google Sign-In to their *same existing UID* via `linkGoogleAccount()`, **only if `user.emailVerified === true`** so unverified accounts cannot link third-party credentials safely.

---

## 3. Error Cases Handled Cleanly (`src/lib/authValidation.ts`)

| Firebase Error Code | User-Facing Handling |
| :--- | :--- |
| `auth/popup-closed-by-user` | Clear cancellation message without crashing state |
| `auth/cancelled-popup-request` | Advises retrying clean popup attempt |
| `auth/popup-blocked` | Instructs user to allow browser popups |
| `auth/unauthorized-domain` | Guides admin to add domain in Firebase Authorized Domains |
| `auth/operation-not-allowed` | Explains Google Sign-In must be enabled in Firebase Console |
| `auth/account-exists-with-different-credential` | Advises signing in via original method; explicitly blocks vault merging |
| `auth/credential-already-in-use` | Explains the Google account belongs to a different UID |
| `auth/provider-already-linked` | Confirms Google Sign-In is already linked |
| `auth/web-storage-unsupported` | Guides enabling browser cookies/storage |

All 9 Google Sign-In mappings plus existing validation rules are verified by automated unit tests in [`tests/authValidation.test.ts`](../../tests/authValidation.test.ts).

---

## 4. Required Firebase Console Setup (`pass-c6c3a`)

Firebase MCP does not expose tools to read or toggle Authentication providers remotely, and project billing/Console settings are never altered automatically. Before using Google Sign-In live, verify these steps in **Firebase Console → Project `pass-c6c3a`**:

1. Open **Authentication → Sign-in method**.
2. Click **Google** (or **Add new provider → Google**).
3. Toggle **Enable** to ON.
4. Set a **Project support email**.
5. Click **Save**.
6. Open **Authentication → Settings → Authorized domains** and verify `localhost` is listed for local development (plus your final hosted HTTPS domain if deployed).

---

## 5. Honest Verification Status (Google Sign-In)

| Aspect | Status | Details |
| :--- | :--- | :--- |
| **SDK & UI Code (`AuthContext`, `GoogleSignInButton`, `/login`, `/register`, `/settings`)** | **Implemented** | Uses official modular `GoogleAuthProvider` + `signInWithPopup` + verified-only `linkWithPopup` |
| **Static TypeScript, ESLint & Next.js Build** | **Verified Passing** | All routes build cleanly after Google Sign-In integration |
| **Unit Tests (`tests/authValidation.test.ts`)** | **Verified Passing** | Tests all Google error mappings and input bounds |
| **SSR HTML Rendering Verification** | **Verified** | `/login` and `/register` render `"or continue with"` and `"Continue with Google"` cleanly |
| **Live Google OAuth Popup on `pass-c6c3a`** | **Pending Owner Verification** | Live Chrome automation could not attach (`chrome_devtools` `DevToolsActivePort` not active on host), and interactive Google account sign-in + Console Google provider toggle require the project owner's interactive session |

> Because live Google popup sign-in could not be completed interactively in automation, `feature/securepass-v2` is **not merged into `main`** yet until the project owner verifies the Console toggle and live popup flow directly.

---

## 6. Two-Factor Authentication (TOTP MFA) — Blocked Status

- **Requirement:** Genuine Firebase TOTP MFA (`TotpMultiFactorGenerator` + `multiFactor(user)`) requires upgrading Firebase project `pass-c6c3a` to **Firebase Authentication with Identity Platform** (`Billing Enabled: No` currently blocks this upgrade).
- **Engineering Decision:** SecurePass **never** implements fake JavaScript/localStorage OTP popups or stores TOTP secrets inside client-readable Firestore documents.
- **UI Honesty:** Both homepage card badge (**"Coming Soon"**) and Security Center (**"Prerequisite Pending"**) disclose this exact status truthfully.
- **Prerequisite Already Ready:** Firebase `sendEmailVerification` and `user.emailVerified` inspection are already implemented in Security Center (`src/app/dashboard/security/page.tsx`) because Firebase MFA enrollment requires verified emails.

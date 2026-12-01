# SecurePass — Zero-Knowledge Encrypted Password Manager

**SecurePass** is a full-stack web password manager built with Next.js, TypeScript, Firebase Authentication, Cloud Firestore, and the browser Web Crypto API. Credentials are encrypted client-side with `AES-256-GCM` before leaving the browser, protected by a separate Vault Master Passphrase (`PBKDF2-HMAC-SHA256`, `600,000` iterations) and strict per-UID Firestore Security Rules.

**Academic Context:** B.Tech CSE Final Year Project · **Group G195** · **GLA University, Mathura**  
**Repository:** https://github.com/ask8962/securepass-password-manager · **Active Branch:** `feature/securepass-v2`

---

## Implemented vs Planned Features

### Implemented Features
- **Clean Light-Mode UI:** Minimal `#FAFAFA` / `#FFFFFF` responsive design across homepage (`/`), auth pages (`/login`, `/register`), public password generator (`/generator`), and dashboard views (`/dashboard`, `/dashboard/vault`, `/dashboard/security`, `/dashboard/settings`, `/dashboard/crypto-demo`).
- **Firebase Authentication:** Email/Password registration & sign-in, `displayName` persistence, verification email flow (`sendEmailVerification`), login password reset (`sendPasswordResetEmail`), and `onAuthStateChanged` session cleanup.
- **Google Sign-In Integration (Live Browser Pending):** Official Firebase `GoogleAuthProvider` + `signInWithPopup` on `/login` and `/register`, plus verified-only `linkWithPopup` in Settings. Google login never bypasses or auto-unlocks the vault. *(Code & unit/SSR tested; live Chrome OAuth test against `pass-c6c3a` awaits owner Console check & browser testing.)*
- **Zero-Knowledge Encrypted Vault:** 256-bit random Data Encryption Key (DEK) wrapped by a Master Passphrase-derived Key Encryption Key (KEK) using `PBKDF2-SHA256` (`600,000` rounds, `128-bit` salt) and `AES-256-GCM` with fresh `96-bit` nonces and UID/itemId AAD binding.
- **Full Credential CRUD:** Add, search, masked view/reveal, one-click copy, edit (fresh IV), and delete (confirmation modal) stored strictly as ciphertext in Cloud Firestore.
- **Session & Auto-Lock Controls:** Wall-clock (`Date.now()`) tracking with `60s` vault inactivity auto-lock, `120s` idle logout preceded by a `15s` countdown modal, `900s` absolute session cap, sleep/wakeup checks, and same-browser multi-tab logout sync.
- **Cryptographic Password Generator:** Uses `crypto.getRandomValues()` with rejection sampling (no modulo bias), Fisher-Yates shuffle, ambiguous character exclusion (`0O1lI`), and heuristic strength meter.
- **Encrypted Backup & Restore:** Exports/imports `securepass-backup` v2 JSON encrypted with an independent passphrase and non-destructive duplicate handling.
- **Encryption Lab:** Interactive step-by-step visualization (`/dashboard/crypto-demo`) separated cleanly from the daily password vault.

### Planned or Blocked Features
- **Real TOTP Two-Factor Authentication (Blocked):** Official Firebase TOTP MFA (`TotpMultiFactorGenerator`) requires upgrading project `pass-c6c3a` to Firebase Authentication with Identity Platform (`Billing Enabled: No`). Security Center honestly shows **"Prerequisite Pending"** instead of fake frontend OTPs.
- **Future Additions:** Remote cross-device refresh-token revocation (requires trusted Admin SDK backend), Master Passphrase rotation UI, password breach checking (HIBP k-anonymity), and browser autofill extension (see [`docs/FINAL-PROJECT-2026/16-future-implementation-roadmap.md`](docs/FINAL-PROJECT-2026/16-future-implementation-roadmap.md)).

---

## Interface & Visual Verification Summary

Because no binary UI screenshots are checked into this repository yet, actual verified routes follow a consistent minimal white design (`#FAFAFA` canvas, `#FFFFFF` cards, subtle `#2563EB` accents, `1px solid #E5E7EB` borders, Lucide icons):

- **`/` (Homepage):** Clean header (`SecurePass`, `Features`, `Sign In`, `Get Started`), centered hero, 3 feature cards (Vault `Available`, Two-Factor Authentication `Coming Soon`, Generator `Available`), and GitHub attribution footer.
- **`/login` & `/register`:** Card-centered Email/Password form with inline validation, `"or continue with"` hairline separator, and `"Continue with Google"` button underneath.
- **`/dashboard/*` (Protected App):** Left navigation sidebar (`Dashboard`, `My Passwords`, `Password Generator`, `Security Center`, `Settings`, `Encryption Lab`) guarded by `VaultGate` (`Create Your Vault` or `Unlock Your Vault`).

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Framework & Language** | Next.js `16.4.6` (App Router), React `19.3.0`, TypeScript `^5` |
| **Styling & Icons** | Tailwind CSS `4.3.3`, Lucide React `^1.78.0` |
| **Authentication** | Firebase Web SDK `^13.4.0` (Email/Password, Google Auth Provider) |
| **Database & Access Control** | Cloud Firestore, declarative `firestore.rules` |
| **Cryptography** | Browser native W3C Web Crypto API (`PBKDF2-SHA256`, `AES-256-GCM`, `CSPRNG`) |
| **Testing** | Node native test runner (`--experimental-strip-types`), Firebase Firestore Emulator |

---

## Architecture Overview

1. **Presentation Layer (`src/app/`, `src/components/`):** App Router pages, minimal UI cards, modals, and `DashboardShell` route guards.
2. **State & Security Boundaries (`src/context/`):**
   - `AuthContext`: Firebase user identity (`onAuthStateChanged`), Google OAuth actions, synchronous UID-switch cleanup registry.
   - `VaultContext`: Volatile in-RAM decrypted credentials and non-extractable `CryptoKey` handle (wiped immediately on `F5`, lock, or logout).
   - `SessionContext`: Wall-clock timer evaluator and `localStorage` multi-tab logout sync.
3. **Cryptography & Persistence (`src/lib/`):** `vaultCrypto.ts` (DEK/KEK wrapping, item encryption), `vaultBackup.ts` (portable v2 JSON), `passwordGenerator.ts`, `sessionConfig.ts`, and `vaultService.ts`.
4. **Cloud Infrastructure:** Firebase Auth issues signed tokens; Cloud Firestore stores only ciphertexts under `users/{uid}/vaultMetadata/config` and `users/{uid}/vaultItems/{itemId}` enforced by `firestore.rules`.

See [`docs/FINAL-PROJECT-2026/04-system-architecture.md`](docs/FINAL-PROJECT-2026/04-system-architecture.md) for system diagrams and trust boundaries.

---

## Local Installation

```bash
# 1. Clone the repository and switch to the V2 branch
git clone https://github.com/ask8962/securepass-password-manager.git
cd securepass-password-manager
git checkout feature/securepass-v2

# 2. Install dependencies
npm install

# 3. Create your local environment file
cp .env.example .env.local
# Fill in your NEXT_PUBLIC_FIREBASE_* values inside .env.local

# 4. Run development server (Web Crypto requires localhost or HTTPS)
npm run dev
```

Open `http://localhost:3000`.

---

## Firebase Setup & Environment Variables

### Required Environment Variables (`.env.example`)
Create `.env.local` using these keys (never commit `.env.local` or secret service-account files):

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`
- `NEXT_PUBLIC_IDLE_LOGOUT_SECONDS` (default `120`)
- `NEXT_PUBLIC_MAX_SESSION_SECONDS` (default `900`)
- `NEXT_PUBLIC_VAULT_AUTOLOCK_SECONDS` (default `60`)
- `NEXT_PUBLIC_SESSION_WARNING_SECONDS` (default `15`)

> **Public vs Private Note:** `NEXT_PUBLIC_FIREBASE_*` keys identify your Firebase client app publicly to browsers; security is enforced by Firebase Auth ID tokens and server-side `firestore.rules`, never client key secrecy. Firebase Admin private keys are not part of this repository.

### Firebase Console Steps (`pass-c6c3a`)
1. **Authentication → Sign-in method:** Enable **Email/Password**, and enable **Google** (select a support email and click **Save**).
2. **Authentication → Settings → Authorized domains:** Confirm `localhost` (plus your production domain if hosted).
3. **Firestore Database:** Provision Firestore and deploy [`firestore.rules`](firestore.rules):
   ```bash
   firebase deploy --only firestore:rules
   ```

---

## Firestore Security Rules & Session Defaults

- **Ownership Isolation:** `firestore.rules` permits reads/writes strictly when `request.auth != null && request.auth.uid == userId` and denies all unmatched paths (`if false`).
- **Schema Integrity:** Rejects plaintext credential fields via strict `hasOnly(...)` key lists, bounds PBKDF2 iterations (`100,000–5,000,000`) and ciphertext lengths (`<= 32768`), preserves immutable `createdAt`, and blocks deleting `vaultMetadata/config`.
- **Session Defaults:** `60s` vault lock (`vaultAutoLockSeconds`), `120s` idle logout (`idleLogoutSeconds`), `15s` warning banner (`warningSeconds`), `900s` absolute session cap (`maxSessionSeconds`), validated safely in [`src/lib/sessionConfig.ts`](src/lib/sessionConfig.ts).

---

## Verification & Test Commands

```bash
# TypeScript static type checking
npx tsc --noEmit

# ESLint checks
npm run lint

# Production bundle verification
npm run build

# Automated unit tests (Auth validation, Crypto, Session, Generator, Backup)
npm run test:unit

# Firestore Security Rules verification via Firebase Emulator Suite
npm run test:rules
```

---

## Security Limitations & Recovery Reality

- **Forgotten Master Passphrase:** Cannot be recovered by admins or `"Forgot password?"` (which only resets Firebase login). Keep an off-device encrypted JSON backup remembered by passphrase.
- **Unlocked Device Theft / Local Malware:** Browser encryption protects stored cloud data, not keyloggers, malicious extensions, or snatched unlocked RAM screens. Always lock OS screens and keep extensions clean.
- **Single-Browser Sign-Out:** Frontend `"Logout This Device"` signs out the active browser profile only; remote refresh-token revocation requires an Admin SDK backend.
- **Two-Factor Authentication:** Native Firebase TOTP MFA remains blocked pending Identity Platform billing review.

---

## Documentation Suite (`docs/FINAL-PROJECT-2026/`)

Full technical, viva, security-threat, presentation, and testing documentation lives in [`docs/FINAL-PROJECT-2026/README.md`](docs/FINAL-PROJECT-2026/README.md) (`01` through `16`, including a 53-question bilingual viva guide, 5-member presentation scripts, and demo playbook).

---

## Team Details — Group G195 (GLA University, Mathura)

| Member | Focus Area |
| :--- | :--- |
| **Anukalp Gupta** | Architecture, cryptography integration, Firestore rules, V2 build & documentation |
| **Ayushmaan Gupta** | Cryptographic Password Generator enhancements & validation |
| **Utpal Kumar** | Encryption documentation, backup testing & verification |
| **Nishant Singh** | Homepage & authentication UI structure and review |
| **Dileep Bhardwaj** | Authentication flow & manual testing verification |

*(See [`docs/FINAL-PROJECT-2026/14-five-member-presentation.md`](docs/FINAL-PROJECT-2026/14-five-member-presentation.md) for verified Git history and viva breakdown.)*

---

## Contributing

1. Work on a feature branch rather than committing directly to `main`.
2. Never commit `.env.local`, service-account JSON keys, or test user passphrases.
3. Run `npx tsc --noEmit`, `npm run lint`, `npm run build`, `npm run test:unit`, and `npm run test:rules` before opening a Pull Request.

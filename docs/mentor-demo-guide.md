# SecurePass — Mentor Demonstration Guide (Week 1 / Current Prototype)

**Project:** SecurePass — Secure Password Manager with Two-Factor Authentication (2FA)  
**Group:** G195 · B.Tech CSE Final Year Project · GLA University, Mathura  
**Prepared By:** Utpal Kumar (Documentation, Testing & Mentor Demonstration)  
**Purpose:** A practical, honest guide for all 5 team members to demonstrate the currently implemented Week 1 / Phase 1 prototype to the mentor and answer evaluation questions accurately.

---

## 1. Pre-Demo Setup Checklist (2 Minutes Before Mentor Review)

1. Open terminal in the project root folder and start the development server:
   ```bash
   npm run dev
   ```
2. Open Google Chrome or Microsoft Edge at:
   ```text
   http://localhost:3000
   ```
   > **Important:** Always use `http://localhost:3000` (not a raw LAN IP), because the browser's `window.crypto.subtle` Web Crypto API requires a Secure Context (`localhost` or `https://`).
3. **Check `.env.local` status beforehand:**
   - **If `.env.local` is configured:** You can demonstrate live Firebase registration, login, session persistence on refresh, and `/dashboard` route protection.
   - **If `.env.local` is NOT configured (offline / Guest Demo Mode):** The app still runs safely without crashing. `/login` and `/register` display a clear Firebase setup notice, while `/dashboard` (Local Encryption Demo) and `/generator` work 100% locally in the browser.
4. Keep browser zoom at `100%` and keep `docs/testing-checklist-week01.md` ready for reference.

---

## 2. Team Role Distribution During the Demo

Each member of Group G195 presents their assigned area in sequence (~5–6 minutes total):

| Order | Team Member | Module / Responsibility | What to Demonstrate |
|---:|---|---|---|
| **1** | **Anukalp Gupta** | Architecture & Integration | Project goal, tech stack (`Next.js 16.4.6`, `React 19.3.0`, `TypeScript`, `Tailwind CSS 4.3.3`, `Firebase ^13.4.0`, W3C Web Crypto API), Zero-Knowledge client-side encryption concept, and phase-wise roadmap. |
| **2** | **Nishant Singh** | Landing Page (`/`) & UI | Minimal light-theme UI, Hero buttons (**Get Started**, **Try Password Generator**), 3 feature cards (clearly showing **Available** vs **Coming Soon** badges), and mobile responsiveness via DevTools (`F12`). |
| **3** | **Dileep Bhardwaj** | Authentication (`/login`, `/register`) | Client-side validation (`src/lib/authValidation.ts`: required fields, email format, 6-char login min / 8-char register min, confirm password match), password eye toggle, and Firebase Auth (or safe configuration fallback notice). |
| **4** | **Ayushmaan Gupta** | Password Generator (`/generator`) | CSPRNG generation using `window.crypto.getRandomValues()`, length slider (`4–128`), character toggles, empty-selection error guard, **Exclude ambiguous characters** (`0, O, 1, l, I`), 7-rule strength meter, and **Copy** button. |
| **5** | **Utpal Kumar** | Testing, Docs & Local Encryption Demo (`/dashboard`) | Manual testing summary (`15/15` verified checks in `docs/testing-checklist-week01.md`) + live `/dashboard` Local Encryption Demo (`PBKDF2-SHA-256` 100,000 iterations + `AES-256-GCM`, Salt/IV/Ciphertext generation, valid decryption, and `"Authentication Tag Rejected"` on wrong passphrase). |

---

## 3. Step-by-Step Live Demo Flow

### Step 1: Homepage Overview (`/`) — *Anukalp + Nishant*
1. Open `http://localhost:3000`.
2. Show the clean layout and point out the 3 feature cards:
   - **Secure Password Vault** — marked `Coming Soon`
   - **Two-Factor Authentication** — marked `Coming Soon`
   - **Password Generator** — marked `Available`
3. Toggle mobile view (`F12` → Device Toolbar) to prove responsive design.

### Step 2: Authentication & Validation (`/login` and `/register`) — *Dileep*
1. Navigate to `/login` and submit an empty form → show inline error messages.
2. Enter an invalid email (`abc`) and short password (`123`) → show validation messages.
3. Click **Create an account** (`/register`) → test mismatched passwords to show `"Passwords do not match."`.
4. Explain Firebase behavior honestly:
   - With `.env.local`: creates Firebase user, saves `displayName` via `updateProfile()`, and redirects to `/dashboard` (protected via `AuthContext`).
   - Without `.env.local`: shows an informative warning box instead of crashing.

### Step 3: Cryptographic Password Generator (`/generator`) — *Ayushmaan*
1. Open `/generator` (from Homepage or Dashboard).
2. Show that a fresh password is generated immediately on the client using `window.crypto.getRandomValues()` (not `Math.random()`).
3. Move the length slider (test `4`, `16`, or `128`) and toggle **Exclude ambiguous characters** (`0, O, 1, l, I`).
4. Uncheck all 4 character checkboxes briefly to show the validation guard: `"Please select at least one character type."`
5. Re-enable options, click **Copy**, and show the `"Copied"` confirmation + strength bar (`Weak` / `Fair` / `Good` / `Strong`).

### Step 4: Local Encryption Demonstration (`/dashboard`) & Testing Report — *Utpal*
1. Open `/dashboard` (note `"Guest / Demo Mode"` when `.env.local` is absent, and `"Soon"` badges on Security/Settings).
2. In **Local Encryption Demonstration**:
   - Keep or enter a sample password and master passphrase (e.g., `MasterDemoKey2026!`).
   - Click **Encrypt with AES-256-GCM**.
   - Show the generated **PBKDF2 Salt (128-bit)**, **AES-GCM Random IV (96-bit)**, and **Ciphertext**.
3. Test **Decryption**:
   - First enter the **correct** passphrase → show that the original plaintext password is restored.
   - Then enter a **wrong** passphrase → show `"Authentication Tag Rejected"` to prove AES-GCM integrity verification.
4. Briefly summarize manual verification from `docs/testing-checklist-week01.md` (`15/15` manual browser test cases passed in local testing).

---

## 4. Honest Scope Guide (What Is Done vs. What Is Planned)

Always keep explanations factual so mentor expectations stay aligned with the codebase:

| Feature / Area | Current Status | What to Tell the Mentor |
|---|---|---|
| Landing, Login, Register, Dashboard, Generator UI | **Implemented** | All 5 routes are built with Next.js App Router, React, and Tailwind CSS. |
| Form Validation & Firebase Auth Code | **Implemented** | Validation works in `src/lib/authValidation.ts`; Firebase Email/Password + `updateProfile` runs when `.env.local` is configured, and falls back gracefully when absent. |
| CSPRNG Password Generator | **Implemented** | Uses `window.crypto.getRandomValues()` with length `4–128`, ambiguous-character filtering, and 7-rule strength scoring. |
| Local AES-256-GCM Encryption Demo | **Implemented (In-Memory)** | Uses `PBKDF2-SHA-256` (100,000 iterations) + `AES-256-GCM` in browser RAM only (`src/lib/crypto.ts`). |
| Cloud Firestore Encrypted Vault CRUD | **Planned (Phase 2)** | Not connected yet; encrypted data is not saved to a database yet. |
| TOTP Two-Factor Authentication (2FA) | **Planned (Phase 3)** | Marked `"Coming Soon"` / `"Soon"` in the UI; planned for upcoming weeks. |
| Python FastAPI Backend & Automated Tests | **Planned (Phase 4)** | Proposed in synopsis / future phase; current checks use `tsc`, `eslint`, `next build`, and manual testing. |

---

## 5. Quick Answers to Common Mentor Questions

- **Q: Why does encryption run in the browser instead of a backend server?**  
  **A:** For Zero-Knowledge security — the user's master passphrase and plaintext passwords stay inside the browser (`window.crypto.subtle`), so only encrypted ciphertext would ever be sent to storage in Phase 2.
- **Q: Why are passwords not saved after refreshing `/dashboard`?**  
  **A:** Currently `/dashboard` runs an in-memory (RAM) encryption demonstration for Week 1 / Phase 1. Persistent encrypted vault storage in Cloud Firestore is planned for Phase 2.
- **Q: How did you verify that the current prototype works?**  
  **A:** We performed 15 manual browser test cases across all 5 routes (documented in `docs/testing-checklist-week01.md`), covering page rendering, responsiveness, form validation, local encryption/decryption, and password generator edge cases.
- **Q: Is `Math.random()` used in the password generator?**  
  **A:** No. We use the browser's cryptographically secure `window.crypto.getRandomValues()` API (`src/app/generator/PasswordGeneratorClient.tsx`).

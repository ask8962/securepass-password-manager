# SecurePass — Week 1 Manual Testing Checklist

**Project:** SecurePass — Secure Password Manager with Two-Factor Authentication (2FA)  
**Group:** G195 · GLA University, Mathura  
**Tester:** Utpal Kumar (Documentation, Testing & Mentor Demonstration)  
**Test Date:** December 1, 2026  
**Application URL:** `http://localhost:3000` (`npm run dev`)  
**Configuration Mode During Testing:** Local dev server without `.env.local` (Guest / Demo Mode + Firebase configuration fallback)

---

## 1. Testing Summary

| Metric | Count |
|---|---:|
| Total Manual Test Cases Executed | 15 |
| Passed | 15 |
| Failed | 0 |
| Blocked / Not Executed | 0 |

> **Scope Note:** This checklist records **only** the manual browser tests actually executed by Utpal Kumar on December 1, 2026. Features not configured or not yet implemented in this prototype (listed in Section 3) were **not** marked as passed.

---

## 2. Executed Manual Test Cases

### A. Homepage (`/`)

| Test ID | Test Case | Steps Performed | Expected Result | Observed Result | Status |
|---|---|---|---|---|---|
| **TC-01** | Homepage load & UI elements | Opened `http://localhost:3000` in browser | Page loads cleanly without errors; **"Get Started"** and **"Try Password Generator"** buttons are visible | Page loaded cleanly with both CTA buttons visible | **Pass** |
| **TC-02** | Homepage navigation links | Clicked **"Get Started"** and **"Try Password Generator"** / **"Use generator"** | Navigates to `/register` and `/generator` respectively | Both links navigated to the expected routes | **Pass** |
| **TC-03** | Mobile responsive layout | Opened browser DevTools (`F12`) and enabled mobile device toolbar | Layout fits mobile viewport without text clipping or horizontal overflow | Page adapted cleanly to mobile screen size | **Pass** |

### B. Login Page (`/login`)

| Test ID | Test Case | Steps Performed | Expected Result | Observed Result | Status |
|---|---|---|---|---|---|
| **TC-04** | Empty form validation | Submitted login form with blank email and password fields | Inline required-field validation errors displayed for email and password | Validation error messages appeared below inputs | **Pass** |
| **TC-05** | Invalid email & short password | Entered invalid email (`abc`) and password shorter than 6 characters (`123`), then submitted | Email format error and minimum password length error displayed | Appropriate validation error messages appeared | **Pass** |
| **TC-06** | Password toggle & Firebase fallback notice | Clicked show/hide password eye icon; entered valid-format email + 6+ char password and submitted without `.env.local` | Password visibility toggles; non-crashing warning box explains Firebase is not configured | Toggle worked; Firebase configuration notice displayed without crashing | **Pass** |

### C. Registration Page (`/register`)

| Test ID | Test Case | Steps Performed | Expected Result | Observed Result | Status |
|---|---|---|---|---|---|
| **TC-07** | Empty form & 8-char password minimum | Submitted empty registration form, then tested a password shorter than 8 characters | Required-field errors and 8-character minimum password error displayed | Validation errors displayed as expected | **Pass** |
| **TC-08** | Mismatched password check | Entered different values in Password and Confirm Password and submitted | `"Passwords do not match."` validation error displayed | Mismatch error appeared correctly | **Pass** |
| **TC-09** | Valid form submit (without `.env.local`) | Filled valid Name, Email, Password (`>= 8` chars), and matching Confirm Password, then submitted | App does not crash and shows Firebase configuration notice | Configuration notice appeared cleanly without crash | **Pass** |

### D. Dashboard (`/dashboard`)

| Test ID | Test Case | Steps Performed | Expected Result | Observed Result | Status |
|---|---|---|---|---|---|
| **TC-10** | Dashboard load & Guest / Demo Mode | Opened `http://localhost:3000/dashboard` without `.env.local` | Shows **"Guest / Demo Mode"**, Firebase setup notice, **"Web Crypto AES-256-GCM Ready"** badge, and **"Soon"** labels on Security/Settings | All expected UI notices, badges, and sidebar labels displayed | **Pass** |
| **TC-11** | Local AES-256-GCM encryption & copy | Submitted the Local Encryption Demonstration form and clicked Copy on ciphertext | Generates Base64 PBKDF2 Salt, 96-bit IV, and Ciphertext; Copy button copies ciphertext | Salt, IV, and Ciphertext generated and copied successfully | **Pass** |
| **TC-12** | Decryption (matching vs. wrong passphrase) | Decrypted with matching passphrase (`MasterDemoKey2026!`), then retried with a wrong passphrase | Matching passphrase restores original password; wrong passphrase fails with `"Authentication Tag Rejected"` | Valid passphrase decrypted plaintext; wrong passphrase showed tag rejection error | **Pass** |

### E. Password Generator (`/generator`)

| Test ID | Test Case | Steps Performed | Expected Result | Observed Result | Status |
|---|---|---|---|---|---|
| **TC-13** | Generation randomness & strength meter | Clicked regenerate multiple times | Generates a new password each time and updates strength meter (`Weak` / `Fair` / `Good` / `Strong`) | Distinct passwords generated with working strength meter | **Pass** |
| **TC-14** | Length bounds (4 & 128) & empty character set guard | Tested slider at `4` and `128`; unchecked all 4 character types | Handles lengths `4` and `128` without error; shows `"Please select at least one character type."` when all unchecked | Both length extremes and empty-set error message worked properly | **Pass** |
| **TC-15** | Exclude ambiguous characters & clipboard copy | Enabled ambiguous character exclusion (`0, O, 1, l, I`), generated password, and clicked **Copy** | Generated password excludes ambiguous characters and copies to clipboard | Ambiguous characters excluded and password copied to clipboard | **Pass** |

---

## 3. Not Tested / Out of Scope in This Run

The following items were **not** tested in this manual run and are tracked for upcoming phases or configured environments:

1. **Live Firebase Authentication flow** (account creation, `updateProfile(displayName)`, sign-in, session reload persistence, and `/dashboard` unauthenticated redirect) — requires team `.env.local` Firebase credentials.
2. **Cloud Firestore Encrypted Vault CRUD** — planned for Phase 2 (not implemented yet; encryption demo currently runs in browser RAM only).
3. **TOTP Two-Factor Authentication (2FA)** — planned for Phase 3 (currently marked `"Coming Soon"` / `"Soon"` in the UI).
4. **Python FastAPI Backend** — planned in project synopsis (not implemented yet).
5. **Automated Unit / E2E Tests** — no automated test framework is configured in `package.json` yet.

---

## 4. Visual Evidence & Sign-Off

- **Browser Screenshots Captured:** Utpal Kumar manually captured local browser screenshots of all 5 routes (`/`, `/login`, `/register`, `/dashboard`, `/generator`) during verification.
- **Verified By:** Utpal Kumar (Group G195, GLA University, Mathura)
- **Date:** December 1, 2026

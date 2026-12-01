# 14 — Five-Member Team Presentation Guide (Group G195)

**Time Allocation:** ~1 minute per member (**45–75 seconds** spoken speech) + 8-minute live demo + viva Q&A.  
**Repository Honesty Note (Verified via `git shortlog -sn main` + `feature/securepass-v2`):**
- **Anukalp Gupta (`Anukalp Gupta` / `anukalp`):** 26 commits on `main` + V2 integration on `feature/securepass-v2`.
- **Ayushmaan Gupta:** 2 commits on `main` (PR #3: ambiguous-character exclusion & generator test notes).
- **Utpal Kumar:** 2 commits on `main` (PR #4: Week 1 testing checklist & mentor demo guide).
- **Nishant Singh:** 1 commit on `main` (PR #2: landing page status review).
- **Dileep Bhardwaj:** 0 committed commits on `main` — participated in Firebase auth verification, Google Login/session flow review, and demo walkthroughs *(never fabricate Git commit history in viva)*.

---

## 1. Anukalp Gupta — Project Architecture & Core Vault Integration (~65 seconds)

### Spoken English Speech
> "Good morning, Ma'am. I am Anukalp Gupta from Group G195, and today we are presenting **SecurePass V2** — a zero-knowledge, client-side encrypted password manager built on Next.js 16, React 19, TypeScript, Web Crypto API, Firebase Authentication, and Cloud Firestore.
>
> Taking your earlier review seriously, we transformed the initial prototype into a real full-stack encrypted vault. Every user account separates authentication from vault decryption: signing in via Firebase Email/Password or Google Sign-In never automatically unlocks your passwords. Instead, a dedicated **Master Passphrase** derives a Key Encryption Key using **PBKDF2-SHA-256 at 600,000 iterations** to unwrap a unique 256-bit AES-GCM Data Encryption Key inside browser RAM. All credentials are encrypted locally with fresh 96-bit nonces and UID/item-bound AAD before reaching Firestore, and our deployed `firestore.rules` enforce strict user ownership and ciphertext-only schema validation."

### Simple Hinglish Explanation (For Viva Follow-Up)
> *"Ma'am, maine architecture aur end-to-end integration par kaam kiya—taaki auth aur cryptography alag rahein. Server par sirf encrypted ciphertext aur wrapped DEK rehta hai, aur browser refresh ya timeout hote hi RAM key clear ho jaati hai."*

---

## 2. Nishant Singh — Minimal Light UI/UX & Accessibility (~55 seconds)

### Spoken English Speech
> "Good morning, Ma'am. I am Nishant Singh, and I contributed to landing-page badge alignment in PR #2 and the clean minimalist UI/UX design of SecurePass V2.
>
> Earlier, reviewers pointed out that cluttered dark dashboards and raw technical jargon like 'salt' and 'IV' confuse everyday users. So in SecurePass V2 we built a clean light interface (`#FAFAFA` background, white bordered cards, and `#2563EB` accents) with accessible keyboard controls, ESC-dismissible modals, and responsive mobile navigation. Everyday users interact with clear screens—**My Passwords**, **Password Generator**, **Security Center**, and **Settings**—while technical cryptography visualization sits cleanly inside the optional **Encryption Lab**. Most importantly, passwords stay masked by default, warning banners explain recovery limits plainly, and zero fake security percentages are displayed."

### Simple Hinglish Explanation (For Viva Follow-Up)
> *"Ma'am, hamara design focus simple aur beginner-friendly tha—isliye salt/IV ko normal vault se hata kar optional Encryption Lab mein rakha hai aur har button/modal accessible rakha hai."*

---

## 3. Dileep Bhardwaj — Firebase Authentication, Google Login & Sessions (~60 seconds)

### Spoken English Speech
> "Good morning, Ma'am. I am Dileep Bhardwaj, responsible for reviewing and testing authentication flows and session timeout controls in SecurePass V2.
>
> Our authentication system supports Firebase Email/Password signup, login, email verification reminders, password reset emails, and modular **Continue with Google** authentication (`GoogleAuthProvider` + `signInWithPopup`) without bypassing the Vault Master Passphrase or merging separate UIDs by email. On top of Firebase Auth, our configurable `SessionContext` monitors real `Date.now()` wall-clock timestamps: browser inactivity locks the vault in **60 seconds**, opens a 15-second warning countdown before signing out at **120 seconds**, synchronizes logout across same-browser tabs, and enforces an unbypassable **900-second** maximum session cap so sleeping laptops cannot defeat client timers."

### Simple Hinglish Explanation (For Viva Follow-Up)
> *"Ma'am, main auth flows aur session timeout testing handle ki. Agar user laptop khula chhod de toh 60s mein vault lock aur 120s mein idle logout ho jaata hai, aur `Stay Signed In` max 900s limit ko bypass nahi kar sakta."*

---

## 4. Ayushmaan Gupta — Unbiased Password Generator & Encrypted Backups (~60 seconds)

### Spoken English Speech
> "Good morning, Ma'am. I am Ayushmaan Gupta, and I contributed ambiguous-character exclusion in PR #3 alongside testing our Password Generator and Encrypted Backup recovery flows.
>
> Our generator in `passwordGenerator.ts` never uses predictable `Math.random()`; instead it uses `crypto.getRandomValues()` with rejection sampling (`getUnbiasedRandomInt`) and Fisher-Yates shuffling across lengths **8 to 128**, guaranteeing selected character classes while allowing users to omit look-alike characters (`0, O, 1, l, I`). Secondly, to address permanent cloud outage or accidental deletion, **Security Center** exports an AES-256-GCM encrypted `securepass-backup` v2 JSON file wrapped under a separate PBKDF2-600k backup passphrase—storing zero plaintext secrets and preventing accidental overwrites during restore."

### Simple Hinglish Explanation (For Viva Follow-Up)
> *"Ma'am, hamara password generator `crypto.getRandomValues` aur rejection sampling use karta hai taaki zero bias ho, aur server outage se bachne ke liye user off-device encrypted JSON backup export/restore kar sakta hai."*

---

## 5. Utpal Kumar — Testing, Encryption Verification & Failure Handling (~65 seconds)

### Spoken English Speech
> "Good morning, Ma'am. I am Utpal Kumar; I contributed the repository testing checklist in PR #4 and audited verification, failure handling, and security honesty across V2.
>
> We did not trust UI assumptions alone. We verified **27 unit tests** covering wrong passphrases, tampered ciphertexts, swapped item AADs, unbiased randomness, `600k` KDF timing (~`396 ms`), Google error mappings, and backup corruption; **4 Firestore Security Rules tests** proving unauthenticated and cross-user requests receive HTTP `403 Permission Denied`; plus live Firestore inspection confirming zero plaintext fields. Finally, we handle network drops cleanly without faking offline saves, and because Firebase project `pass-c6c3a` runs without Identity Platform billing enabled, we explicitly marked real TOTP 2FA as **Prerequisite Pending** rather than faking client-side OTPs."

### Simple Hinglish Explanation (For Viva Follow-Up)
> *"Ma'am, maine testing checklist, negative security test cases (galat passphrase, tampered ciphertext, cross-user 403), aur honest failure/MFA audit verify kiya."*

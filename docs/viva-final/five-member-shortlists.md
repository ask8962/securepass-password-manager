# SecurePass V2 — Five-Member Team Viva Shortlists (Group G195)

> **Honesty & Git Audit Note (Verified via `git shortlog -sn main` + `feature/securepass-v2`):**  
> - **Anukalp Gupta (`Anukalp Gupta` / `anukalp`):** 26 commits on `main` + M1 integration on `feature/securepass-v2`.  
> - **Ayushmaan Gupta:** 2 commits on `main` (PR #3: ambiguous-character exclusion + generator tests).  
> - **Utpal Kumar:** 2 commits on `main` (PR #4: Week 1 testing checklist + mentor demo guide).  
> - **Nishant Singh:** 1 commit on `main` (PR #2: landing page badge review).  
> - **Dileep Bhardwaj:** 0 committed commits on `main` (handled/reviewed auth flows & manual Firebase testing; do NOT claim fake Git commits if asked—say honestly you reviewed, tested, and prepared auth/session demo!).  
> - *V2 implementation changes (`M2–M9`) currently sit locally on `feature/securepass-v2` before final commit.*

Every member should prepare BOTH their assigned **15-question shortlist** AND the **5 common project truths**:
1. Firebase login password ≠ Master Passphrase.
2. `AES-256-GCM` + `PBKDF2-SHA-256` (`600,000` iterations) + random 256-bit DEK wrapped by KEK.
3. `60s` vault auto-lock, `120s` idle logout (`15s` warning), `900s` max session limit.
4. `firestore.rules` isolates `users/{uid}` and enforces ciphertext-only schema.
5. Real TOTP MFA is `Blocked` pending Firebase Identity Platform upgrade (zero fake OTP).

---

## Member 1: Anukalp Gupta — Architecture, GitHub Integration & Crypto Architecture

1. **Q1:** Walk us through SecurePass V2's complete zero-knowledge architecture from login to Firestore write.
2. **Q11:** What are encryption and decryption, and where does each execute in SecurePass?
3. **Q12:** Why did you choose `AES-256-GCM` over AES-CBC or AES-ECB?
4. **Q13:** Why keep Firebase login password and Vault Master Passphrase completely separate?
5. **Q14:** Explain DEK and KEK (`vaultCrypto.ts`) — why wrap a 256-bit DEK instead of encrypting every password directly with the master passphrase?
6. **Q15:** Why upgrade `PBKDF2-SHA-256` from `100,000` to `600,000` iterations instead of Argon2id? What was your measured benchmark (`407–501 ms`)?
7. **Q16:** What is the exact difference between the 128-bit Salt and the 96-bit IV/nonce in your envelope?
8. **Q17:** What is the 128-bit GCM authentication tag, and how does your AAD (`uid` + `itemId`) stop document swapping?
9. **Q19:** Show how `createEncryptedVaultItem` generates UUIDs and encrypts `{ title, url, username, password, notes }` together.
10. **Q20:** How does `unwrapVaultKey` verify the master passphrase without storing any passphrase or hash?
11. **Q22:** Why use Next.js + Firebase serverless instead of adding a Python FastAPI backend right now?
12. **Q38:** Why is TOTP 2FA marked Prerequisite Pending instead of building a frontend OTP check?
13. **Q47:** How does SecurePass compare honestly to Bitwarden or 1Password?
14. **Q48:** How did you manage Git branches (`main` -> `feature/securepass-v2`) and verify AI-assisted code?
15. **Q50:** How would you scale SecurePass to 100,000 users (Firestore indexing, pagination, Admin SDK, Identity Platform)?

---

## Member 2: Nishant Singh — Frontend, Minimal UI & Responsive UX

1. **Q44:** How did you make SecurePass user-friendly for non-technical users?
2. **Q4:** Why keep salt, IV, and ciphertext hidden from `/dashboard/vault` and move them to `/dashboard/crypto-demo`?
3. **Q13:** How does the UI clearly separate Account Creation (`/register`) from Vault Setup (`Create Your Vault`)?
4. **Q21:** On the homepage (`/`), why did you label Password Vault & Password Generator as `Available` while Two-Factor Authentication says `Coming Soon`?
5. **Q24:** What UX warning does `VaultGate.tsx` show before creating a vault, and why require a confirmation checkbox?
6. **Q26:** How does the UI respond gracefully when Firestore is offline or unconfigured (`.env.local` missing)?
7. **Q29:** Explain the sidebar navigation structure in `DashboardShell.tsx` and mobile responsiveness (drawer + Escape key).
8. **Q30:** Why show both a `Lock Vault` button and `Logout` button in the header?
9. **Q35:** What does the `SessionWarningModal` display during the 15-second countdown before logout?
10. **Q42:** How does the Password Generator page (`/generator`) integrate into the `Add Password` modal (`CredentialModal.tsx`)?
11. **Q43:** How does the strength meter bar (`Weak`, `Fair`, `Good`, `Strong`) help users visually?
12. **Q45:** Why is `Exclude ambiguous characters` helpful in daily typing?
13. **Q1:** If Firestore is hacked, what does a user vs attacker see?
14. **Q6:** Why can't the "Forgot password?" UI recover saved vault passwords?
15. **Q49:** What frontend UX improvements would make V2 production-ready (e.g., clipboard auto-clear, password breach check)?

---

## Member 3: Dileep Bhardwaj — Firebase Authentication & Session Management

1. **Q2:** What happens if an attacker steals a user's Firebase email and login password?
2. **Q21:** Explain the difference between Firebase Authentication and Cloud Firestore in SecurePass.
3. **Q24:** Why doesn't resetting your Firebase password via `sendPasswordResetEmail()` unlock your vault?
4. **Q25:** What does `onAuthStateChanged()` in `AuthContext.tsx` do on reload and account switch?
5. **Q28:** Are `NEXT_PUBLIC_FIREBASE_*` keys in `.env.local` safe to send to browsers? What should NEVER be in `.env.local`?
6. **Q29:** How does Firebase session persistence work across browser refreshes (`F5`) while the vault still re-locks?
7. **Q30:** What is the exact difference between the `60s` vault auto-lock and `120s` idle logout?
8. **Q31:** How does `SessionContext.tsx` handle background tabs or a sleeping laptop so timers aren't defeated?
9. **Q32:** How does multi-tab logout synchronization work using `localStorage` `storage` events?
10. **Q33:** Does frontend `signOut()` revoke an already-stolen refresh token on another device? Why or why not?
11. **Q34:** How are the 4 session timeout values read and validated from `.env.local` (`sessionConfig.ts`)?
12. **Q35:** Why enforce BOTH a `120s` idle timeout AND a `900s` absolute session limit?
13. **Q38:** Why does MFA require email verification first, and why is TOTP MFA currently blocked on `pass-c6c3a`?
14. **Q13:** How does `registerAccountCleanup` prevent User B from seeing User A's unlocked vault in RAM?
15. **Q48:** How did you test signup, login, reset password, verification banner, and session timeouts?

---

## Member 4: Ayushmaan Gupta — Password Generator & Encrypted Backup/Restore

1. **Q42:** Why did you use `crypto.getRandomValues()` instead of `Math.random()` in `passwordGenerator.ts`?
2. **Q45:** What are ambiguous characters (`0, O, 1, l, I`), and how does excluding them work without breaking character-class guarantees?
3. **Q43:** Explain the 7-rule password strength evaluator (`evaluatePasswordStrength`) and its limitations vs true entropy.
4. **Q46:** Why is reusing passwords across websites dangerous (credential stuffing)?
5. **Q42b (Bonus):** What is modulo bias, and how do `getUnbiasedRandomInt()` (rejection sampling) and Fisher-Yates shuffle eliminate it?
6. **Q36:** How does Encrypted Backup Export (`vaultBackup.ts`) create `securepass-backup` v2 JSON without leaking plaintext?
7. **Q37:** What happens if someone uploads a corrupted JSON, wrong version, >5 MB file, or enters the wrong backup passphrase?
8. **Q10:** What happens if an attacker steals your exported `securepass-backup-*.json` file?
9. **Q5:** How does Encrypted Backup solve the "Firebase server crash / permanent unavailability" problem?
10. **Q6:** Can an encrypted backup help if the user forgets their Master Passphrase? (What if backup had a separate vs same passphrase?)
11. **Q27:** How does `importCredentials()` in `VaultContext.tsx` prevent overwriting existing records during restore?
12. **Q14:** Does backup export expose your live vault's DEK? (No — it creates a fresh 256-bit backup DEK wrapped under the backup passphrase!)
13. **Q16:** Why does the backup JSON contain BOTH `wrappedKey.iv` and `payload.iv`?
14. **Q44:** Why doesn't the Password Generator automatically save generated passwords to Firestore?
15. **Q49:** How did you unit test the generator (`7/7` tests) and backup restore (`5/5` tests)?

---

## Member 5: Utpal Kumar — Testing, Security Rules & Incident Response

1. **Q1:** What happens if the SecurePass database (Firestore) is hacked or leaked?
2. **Q3:** What happens if a user's laptop is stolen while locked vs unlocked (**Q4**)?
3. **Q7:** How does AES-GCM detect modified/tampered ciphertext or wrong passphrases?
4. **Q8:** Can encryption protect against malware, keyloggers, or malicious Chrome extensions?
5. **Q9:** How do `firestore.rules` enforce cross-user isolation (`users/{userId}`) and block plaintext writes?
6. **Q23:** Explain `request.auth != null && request.auth.uid == userId` and `hasOnly(...)` in `firestore.rules`.
7. **Q26:** What happens when internet drops while saving or deleting a credential (`unavailable` error handling)?
8. **Q27:** Can deleted Firestore vault records be recovered from the cloud? What is the safe recovery path?
9. **Q37:** How did you test tampered ciphertexts, cross-user access denial, and invalid backup files?
10. **Q39:** What is the conceptual difference between OTP and TOTP (RFC 6238), and why didn't you fake it?
11. **Q40:** How is SecurePass different from Google Authenticator / Microsoft Authenticator?
12. **Q41:** If TOTP MFA were enabled and the user lost their phone, how would recovery work?
13. **Q49:** Summarize all automated tests you ran (`25/25` unit tests, `4/4` emulator rules tests, `tsc`, `eslint`, `build`) + manual browser tests.
14. **Q18:** What is the difference between hashing, encoding (Base64), and authenticated encryption?
15. **Q49b:** Is SecurePass ready for commercial production tomorrow? Explain honestly what remains.

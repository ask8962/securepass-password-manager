# SecurePass V2 — 15 Most Dangerous Cross-Questions (Traps to Avoid)

Examiners ask these questions specifically to catch students making fake or exaggerated security claims. Memorize the **"Safe Answer"** and never say the **"Wrong Answer"**.

---

### 1. "So your AES-256-GCM encryption makes SecurePass 100% unhackable, right?"
- **Short Safe Answer:** No, Ma'am. AES-256-GCM protects stored data in Firestore against database leaks, but no software is 100% unhackable—weak master passphrases, phishing, or device malware can still compromise security.
- **Common Wrong Answer to Avoid:** "Yes Ma'am, AES-256 takes billions of years to crack so our app is completely unhackable."
- **Why It Is Wrong:** Attackers don't break AES math directly; they attack weak passphrases, steal unlocked devices, inject XSS, or install keyloggers.

### 2. "If an attacker copies the user's encrypted password document into their own Firestore user folder, can they trick the app into decrypting it?"
- **Short Safe Answer:** No, Ma'am. First, `firestore.rules` blocks cross-user reads (`request.auth.uid == userId`). Second, even if copied directly in the database, `vaultCrypto.ts` binds `uid` and `itemId` inside AES-GCM's Additional Authenticated Data (AAD), so decryption rejects the authentication tag.
- **Common Wrong Answer to Avoid:** "Frontend page hides other users' records, so they can't copy it."
- **Why It Is Wrong:** Frontend checks don't stop direct Firestore API calls or database tampering; `firestore.rules` + AES-GCM AAD actually stop it.

### 3. "If a user forgets their Master Passphrase, can they reset it using the 'Forgot password?' link on your login page?"
- **Short Safe Answer:** No, Ma'am. "Forgot password?" calls Firebase `sendPasswordResetEmail()`, which only resets the Firebase login account password. Because we never store the Master Passphrase or unwrapped DEK on the server, forgotten master passphrases cannot be reset without an external encrypted backup.
- **Common Wrong Answer to Avoid:** "Yes, they can click Forgot Password and get a reset email for their vault."
- **Why It Is Wrong:** If a password reset email could unlock the vault, the server would have to hold the encryption key—breaking zero-knowledge encryption.

### 4. "Does your 'Logout This Device' or 120-second idle logout revoke the Firebase token on all other laptops and phones too?"
- **Short Safe Answer:** No, Ma'am. Client-side `signOut()` and `SessionContext` timers log out this browser and clear local RAM, and sync across tabs in the same browser via `localStorage` events. Revoking refresh tokens across remote devices requires Firebase Admin SDK on a trusted backend server.
- **Common Wrong Answer to Avoid:** "Yes, when the timer expires or user logs out, all sessions across all devices immediately stop working."
- **Why It Is Wrong:** A frontend client app has no authority to revoke server-side refresh tokens on another device.

### 5. "Your project title says 'with Two-Factor Authentication (2FA)'. Show me your live TOTP QR code right now!"
- **Short Safe Answer:** Ma'am, honestly speaking, real TOTP MFA is currently blocked by an external prerequisite: our Firebase project `pass-c6c3a` is on the Spark plan without Identity Platform upgraded, which Google requires for `TotpMultiFactorGenerator`. We deliberately refused to build a fake frontend OTP, and Security Center honestly shows `"Prerequisite Pending"`.
- **Common Wrong Answer to Avoid:** "Yes, it works using a 6-digit OTP we generate in JavaScript/TypeScript."
- **Why It Is Wrong:** Generating/verifying an OTP only in frontend JavaScript is completely bypassable and provides zero real authentication security.

### 6. "If someone installs a keylogger or malicious Chrome extension on the user's laptop, does your AES-256-GCM encryption protect their passwords?"
- **Short Safe Answer:** No, Ma'am. Encryption protects data at rest in Firestore and over HTTPS in transit, but once the user unlocks the vault or types their master passphrase, malware or malicious extensions with DOM/memory access can capture plaintext in browser RAM.
- **Common Wrong Answer to Avoid:** "Yes, because everything is encrypted inside Web Crypto API."
- **Why It Is Wrong:** Keystrokes, clipboard contents, and unlocked DOM/React state are readable by local malware/privileged extensions.

### 7. "Why did you expose `NEXT_PUBLIC_FIREBASE_API_KEY` in `.env.local` and client code? Isn't that an API key leak?"
- **Short Safe Answer:** No, Ma'am. Firebase Web SDK keys (`apiKey`, `projectId`, `appId`) are public client identifiers by design—every browser user receives them to talk to Firebase. Actual security is enforced on the server by `firestore.rules` and Firebase Auth, never by hiding the Web SDK config (and we never ship Firebase Admin private keys).
- **Common Wrong Answer to Avoid:** "It's inside `.env.local` so the browser never sees it."
- **Why It Is Wrong:** Any `NEXT_PUBLIC_*` variable in Next.js is bundled directly into client-side browser JavaScript.

### 8. "Why did you store decrypted passwords in React state instead of `localStorage` or `IndexedDB` so users don't have to unlock after F5?"
- **Short Safe Answer:** Keeping decrypted items and the `CryptoKey` strictly in React RAM (`VaultContext.tsx`) ensures that refreshing (`F5`), closing the tab, or locking the vault wipes secrets immediately. Saving decrypted secrets or keys in `localStorage`/`IndexedDB` leaves them readable on disk after the session ends.
- **Common Wrong Answer to Avoid:** "React state is permanently encrypted on disk."
- **Why It Is Wrong:** React state is volatile in-memory JS heap—its security benefit is specifically that it disappears on refresh/lock/logout instead of persisting on disk.

### 9. "Couldn't an attacker just open DevTools, pause your `setTimeout` timer, or click 'Stay Signed In' forever to bypass your 900-second limit?"
- **Short Safe Answer:** Clicking `"Stay Signed In"` only resets `lastActivityTs` and never resets `sessionStartTs`, so the 900s maximum cap still forces logout. And because `SessionContext` checks wall-clock `Date.now()` timestamps on `visibilitychange`, `focus`, and reload, sleeping tabs can't cheat the timer—though of course an attacker with physical DevTools access on an unlocked PC can already inspect browser memory.
- **Common Wrong Answer to Avoid:** "No one can tamper with our JavaScript timer because it runs securely."
- **Why It Is Wrong:** Any user with DevTools on their own machine can inspect client JS; client timers protect against unattended/idle devices, not an attacker actively controlling DevTools.

### 10. "Why use `setTimeout` + `localStorage` timestamps at all if `localStorage` isn't secure?"
- **Short Safe Answer:** We NEVER store master passphrases, vault keys, or passwords in `localStorage`—we only store non-secret epoch timestamps (`sessionStartTs`, `lastActivityTs`) so page reloads and multiple tabs track elapsed wall-clock time accurately.
- **Common Wrong Answer to Avoid:** "We encrypt the session key in `localStorage`."
- **Why It Is Wrong:** Storing any decryption key or secret in `localStorage` violates our zero-persistence design.

### 11. "You said Firestore stores ciphertext. How do you know `title` or `username` aren't still leaking in plaintext?"
- **Short Safe Answer:** First, `encryptVaultItem()` in `src/lib/vaultCrypto.ts` serializes `{ title, url, username, password, notes }` together into one JSON string before AES-256-GCM encryption. Second, `firestore.rules` uses `hasOnly(['version', 'iv', 'ciphertext', 'createdAt', 'updatedAt'])`, so Firestore server-side rejects any write containing plaintext fields like `password` or `title` (verified in our Emulator Rules test #4).
- **Common Wrong Answer to Avoid:** "Our modal form doesn't send plaintext fields."
- **Why It Is Wrong:** Without `hasOnly(...)` in `firestore.rules`, a modified client could still write plaintext fields to Firestore.

### 12. "Why didn't you use `Argon2id` instead of `PBKDF2`? Isn't Argon2id stronger?"
- **Short Safe Answer:** Yes, Argon2id is memory-hard and stronger against GPU/ASIC cracking, and that's a known trade-off. We chose `PBKDF2-HMAC-SHA256` at `600,000` iterations (OWASP recommended) because it runs natively inside the browser's W3C Web Crypto API (`crypto.subtle`) without bundling unreviewed third-party WebAssembly cryptography.
- **Common Wrong Answer to Avoid:** "PBKDF2 is stronger than Argon2id."
- **Why It Is Wrong:** Argon2id has superior memory-hardness; PBKDF2-600k is chosen for native Web Crypto standard compliance and zero third-party crypto dependencies.

### 13. "In `dashboard/page.tsx`, how do you prevent unauthenticated users from reading database records before the React redirect runs?"
- **Short Safe Answer:** The React `router.replace("/login")` guard in `DashboardShell.tsx` is only a UI redirect. Even if someone visits `/dashboard` or calls Firestore directly via curl/SDK without auth, `firestore.rules` denies all reads (`allow read: if isOwner(userId)` -> `403 Permission Denied`), and without the master passphrase, ciphertext cannot be decrypted anyway.
- **Common Wrong Answer to Avoid:** "Next.js `useEffect` redirect completely secures the database."
- **Why It Is Wrong:** Client-side React redirects can be bypassed easily by API requests; database security comes from `firestore.rules` + encryption.

### 14. "If you run `npm run build` and it passes with zero errors, does that prove your security rules and encryption work?"
- **Short Safe Answer:** No, Ma'am. `npm run build` only proves TypeScript and Next.js bundling succeeded. Security verification requires dedicated tests: we ran `25` Node unit tests (covering wrong passphrases, tampered envelopes/ciphertexts, AAD mismatches, unbiased randomness, session wall-clock limits, and backup corruption) plus `4` Firestore Emulator rules tests and manual live verification.
- **Common Wrong Answer to Avoid:** "Yes, zero build errors means our app is tested and bug-free."
- **Why It Is Wrong:** Build checks don't test runtime cryptography, access control rules, or logic bugs.

### 15. "Why did you say you used AI tools (Cursor / Antigravity)? Did you just copy-paste AI code blindly?"
- **Short Safe Answer:** No, Ma'am. We used AI as a development accelerator, just like modern industry workflows, but we verified every critical module through TypeScript strict checks, ESLint, `25` automated unit tests, `4` Firestore Security Rules tests in the emulator, and manual browser walkthroughs with Firebase Console—and honestly removed or blocked unsafe AI-suggested mock components and fake OTPs.
- **Common Wrong Answer to Avoid:** "No Ma'am, we didn't use any AI at all—we wrote every single line by hand."
- **Why It Is Wrong:** Lying in viva destroys credibility, whereas demonstrating ownership, testing, and architectural understanding of AI-assisted code earns full respect.

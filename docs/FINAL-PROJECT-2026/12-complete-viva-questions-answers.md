# 12. Complete Viva Questions & Answers Master Bank (53 Q&As)

**Project:** SecurePass — Secure Password Manager with Two-Factor Authentication (2FA)  
**Group:** G195 · B.Tech CSE Final Year · GLA University, Mathura  
**Branch:** `feature/securepass-v2` · **Firebase Project:** `pass-c6c3a`

---

## Quick Revision Facts (Important Numbers & Real Architecture)

- **`AES-256-GCM`:** Authenticated symmetric encryption (`256-bit` key + `96-bit` nonce + `128-bit` auth tag) used for DEK wrapping, credential encryption (`title`, `url`, `username`, `password`, `notes`), and v2 encrypted JSON backups.
- **`PBKDF2-HMAC-SHA256` (`600,000` iterations):** Derives the Key Encryption Key (KEK) from user Master Passphrase + `128-bit` (`16`-byte) random salt inside Web Crypto (`~395–501 ms` measured benchmark per unlock).
- **`256-bit Vault DEK`:** Generated randomly per user, stored wrapped in `users/{uid}/vaultMetadata/config`, and unwrapped into browser RAM as `extractable: false`.
- **`Firebase Authentication`:** Supports Email/Password login, `sendEmailVerification`, `sendPasswordResetEmail`, `onAuthStateChanged`, plus newly integrated `GoogleAuthProvider` + `signInWithPopup` + verified-only `linkWithPopup` *(code & unit-tested; live popup verification pending user browser confirmation)*.
- **`Firestore Security Rules`:** Deny-by-default rules enforcing `request.auth.uid == userId`, ciphertext-only `hasOnly(...)` validation, immutable `createdAt`, and non-deletable `vaultMetadata/config`.
- **Session Timeouts (`.env.local`):** `60s` vault auto-lock (`NEXT_PUBLIC_VAULT_AUTOLOCK_SECONDS`), `120s` idle logout (`NEXT_PUBLIC_IDLE_LOGOUT_SECONDS`), `15s` warning (`NEXT_PUBLIC_SESSION_WARNING_SECONDS`), `900s` max session (`NEXT_PUBLIC_MAX_SESSION_SECONDS`).
- **Automated Verification:** `27` unit tests across 5 Node test suites + `4` Firestore Security Rules tests in Firebase Emulator.
- **`TOTP 2FA` Status:** **Blocked (`Prerequisite Pending`)** — requires Firebase Authentication with Identity Platform upgrade (`pass-c6c3a` currently has `Billing Enabled: No`); zero fake frontend OTP is used.

---

## Section A: Security & Hacking Scenarios (Q1–Q10)

### Question 1
#### 1. Examiner Question
What happens if the SecurePass server or Firebase database is hacked?

#### 2. Simple Hinglish Answer
Ma'am, agar hamara Cloud Firestore database hack ya leak ho jaye, tab bhi attacker ko user ke plaintext passwords ya website names nahi milenge, kyunki browser pehle hi har credential ko AES-256-GCM se encrypt karke bhejta hai. Database mein sirf ciphertext, 96-bit IV, random salt aur wrapped key envelope save rehta hai. Lekin main yeh nahi bolunga ki system 100% safe hai—agar kisi user ne bahut kamzor Master Passphrase rakha ho jaise `1234567890`, toh attacker leak hone ke baad offline brute-force try kar sakta hai. Isliye hum minimum 10 characters enforce karte hain aur PBKDF2 ke 600,000 iterations use karte hain.

#### 3. Short English Answer
If Firestore is breached, attackers only obtain AES-256-GCM encrypted ciphertexts, random salts, nonces, and wrapped DEKs—never plaintext passwords or website titles. However, a database leak allows offline guessing attacks against weak user-chosen master passphrases, which is why we enforce at least 10 characters and 600,000 PBKDF2-SHA-256 iterations.

#### 4. Technical Explanation
In `src/lib/vaultCrypto.ts` (`encryptVaultItem`), `{ title, url, username, password, notes }` are serialized to JSON and encrypted client-side using a 256-bit AES-GCM Data Encryption Key (DEK) with UID/itemId AAD binding. `src/lib/vaultService.ts` writes only `{ version, iv, ciphertext, createdAt, updatedAt }` to `users/{uid}/vaultItems/{itemId}`, and `firestore.rules` rejects any plaintext field via `hasOnly(...)`.

#### 5. Practical Example
Dumping `users/u123/vaultItems/item-1` from Firestore reveals only Base64 strings (`iv`, `ciphertext`) without disclosing whether the service is GitHub or Gmail.

#### 6. Possible Cross-Question
**Q:** Can't the attacker unwrap the `wrappedKey` stored in `vaultMetadata/config`?  
**A:** No, because `wrappedKey` is encrypted by a KEK derived from the user's Master Passphrase + random 128-bit salt using 600,000 PBKDF2 rounds, and the passphrase is never stored anywhere.

#### 7. Implementation Status
Implemented and tested

---

### Question 2
#### 1. Examiner Question
What happens if an attacker steals a user's Firebase login credentials?

#### 2. Simple Hinglish Answer
Ma'am, agar attacker user ka email aur Firebase login password chura bhi le, toh woh sirf dashboard mein login kar payega—lekin saved passwords phir bhi nahi dekh payega. Kyunki Firebase account password aur Vault Master Passphrase bilkul alag hain. Login karne ke baad bhi attacker ko `Unlock Your Vault` screen milegi jahan bina Master Passphrase ke ciphertext decrypt nahi ho sakta. Haan, attacker login karke purane encrypted records delete ya naya overwrite try kar sakta hai jab tak MFA active na ho, isliye TOTP MFA future mein zaroori hai.

#### 3. Short English Answer
Stolen Firebase email/password credentials let an attacker sign into `/dashboard`, but they still cannot decrypt saved credentials because decryption requires the separate Vault Master Passphrase. However, an authenticated attacker could delete encrypted records (availability loss) until MFA protects the account.

#### 4. Technical Explanation
Firebase Auth (`AuthContext.tsx`) authenticates identity only. When `VaultContext.tsx` loads `users/{uid}/vaultMetadata/config`, status enters `"locked"`, requiring `unwrapVaultKey(envelope, masterPassphrase, user.uid)` before decryption.

#### 5. Practical Example
Signing in with compromised account credentials still stops at the `"Unlock Your Vault"` prompt with zero plaintext exposed.

#### 6. Possible Cross-Question
**Q:** What damage could the attacker still do after logging in with stolen Firebase credentials?  
**A:** Since `firestore.rules` sees a valid `request.auth.uid`, they could delete existing `vaultItems` documents, which is why off-device encrypted backups and Identity Platform TOTP 2FA matter.

#### 7. Implementation Status
Implemented and tested

---

### Question 3
#### 1. Examiner Question
What happens if the user's laptop or phone is stolen while locked?

#### 2. Simple Hinglish Answer
Ma'am, agar laptop ya phone lock state mein chori hota hai, toh hamari app mein koi bhi password ya encryption key `localStorage`, `sessionStorage`, ya `IndexedDB` mein save nahi rehti. Browser kholne par 60 seconds inactivity par vault lock aur 120 seconds par automatic logout already chal chuka hota hai. Dobara access ke liye login credentials aur Master Passphrase dono chahiye honge.

#### 3. Short English Answer
When stolen locked or idle beyond 60–120 seconds, volatile RAM keys (`vaultKeyRef`) and decrypted items are already discarded, and nothing sensitive is written to browser disk storage (`localStorage` or `IndexedDB`). Re-access requires both account authentication and the Master Passphrase.

#### 4. Technical Explanation
`VaultContext.tsx` keeps keys and records purely in React state/refs (`vaultKeyRef`), while `SessionContext.tsx` enforces wall-clock locks (`60s` / `120s`).

#### 5. Practical Example
Waking a sleeping laptop 5 minutes later triggers `visibilitychange` -> `evaluateSessionClock()`, locking and signing out immediately to `/login?reason=idle`.

#### 6. Possible Cross-Question
**Q:** Can you remotely revoke the stolen laptop's session from another phone?  
**A:** Not yet—client `"Logout This Device"` signs out the current browser only; remote refresh-token revocation requires Firebase Admin SDK on a backend server.

#### 7. Implementation Status
Implemented and tested

---

### Question 4
#### 1. Examiner Question
What happens if the device is stolen while the vault is actively unlocked?

#### 2. Simple Hinglish Answer
Ma'am, bilkul sach bolein toh agar chor ne device usi waqt chheen liya jab vault unlocked tha, toh 60-second inactivity window ke andar woh unlocked screen ya RAM dekh sakta hai. Hum yeh risk kam karte hain ki passwords default mein masked (`••••••••••••`) rehte hain, 60 seconds mein auto-lock ho jaata hai, aur 15 minute hard limit logout kar deti hai—lekin OS lock screen aur disk encryption ka substitute koi bhi web app nahi ban sakti.

#### 3. Short English Answer
During the active unlocked window before auto-lock expires, a thief holding physical access could view masked fields (if revealed) or extract unlocked RAM secrets. Default password masking, 60s inactivity auto-lock, and the 900s absolute session cap reduce this window, but OS lock/BitLocker protection remains essential.

#### 4. Technical Explanation
`CredentialList.tsx` hides plaintext behind bullets unless toggled in `revealedIds`, while `SessionContext.tsx` forces lock at `60s` idle and logout at `120s` idle / `900s` max session.

#### 5. Practical Example
Leaving an unlocked vault unattended on a desk locks secrets after 1 minute and logs out Firebase Auth after 2 minutes.

#### 6. Possible Cross-Question
**Q:** Why not lock the vault every 5 seconds?  
**A:** A 5-second timeout would interrupt users while copying credentials; `60` seconds is a configurable `.env.local` balance between security and usability.

#### 7. Implementation Status
Implemented and tested

---

### Question 5
#### 1. Examiner Question
What happens if Firebase servers crash or become permanently unavailable?

#### 2. Simple Hinglish Answer
Ma'am, agar Firebase temporarily down ho, toh app fake "Saved" nahi dikhata—`vaultService.ts` saaf network error dikha deta hai. Aur agar Firebase account ya cloud service hamesha ke liye band ho jaye, toh user apne offline **Encrypted JSON Backup** (`securepass-backup-*.json`) ko Security Center ya recovery flow ke through decrypt aur restore kar sakta hai.

#### 3. Short English Answer
During temporary outages, SecurePass displays explicit connection errors instead of faking cloud writes. For permanent service loss or account lockout, users can rely on offline encrypted JSON backups generated via `vaultBackup.ts`.

#### 4. Technical Explanation
`getFirestoreErrorMessage()` in `src/lib/vaultService.ts` maps `unavailable` / network failures safely without overwriting state, while `createEncryptedBackup()` exports a Firebase-independent `securepass-backup` v2 file.

#### 5. Practical Example
Exporting `securepass-backup-2026-12-01.json` onto a USB drive allows restoring credentials into another Firebase account later even if the original account is gone.

#### 6. Possible Cross-Question
**Q:** Why not silently save offline passwords into `localStorage` until Wi-Fi returns?  
**A:** Persisting unencrypted or key-adjacent copies in `localStorage` exposes credentials to device inspection; explicit encrypted backup downloads keep users aware and secure.

#### 7. Implementation Status
Implemented and tested

---

### Question 6
#### 1. Examiner Question
What if the user forgets their Master Passphrase?

#### 2. Simple Hinglish Answer
Ma'am, yeh zero-knowledge encryption ka real trade-off hai: agar user apna Master Passphrase bhool gaya aur uske paas alag backup passphrase ke saath exported JSON backup nahi hai, toh uska data permanently unrecoverable hai. Na Firebase admin aur na developer usse recover kar sakta hai kyunki Master Passphrase kahin save nahi hota. Isliye Create Vault page par explicit confirmation checkbox rakha gaya hai.

#### 3. Short English Answer
If a user forgets their Master Passphrase and lacks an external encrypted JSON backup (protected by a remembered backup passphrase), their stored vault cannot be decrypted. Neither support nor email password reset can bypass zero-knowledge encryption.

#### 4. Technical Explanation
`VaultGate.tsx` requires acknowledging this recovery constraint before `setupVault()`. There is zero server-side escrow copy of either the passphrase or the unwrapped DEK.

#### 5. Practical Example
Using `"Forgot password?"` on `/login` resets only Firebase login access; the next dashboard visit still refuses decryption without the original Master Passphrase.

#### 6. Possible Cross-Question
**Q:** How do commercial managers solve forgotten master passwords safely?  
**A:** Via pre-printed paper Emergency Kits / recovery keys or enterprise key escrow—listed honestly in our future roadmap (`16-future-implementation-roadmap.md`).

#### 7. Implementation Status
Implemented and tested

---

### Question 7
#### 1. Examiner Question
How does the system detect modified or corrupted ciphertext?

#### 2. Simple Hinglish Answer
Ma'am, hum AES-256-GCM mode use karte hain jo har encrypted record ke saath ek 128-bit authentication tag aur AAD (`uid` + `itemId`) attach karta hai. Agar kisi ne Firestore mein 1 bit bhi change ki ya corrupt ki, toh decryption ke waqt Web Crypto tag check fail kar deta hai aur corrupted entry kabhi screen par render nahi hoti.

#### 3. Short English Answer
AES-256-GCM automatically attaches and verifies a 128-bit authentication tag bound to UID/itemId Additional Authenticated Data (AAD). Any single-bit corruption or substitution in the IV, ciphertext, wrapped key, or document path immediately triggers a cryptographic rejection.

#### 4. Technical Explanation
`unwrapVaultKey()` checks AAD `buildVaultConfigAad(uid)`, and `decryptVaultItem()` checks AAD `buildVaultItemAad(uid, itemId)`. `VaultContext.tsx` catches any per-item decryption failure and surfaces `corruptedCount` cleanly.

#### 5. Practical Example
`tests/vaultCrypto.test.ts` mutates one Base64 character in `wrappedKey` and `ciphertext` and swaps `itemId` from `item-1` to `item-2`—all are rejected cleanly.

#### 6. Possible Cross-Question
**Q:** What would happen with plain AES-CBC without HMAC?  
**A:** Bit-flipped ciphertexts could silently decrypt into corrupted characters or fall victim to padding-oracle attacks without authentication.

#### 7. Implementation Status
Implemented and tested

---

### Question 8
#### 1. Examiner Question
Can encryption protect users against malware or malicious browser extensions?

#### 2. Simple Hinglish Answer
Ma'am, bilkul nahi. Encryption sirf database at-rest aur network in-transit data ko bachati hai. Agar user ke computer par keylogger malware hai ya browser mein malicious extensionPage DOM read kar raha hai, toh woh unlocked screen ya keyboard typing ko directly capture kar sakta hai. Security Center mein iski saf warning aur browser hygiene guidance di gayi hai.

#### 3. Short English Answer
No. Client-side encryption protects stored cloud data and network transit, but active keyloggers or malicious browser extensions with page access can capture keystrokes, clipboard passwords, or unlocked React RAM state directly on the host device.

#### 4. Technical Explanation
Browser Web Crypto protects cryptographic handles (`extractable: false` DEK), but rendered UI inputs (`CredentialList.tsx`) and user keystrokes live inside the browser process boundary.

#### 5. Practical Example
A malicious extension hooking `navigator.clipboard.writeText` captures any copied password immediately upon clicking `"Copy"`.

#### 6. Possible Cross-Question
**Q:** Why use client-side encryption then?  
**A:** Because database breaches, curious hosting admins, and server compromises happen remotely—endpoint malware requires complementary OS security, CSP headers, and clean extensions.

#### 7. Implementation Status
Implemented and tested

---

### Question 9
#### 1. Examiner Question
How do Firestore Security Rules prevent users from accessing each other's vaults?

#### 2. Simple Hinglish Answer
Ma'am, `firestore.rules` har user ko `users/{userId}` folder mein lock karta hai aur `isOwner(userId)` verify karta hai ki `request.auth != null && request.auth.uid == userId`. Saath hi wildcard rule sab kuch default deny karta hai aur `hasOnly(...)` sirf encrypted ciphertext fields allow karta hai. Isko humne Firestore Emulator test aur live Firebase project dono par verify kiya hai.

#### 3. Short English Answer
`firestore.rules` isolates documents under `users/{userId}/...` using `request.auth != null && request.auth.uid == userId`, denies all unmatched paths (`if false`), and uses `hasOnly(...)` + type checks to reject any plaintext schema tampering.

#### 4. Technical Explanation
Verified in `tests/firestoreRules.test.mjs` (4/4 passing tests against Firestore Emulator) confirming cross-user read, update, delete, unauthenticated read, and plaintext writes all receive HTTP `403`.

#### 5. Practical Example
Even if User A tries reading `users/userB/vaultItems/item-1` from a custom curl script with User A's ID token, Firestore rejects it with `PERMISSION_DENIED`.

#### 6. Possible Cross-Question
**Q:** Why set `allow delete: if false;` on `vaultMetadata/config`?  
**A:** Deleting the wrapped DEK while encrypted `vaultItems` still exist would permanently orphan all saved credentials.

#### 7. Implementation Status
Implemented and tested

---

### Question 10
#### 1. Examiner Question
What happens if someone steals an encrypted backup file?

#### 2. Simple Hinglish Answer
Ma'am, agar chor ke haath `securepass-backup-*.json` file lag bhi jaye, toh andar zero plaintext password ya passphrase milega. Saare passwords ek fresh 256-bit backup DEK se AES-256-GCM encrypted hote hain jo user ke Backup Passphrase + 600,000 PBKDF2 rounds se wrapped hai. Bas agar backup passphrase weak ho, toh offline guessing risk rehta hai—isliye kam se kam 10 characters enforce hain.

#### 3. Short English Answer
A stolen `securepass-backup-*.json` file reveals zero plaintext credentials or passphrases—only salt, nonces, wrapped backup DEK, and AES-GCM ciphertext. Only weak user-chosen backup passphrases remain vulnerable to offline guessing attacks.

#### 4. Technical Explanation
`createEncryptedBackup()` (`src/lib/vaultBackup.ts`) enforces `MIN_BACKUP_PASSPHRASE_LENGTH = 10`, derives a fresh KEK with 600,000 PBKDF2 rounds, and wraps a dedicated backup DEK with AAD `"securepass-backup:v2"`.

#### 5. Practical Example
`tests/vaultBackup.test.ts` Test #1 scans the entire serialized JSON output to prove zero leaked secret values or passphrases appear anywhere.

#### 6. Possible Cross-Question
**Q:** What if the thief modifies one byte of the JSON backup before returning it?  
**A:** `decryptEncryptedBackup()` fails GCM tag validation and aborts before writing anything to Firestore.

#### 7. Implementation Status
Implemented and tested

---

## Section B: Encryption & Key Management (Q11–Q20)

### Question 11
#### 1. Examiner Question
What are encryption and decryption? How does SecurePass use them?

#### 2. Simple Hinglish Answer
Ma'am, encryption ka matlab hai readable plaintext ko mathematical key se unreadable ciphertext banana, aur decryption ka matlab sahi key se wapas plaintext nikalna. SecurePass mein dono operations browser ke built-in Web Crypto API (`crypto.subtle`) ke andar chalte hain taaki Firebase server kabhi plaintext password dekh hi na sake.

#### 3. Short English Answer
Encryption converts plaintext into unreadable ciphertext using a secret key, while decryption recovers plaintext for authorized keyholders. SecurePass runs both exclusively in the browser via W3C Web Crypto before writing to or after reading from Firestore.

#### 4. Technical Explanation
`encryptVaultItem()` and `decryptVaultItem()` in `src/lib/vaultCrypto.ts` convert `VaultSecretData` JSON to/from Base64 `AES-GCM` envelopes using the in-memory DEK.

#### 5. Practical Example
Saving a GitHub credential transforms `{ title: "GitHub", password: "..." }` into unreadable Base64 bytes prior to network transmission.

#### 6. Possible Cross-Question
**Q:** Why encrypt in browser JavaScript instead of a Next.js API route?  
**A:** Sending plaintext to a Next.js API server breaks zero-knowledge privacy because server memory/logs could observe secrets.

#### 7. Implementation Status
Implemented and tested

---

### Question 12
#### 1. Examiner Question
What is AES-256-GCM and why is it used?

#### 2. Simple Hinglish Answer
Ma'am, AES-256-GCM matlab Advanced Encryption Standard with 256-bit key in Galois/Counter Mode. Humne ise choose kiya kyunki yeh data hide karne ke saath-saath 128-bit authentication tag se integrity check bhi karta hai—matlab kisi ne tampering ki ya galat key lagayi toh decryption turant reject ho jaati hai.

#### 3. Short English Answer
AES-256-GCM is an Authenticated Encryption with Associated Data (AEAD) cipher using 256-bit keys. It ensures confidentiality, detects tampering via its 128-bit tag, binds contextual AAD metadata, and executes natively in browser Web Crypto.

#### 4. Technical Explanation
Configured with `AES_KEY_BITS = 256`, `IV_LENGTH_BYTES = 12`, and `AES_GCM_TAG_BYTES = 16` across `vaultCrypto.ts` and `vaultBackup.ts`.

#### 5. Practical Example
One wrong character in the Master Passphrase causes `crypto.subtle.unwrapKey` to throw `OperationError` cleanly.

#### 6. Possible Cross-Question
**Q:** What breaks if an IV/Nonce repeats under the same AES-GCM key?  
**A:** Nonce reuse under one GCM key catastrophically compromises confidentiality and authentication integrity, so SecurePass calls `crypto.getRandomValues(12)` freshly on every single write.

#### 7. Implementation Status
Implemented and tested

---

### Question 13
#### 1. Examiner Question
What is the difference between Firebase login passwords and master passphrases?

#### 2. Simple Hinglish Answer
Ma'am, Firebase login password sirf user authentication ke liye Firebase servers par verify hota hai (aur email se reset ho sakta hai). Jabki Vault Master Passphrase kabhi server par nahi jaata—yeh sirf browser mein locally KEK banane ke liye use hota hai jo vault DEK unwrap karta hai.

#### 3. Short English Answer
The Firebase login password proves account identity to Firebase Auth servers and supports email resets, whereas the Vault Master Passphrase never leaves the client browser and is used solely to derive the PBKDF2 key-wrapping key for the vault DEK.

#### 4. Technical Explanation
`login/page.tsx` authenticates via Firebase Auth; separately, `VaultGate.tsx` invokes `setupVault()` / `unlockVault()` locally via Web Crypto.

#### 5. Practical Example
Even after resetting an account password or signing in via Google, the vault stays locked until the Master Passphrase is entered.

#### 6. Possible Cross-Question
**Q:** Can the app technically verify whether a user accidentally chose the exact same string for both?  
**A:** Not cleanly on Google/OAuth login and ideally not recommended post-login; clear UI guidance urges users to choose an independent passphrase (`>= 10` characters).

#### 7. Implementation Status
Implemented and tested

---

### Question 14
#### 1. Examiner Question
What are DEK and KEK, and why use two keys?

#### 2. Simple Hinglish Answer
Ma'am, **DEK** (Data Encryption Key) ek random 256-bit key hai jo saare passwords encrypt karti hai, aur **KEK** (Key Encryption Key) Master Passphrase se PBKDF2 ke through bankar us DEK ko wrap karti hai. Do keys ke 2 fayde hain: pehla, 500 items unlock karne par bhi PBKDF2 sirf 1 baar chalti hai; doosra, future passphrase change mein sirf `wrappedKey` re-wrap karna padega, poora database dubara encrypt nahi karna padega.

#### 3. Short English Answer
The **DEK** randomly encrypts vault records, while the **KEK** (derived from Master Passphrase via PBKDF2) wraps only the DEK envelope. This two-tier hierarchy restricts slow KDF computation to once per unlock and enables future master passphrase rotation without re-encrypting every stored entry.

#### 4. Technical Explanation
Implemented in `createVaultConfigEnvelope()` and `unwrapVaultKey()` (`src/lib/vaultCrypto.ts`), returning the unwrapped DEK marked `extractable: false`.

#### 5. Practical Example
Unlocking runs PBKDF2 once (`~395–501 ms`) to unwrap the DEK, after which dozens of saved credentials decrypt in milliseconds.

#### 6. Possible Cross-Question
**Q:** Why mark the unwrapped DEK `extractable: false`?  
**A:** To prevent JavaScript from exporting raw key material bytes out of the Web Crypto `CryptoKey` handle via `exportKey()`.

#### 7. Implementation Status
Implemented and tested

---

### Question 15
#### 1. Examiner Question
What is PBKDF2-SHA-256 and why use 600,000 iterations?

#### 2. Simple Hinglish Answer
Ma'am, PBKDF2-SHA-256 human passphrase ko strong 256-bit key mein stretch karta hai. OWASP ki latest guideline PBKDF2-SHA-256 ke liye `600,000` iterations recommend karti hai taaki attacker ka offline brute-force `6x` slow ho jaye (hamare purane 100,000 draft ke comparison mein), jabki real user ko unlock mein sirf ~400–500 milliseconds lagte hain.

#### 3. Short English Answer
PBKDF2-HMAC-SHA-256 stretches user passphrases using a 128-bit salt and `600,000` rounds matching OWASP guidance. It slows attacker brute-force attempts 6× compared to legacy 100k counts while keeping legitimate browser unlocks around ~400–500 ms.

#### 4. Technical Explanation
`VAULT_KDF_ITERATIONS = 600_000` in `src/lib/vaultCrypto.ts`; benchmarked cleanly in `tests/vaultCrypto.test.ts` (`~396–501 ms` in Node 22 Web Crypto).

#### 5. Practical Example
Testing 1,000,000 guessed passphrases requires `600 billion` SHA-256 compression operations rather than simple instant hashes.

#### 6. Possible Cross-Question
**Q:** Why not use Argon2id?  
**A:** Argon2id has superior GPU memory-hardness, which is a documented trade-off, whereas W3C Web Crypto supports PBKDF2 natively with zero external WASM crypto dependencies.

#### 7. Implementation Status
Implemented and tested

---

### Question 16
#### 1. Examiner Question
What is the difference between a salt and an IV?

#### 2. Simple Hinglish Answer
Ma'am, **Salt** (`128-bit` random) PBKDF2 mein lagta hai taaki same passphrase rakhne wale do users ki keys alag banein aur precomputed attacks fail hon. **IV / Nonce** (`96-bit` random) AES-GCM mein har password write par naya banta hai taaki ek hi password do baar encrypt hone par bhi alag ciphertext aaye.

#### 3. Short English Answer
A **Salt** (`16` bytes) randomizes PBKDF2 derivation per vault/backup so identical passphrases produce different KEKs. An **IV/Nonce** (`12` bytes) is generated freshly per AES-GCM write so encrypting identical secrets with the same DEK never repeats ciphertext.

#### 4. Technical Explanation
`SALT_LENGTH_BYTES = 16` and `IV_LENGTH_BYTES = 12` in `src/lib/vaultCrypto.ts`, tested for non-determinism in `tests/vaultCrypto.test.ts` #5.

#### 5. Practical Example
Saving `"SamePass123"` twice creates completely distinct `iv` and `ciphertext` strings in Firestore.

#### 6. Possible Cross-Question
**Q:** Can salt and IV be stored unencrypted in Firestore?  
**A:** Yes—neither requires secrecy; only uniqueness/randomness matters.

#### 7. Implementation Status
Implemented and tested

---

### Question 17
#### 1. Examiner Question
What is an authentication tag?

#### 2. Simple Hinglish Answer
Ma'am, authentication tag ek 128-bit (16-byte) cryptographic integrity proof hai jo AES-GCM ciphertext ke saath attach karta hai. Yeh check karta hai ki database ya transfer mein ciphertext aur AAD (`uid`, `itemId`) mein bilkul badlav nahi hua—tag fail hote hi decryption reject ho jaati hai.

#### 3. Short English Answer
An authentication tag is a 128-bit MAC produced automatically by AES-GCM over the ciphertext and AAD. Decryption checks this tag first and immediately throws an integrity failure on wrong keys or tampered bytes.

#### 4. Technical Explanation
`AES_GCM_TAG_BYTES = 16` explains why wrapped 256-bit DEKs are validated as `48` raw bytes (`32` key + `16` tag) in `validateVaultConfigEnvelope()`.

#### 5. Practical Example
Swapping one credential document into another item ID triggers AAD/tag failure (`Could not decrypt credential`).

#### 6. Possible Cross-Question
**Q:** What goes inside your AAD strings?  
**A:** `securepass:vault-config:v2:{uid}` for DEK wrapping and `securepass:vault-item:v2:{uid}:{itemId}` for credential items (`securepass-backup:v2` for exports).

#### 7. Implementation Status
Implemented and tested

---

### Question 18
#### 1. Examiner Question
What is the difference between hashing, encoding, and encryption?

#### 2. Simple Hinglish Answer
Ma'am, **Encoding (Base64)** bina key ke format badalta hai taaki bytes JSON mein store ho sakein; **Hashing (SHA-256)** one-way fingerprint hai jo wapas reverse nahi hoti; aur **Encryption (AES-256-GCM)** two-way lock hai jisse sahi key se wapas password nikala ja sakta hai.

#### 3. Short English Answer
**Encoding** (Base64) converts formats reversibly without keys; **Hashing** (SHA-256 inside PBKDF2/Auth) is irreversible one-way digesting; **Encryption** (AES-256-GCM) reversibly protects secrets using secret keys so saved passwords can still be viewed later.

#### 4. Technical Explanation
`bytesToBase64()` encodes binary buffers for Firestore JSON; `PBKDF2-SHA256` hashes passphrases iteratively; `AES-GCM` encrypts/decrypts credentials.

#### 5. Practical Example
Base64 is only applied *after* AES-256-GCM finishes encrypting, never as a substitute for encryption.

#### 6. Possible Cross-Question
**Q:** Why not hash user website passwords with SHA-256 instead of encrypting them?  
**A:** Hashing is irreversible—a password manager user needs to recover and copy their Gmail or bank password later!

#### 7. Implementation Status
Implemented and tested

---

### Question 19
#### 1. Examiner Question
How are credentials encrypted before being saved in Firestore?

#### 2. Simple Hinglish Answer
Ma'am, Save click karte hi `createEncryptedVaultItem()` pehle browser mein hi `crypto.randomUUID()` se item ID aur naya 96-bit IV banata hai, phir `{ title, url, username, password, notes }` JSON ko DEK + AAD ke saath AES-256-GCM encrypt karta hai, aur Firestore ko sirf `{ version, iv, ciphertext, timestamps }` bhejta hai.

#### 3. Short English Answer
Before touching Firestore, `createEncryptedVaultItem()` allocates a client UUID, draws a fresh 96-bit IV, encrypts `{ title, url, username, password, notes }` together under the memory DEK and `uid:itemId` AAD, and writes only `{ version, iv, ciphertext, createdAt, updatedAt }`.

#### 4. Technical Explanation
Implemented in `src/lib/vaultService.ts` calling `encryptVaultItem()` (`src/lib/vaultCrypto.ts`) and Firebase modular `setDoc` / `updateDoc`.

#### 5. Practical Example
Inspecting Firestore Console after saving `"LinkedIn"` shows zero `"LinkedIn"` text anywhere in document fields.

#### 6. Possible Cross-Question
**Q:** Why generate the UUID on the client instead of using `addDoc()`?  
**A:** Generating `itemId` upfront lets us bind it inside AES-GCM AAD before writing to Firestore in one single `setDoc()`.

#### 7. Implementation Status
Implemented and tested

---

### Question 20
#### 1. Examiner Question
How does the vault validate the master passphrase without storing it?

#### 2. Simple Hinglish Answer
Ma'am, hum passphrase ya uska fast hash kahin store hi nahi karte. Unlock karte waqt browser Firestore se salt aur `wrappedKey` lata hai, entered passphrase se KEK derive karta hai, aur `unwrapKey()` chalata hai: sahi passphrase par 128-bit GCM auth tag pass hokar DEK khul jaati hai; galat hone par tag fail hota hai aur error aa jaata hai.

#### 3. Short English Answer
SecurePass verifies the Master Passphrase via **authenticated key unwrapping**: `unwrapVaultKey()` derives the candidate KEK from the entered passphrase and stored salt, then verifies the 128-bit GCM tag on `wrappedKey` without ever storing a passphrase hash.

#### 4. Technical Explanation
Implemented in `unwrapVaultKey()` (`src/lib/vaultCrypto.ts`) with pre-checks in `validateVaultConfigEnvelope()` (version `2`, `PBKDF2-SHA256`, `48`-byte wrapped key).

#### 5. Practical Example
Changing even one symbol in the Master Passphrase rejects `unwrapKey()` immediately with zero partial leakage.

#### 6. Possible Cross-Question
**Q:** Why not save `SHA-256(masterPassphrase)` in Firestore to fail fast on wrong input?  
**A:** Saving a fast hash creates an easy offline cracking target without needing to attack PBKDF2 key wrapping.

#### 7. Implementation Status
Implemented and tested

---

## Section C: Firebase & Database (Q21–Q28)

### Question 21
#### 1. Examiner Question
What is the difference between Firebase Authentication and Cloud Firestore?

#### 2. Simple Hinglish Answer
Ma'am, **Firebase Auth** sirf user ki identity aur login handle karta hai (email/password, Google OAuth, email verification, `uid`), jabki **Cloud Firestore** ek NoSQL database hai jisme har `uid` ke encrypted vault metadata aur credentials documents save hote hain.

#### 3. Short English Answer
Firebase Authentication manages user identity, credentials, OAuth providers, and signed JWT ID tokens (`uid`), while Cloud Firestore stores each user's encrypted JSON documents isolated by Security Rules referencing `request.auth.uid`.

#### 4. Technical Explanation
Initialized in `src/lib/firebase.ts` via modular `getAuth(app)` and `getFirestore(app)`; consumed by `AuthContext.tsx` and `vaultService.ts`.

#### 5. Practical Example
Accounts appear in Firebase **Authentication → Users**, while ciphertexts appear under **Firestore Database → `users/{uid}/vaultItems`**.

#### 6. Possible Cross-Question
**Q:** Deleting an Auth user automatically deletes their Firestore documents?  
**A:** No—deleting the Auth user blocks future login/rules access (`request.auth` fails), while cleaning up Firestore documents requires explicit deletion or a backend trigger.

#### 7. Implementation Status
Implemented and tested

---

### Question 22
#### 1. Examiner Question
Why use Firebase with Next.js rather than implement a custom Python backend immediately?

#### 2. Simple Hinglish Answer
Ma'am, hamari first priority ek genuinely working zero-knowledge vault time par deliver karna tha. Next.js + Firebase Auth + Firestore + browser Web Crypto ke saath hume production-grade identity, Google Sign-In, rules enforcement, aur zero server plaintext maintenance mila. Custom Python backend future mein optional Admin SDK token revocation ya breach lookup ke liye add kiya ja sakta hai.

#### 3. Short English Answer
Because vault cryptography runs entirely inside the browser (`Web Crypto API`), a serverless Firebase + Next.js stack avoids server plaintext handling and duplicate auth boilerplate while allowing future backend extensions if Admin SDK endpoints are needed.

#### 4. Technical Explanation
Auth lives cleanly in `AuthContext.tsx` and Firestore CRUD in `vaultService.ts`; server-side Admin operations remain honestly scoped for Phase B in `16-future-implementation-roadmap.md`.

#### 5. Practical Example
No password strings ever pass through Next.js API routes or custom servers.

#### 6. Possible Cross-Question
**Q:** What trade-off came from having no custom Admin backend yet?  
**A:** Cross-device remote session revocation and server-configured MFA management cannot run solely from browser clients.

#### 7. Implementation Status
Implemented and tested

---

### Question 23
#### 1. Examiner Question
What are Firestore Security Rules and `request.auth.uid`?

#### 2. Simple Hinglish Answer
Ma'am, Firestore Security Rules Google ke servers par har read/write request check karte hain—browser JS ko bypass karke API call karne par bhi yeh chalte hain. `request.auth.uid` verified Auth token ki user ID hoti hai, aur `firestore.rules` verify karta hai ki owner match ho aur sirf valid encrypted schema save ho.

#### 3. Short English Answer
Firestore Security Rules execute server-side on Google infrastructure before any read or write completes. `request.auth.uid` contains the caller's verified JWT user ID, which `firestore.rules` enforces alongside `hasOnly(...)` schema validation.

#### 4. Technical Explanation
`firestore.rules` validates ownership (`isOwner(userId)`), PBKDF2 bounds (`100000–5000000`), ciphertext bounds (`<= 32768`), immutable `createdAt`, and non-deletable `vaultMetadata/config`.

#### 5. Practical Example
Sending `{ password: "plaintext" }` directly via SDK/REST triggers server `403 PERMISSION_DENIED`.

#### 6. Possible Cross-Question
**Q:** Can a user edit `request.auth.uid` in browser memory to read someone else's data?  
**A:** No—`request.auth` is extracted on Google servers from a cryptographically signed RS256 Firebase ID token.

#### 7. Implementation Status
Implemented and tested

---

### Question 24
#### 1. Examiner Question
Does resetting a Firebase account password unlock the encrypted vault?

#### 2. Simple Hinglish Answer
Ma'am, bilkul nahi! `"Forgot password?"` sirf Firebase account ka login password email link ke through reset karta hai. Login karne ke baad bhi saved vault decrypt karne ke liye purana Master Passphrase dalna hi padega.

#### 3. Short English Answer
No. Resetting the Firebase login password via `sendPasswordResetEmail()` restores only account sign-in access; the encrypted DEK inside `vaultMetadata/config` remains locked under the original Master Passphrase.

#### 4. Technical Explanation
`login/page.tsx` warns visibly inside the reset box, and `VaultContext.tsx` enforces `unwrapVaultKey()` independently of Auth resets.

#### 5. Practical Example
Even after resetting login access via Gmail link, opening `/dashboard` shows `"Unlock Your Vault"`.

#### 6. Possible Cross-Question
**Q:** Why provide "Forgot password?" then?  
**A:** Users who forget their account password (or switch emails/devices) still regain access to open and unlock their vault using their remembered Master Passphrase or backup.

#### 7. Implementation Status
Implemented and tested

---

### Question 25
#### 1. Examiner Question
What does `onAuthStateChanged()` do?

#### 2. Simple Hinglish Answer
Ma'am, `onAuthStateChanged()` Firebase Auth ka live listener hai jo page reload par user session restore karta hai aur logout/account switch par turant trigger hota hai. Hamare `AuthContext.tsx` mein jab bhi `uid` change hota hai, yeh synchronously registered vault cleanup hooks chala kar memory wipe kar deta hai.

#### 3. Short English Answer
`onAuthStateChanged()` observes real-time authentication state transitions, restores persisted Firebase sessions across refreshes, and drives our UID-change guard in `AuthContext.tsx` to invoke registered vault/timer cleanup hooks immediately.

#### 4. Technical Explanation
In `src/context/AuthContext.tsx`, comparing `previousUidRef.current !== nextUid` triggers `runCleanupListeners()`, clearing `VaultContext` RAM and `SessionContext` timers cleanly.

#### 5. Practical Example
If User A logs out or switches to Google User B, zero items from User A can linger in React memory.

#### 6. Possible Cross-Question
**Q:** Why render `"Loading session..."` while `onAuthStateChanged` finishes mounting?  
**A:** Waiting for `loading === false` avoids wrongly bouncing already authenticated users back to `/login` during initial mount.

#### 7. Implementation Status
Implemented and tested

---

### Question 26
#### 1. Examiner Question
What happens during an internet outage?

#### 2. Simple Hinglish Answer
Ma'am, internet band hone par app crash nahi hota aur kabhi fake success nahi dikhata. Firestore calls network error message dikha dete hain ki change cloud mein save nahi hua, aur `"Retry Connection"` button milta hai. Pure client tools jaise Password Generator aur Encryption Lab offline bhi chalte rehte hain.

#### 3. Short English Answer
During connectivity loss, `vaultService.ts` maps Firestore errors to honest warnings so users know writes failed without losing state or writing plaintext locally. Local tools (`/generator`, `/dashboard/crypto-demo`) continue operating normally.

#### 4. Technical Explanation
`getFirestoreErrorMessage()` (`src/lib/vaultService.ts`) handles `unavailable` cleanly before state updates; `VaultGate.tsx` offers `reloadVaultMetadata()`.

#### 5. Practical Example
Adding a record while offline keeps the modal open with a network failure notice rather than closing falsely.

#### 6. Possible Cross-Question
**Q:** Why didn't you enable persistent IndexedDB offline cache for Firestore?  
**A:** Disabling offline write queueing avoids deceptive "saved" UI states and avoids keeping persistent encrypted copies outside explicit user-initiated backup files.

#### 7. Implementation Status
Implemented *(coded in `vaultService.ts` / `VaultGate.tsx`; offline browser simulation not executed separately)*

---

### Question 27
#### 1. Examiner Question
How can deleted Firestore records be recovered?

#### 2. Simple Hinglish Answer
Ma'am, jab user `DeleteConfirmModal` mein Delete confirm karta hai, toh Firestore se `deleteDoc()` permanently record delete kar deta hai (koi cloud trash bin nahi hota). Agar galti se delete ho jaye, toh sirf pehle se exported **Encrypted JSON Backup** se Security Center mein restore kiya ja sakta hai.

#### 3. Short English Answer
Credential deletion executes permanent Firestore `deleteDoc()` behind a confirmation modal. Recovery is only possible by importing an off-device encrypted JSON backup (`vaultBackup.ts`), which restores missing records without overwriting existing entries.

#### 4. Technical Explanation
`deleteEncryptedVaultItem()` runs `deleteDoc()` (`src/lib/vaultService.ts`); `importCredentials()` (`VaultContext.tsx`) compares `(title, url, username)` to skip duplicates non-destructively.

#### 5. Practical Example
Restoring last week's `securepass-backup-*.json` brings back deleted entries (`added: 1, skipped: existing`) safely.

#### 6. Possible Cross-Question
**Q:** What if the user never made an encrypted backup before deleting?  
**A:** Then that credential cannot be recovered inside SecurePass.

#### 7. Implementation Status
Implemented and tested

---

### Question 28
#### 1. Examiner Question
Are Firebase Web SDK keys public or private?

#### 2. Simple Hinglish Answer
Ma'am, `.env.local` ki `NEXT_PUBLIC_FIREBASE_*` values public client identifiers hoti hain—browser app ko Firebase project se baat karne ke liye inki zaroorat hoti hai. Security inhe chhupane se nahi, balki **Firebase Auth tokens** aur **server-side `firestore.rules`** se aati hai. Haan, Firebase **Admin SDK private key JSON** strictly secret hoti hai—jise humne kabhi repo mein nahi rakha.

#### 3. Short English Answer
`NEXT_PUBLIC_FIREBASE_*` Web SDK values are intentionally public client identifiers delivered to user browsers. Access security relies on Firebase Auth and server-enforced `firestore.rules`, whereas Admin SDK service-account private keys must remain strictly confidential (and are absent from our client repo).

#### 4. Technical Explanation
Configured inside `src/lib/firebase.ts`; validated even against attackers knowing `projectId` via `firestore.rules` ownership checks.

#### 5. Practical Example
Inspecting `apiKey` in DevTools Network requests does not enable reading any user's `users/{uid}/vaultItems` collection.

#### 6. Possible Cross-Question
**Q:** Why keep `.env.local` ignored in `.gitignore` anyway?  
**A:** Clean environment separation across dev/team setups and safe configuration hygiene.

#### 7. Implementation Status
Implemented and tested

---

## Section D: Sessions & Device Security (Q29–Q35)

### Question 29
#### 1. Examiner Question
What is session-based authentication?

#### 2. Simple Hinglish Answer
Ma'am, session-based authentication ka matlab hai ki ek baar login karne ke baad har page click par email/password dobara nahi dalna padta—Firebase signed tokens session maintain rakhte hain. Lekin SecurePass mein humne privacy rule lagaya hai: Firebase login `F5` refresh par reh sakta hai, par **Vault Key** sirf React RAM mein rehti hai, toh refresh hote hi vault lock ho jaata hai jab tak Master Passphrase na daalein.

#### 3. Short English Answer
Session authentication preserves the user's verified login state across navigations and page reloads via Firebase tokens. In SecurePass, `AuthProvider` maintains account identity across refreshes while `VaultContext` holds the DEK strictly in RAM so refreshes automatically lock the vault.

#### 4. Technical Explanation
`onAuthStateChanged` restores Firebase user state on reload, while `VaultContext.tsx` initializes locked (`vaultKeyRef = null`) and `SessionProvider` enforces inactivity timers.

#### 5. Practical Example
Pressing `F5` on an unlocked vault keeps the user signed in at `/dashboard/vault` while immediately displaying `"Unlock Your Vault"`.

#### 6. Possible Cross-Question
**Q:** Why not persist the DEK in `sessionStorage` so `F5` doesn't lock the vault?  
**A:** Persisting keys in `sessionStorage` leaves secrets readable via disk artifacts or XSS; prioritizing memory-only volatility strengthens zero-knowledge isolation.

#### 7. Implementation Status
Implemented and tested

---

### Question 30
#### 1. Examiner Question
What is the difference between vault auto-lock and automatic logout?

#### 2. Simple Hinglish Answer
Ma'am, **Vault Auto-Lock (`60s` idle)** sirf RAM se DEK aur decrypted passwords delete karta hai—user Firebase account mein signed in rehta hai aur bas Master Passphrase daal kar wapas khol sakta hai. Jabki **Automatic Logout (`120s` idle ya `900s` max)** poora Firebase Auth session bhi `signOut()` kar deta hai aur `/login` par bhej deta hai.

#### 3. Short English Answer
**Vault auto-lock (`60s` idle)** clears volatile memory keys and decrypted credentials while preserving Firebase sign-in so users re-enter only their Master Passphrase. **Automatic logout (`120s` idle or `900s` max)** locks the vault and signs out Firebase Auth entirely.

#### 4. Technical Explanation
`evaluateSessionClock()` (`src/lib/sessionConfig.ts`) triggers `lockVault()` at `60s` and `performForcedLogout()` (`SessionContext.tsx`) at `120s` idle or `900s` total elapsed.

#### 5. Practical Example
Stepping away for 75 seconds shows `"Unlock Your Vault"`; stepping away for 2 minutes signs out to `/login?reason=idle`.

#### 6. Possible Cross-Question
**Q:** What appears at 105 seconds of inactivity?  
**A:** `SessionWarningModal` pops up (`15s` countdown) letting the user click `"Stay Signed In"` or `"Logout Now"`.

#### 7. Implementation Status
Implemented and tested

---

### Question 31
#### 1. Examiner Question
How do timeouts handle background tabs and sleeping devices?

#### 2. Simple Hinglish Answer
Ma'am, Chrome background tabs mein `setTimeout` ko slow kar deta hai aur laptop sleep mode mein timers pause ho jaate hain. Isse bachne ke liye hum wall-clock timestamps (`Date.now()`) `localStorage` mein save karte hain (sirf numbers, koi password nahi). Tab par wapas aane ya laptop wake hone par `visibilitychange` aur `focus` events immediately elapsed time check karke instant lock/logout chala dete hain.

#### 3. Short English Answer
Because browsers throttle timers in sleeping laptops and background tabs, `SessionContext.tsx` evaluates real wall-clock timestamps (`Date.now()`) on `visibilitychange`, `focus`, mount, and 1-second ticks so expired sessions force immediate lock/logout on wakeup.

#### 4. Technical Explanation
Tested inside `tests/sessionConfig.test.ts` #4 & #5 across simulated elapsed clock jumps (`lastActivityTs`, `sessionStartTs`).

#### 5. Practical Example
Waking a laptop locked for 30 minutes immediately logs out on tab focus before any stale unlocked DOM renders interactively.

#### 6. Possible Cross-Question
**Q:** Are any sensitive credentials saved in `localStorage` for these timers?  
**A:** Zero secrets—only numeric Unix millisecond timestamps (`securepass:session:start:{uid}`, `securepass:session:activity:{uid}`).

#### 7. Implementation Status
Implemented and tested *(timer unit logic tested + manual 60s/120s confirmed; OS multi-minute sleep not separately scripted)*

---

### Question 32
#### 1. Examiner Question
How does multi-tab logout synchronization work?

#### 2. Simple Hinglish Answer
Ma'am, agar user ne 2 browser tabs khol rakhe hain aur Tab 1 mein Logout dabata hai, toh Tab 1 `localStorage` mein logout timestamp likhta hai. Tab 2 `window.addEventListener("storage")` se yeh event sunte hi apni RAM keys wipe karke `signOut()` aur `/login` redirect chala deta hai. Activity timestamps bhi tabs ke beech sync rehte hain.

#### 3. Short English Answer
Sibling browser tabs in the same profile listen to `window.addEventListener("storage")` in `SessionContext.tsx`. Writing `securepass:session:logout` immediately triggers vault memory cleanup and Firebase sign-out across all open tabs.

#### 4. Technical Explanation
`performForcedLogout()` broadcasts `LOGOUT_BROADCAST_KEY` via `writeTimestamp()`, caught cleanly by sibling tabs listening to browser `StorageEvent`.

#### 5. Practical Example
Signing out in one tab automatically locks and signs out `/dashboard/vault` open in a second tab.

#### 6. Possible Cross-Question
**Q:** Does `storage` sync log out a completely different computer or Edge browser?  
**A:** No—`localStorage` `storage` events coordinate tabs sharing the same browser profile and origin only.

#### 7. Implementation Status
Implemented *(coded in `SessionContext.tsx`; separate multi-tab automated E2E not scripted)*

---

### Question 33
#### 1. Examiner Question
Does frontend logout invalidate an already stolen Firebase token?

#### 2. Simple Hinglish Answer
Ma'am, imaandari se bolein toh **Nahi**. Frontend `signOut()` current browser cookies, tokens aur RAM wipe karta hai—lekin agar kisi attacker ne pehle hi refresh/ID token chura liya hai, toh remote token revocation sirf Firebase Admin SDK server se `revokeRefreshTokens(uid)` call karke hi hota hai. Isliye hamare UI mein `"Logout This Device"` clearly likha hai.

#### 3. Short English Answer
No. Frontend `signOut()` ends the local browser session and clears memory, but cannot remotely revoke an already-extracted refresh token on Google servers without a trusted backend calling Firebase Admin SDK `revokeRefreshTokens()`.

#### 4. Technical Explanation
Documented transparently right above `"Logout This Device"` inside `src/app/dashboard/security/page.tsx`.

#### 5. Practical Example
Clicking `"Logout This Device"` cleanly secures the local machine, while true lost-device revocation requires a Phase B Admin backend endpoint.

#### 6. Possible Cross-Question
**Q:** Can an attacker holding an unexpired ID token decrypt saved passwords?  
**A:** No—Firestore rules only let them fetch encrypted blobs; decryption still requires the separate Master Passphrase.

#### 7. Implementation Status
Implemented and tested *(honestly scoped limitation documented in UI & docs)*

---

### Question 34
#### 1. Examiner Question
How are timeout values configured through `.env.local`?

#### 2. Simple Hinglish Answer
Ma'am, `.env.local` mein 4 `NEXT_PUBLIC_*` variables hain (`60s`, `120s`, `15s`, `900s`). `src/lib/sessionConfig.ts` ka `parseSessionConfig()` unhe positive integer regex aur safe bounds ke saath validate karta hai—taaki galat negative ya text value hone par bhi app crash na ho aur safe defaults par chal sake.

#### 3. Short English Answer
Four `NEXT_PUBLIC_*` environment variables configure vault lock (`60s`), idle logout (`120s`), warning (`15s`), and max cap (`900s`). `parseSessionConfig()` validates integer formats, safe clamping bounds, and `warningSeconds < idleLogoutSeconds`, falling back gracefully if misconfigured.

#### 4. Technical Explanation
Verified in `tests/sessionConfig.test.ts` #1–#2 and displayed transparently in `src/app/dashboard/settings/page.tsx`.

#### 5. Practical Example
Setting `NEXT_PUBLIC_IDLE_LOGOUT_SECONDS="invalid"` automatically falls back to `120` seconds instead of breaking JavaScript math with `NaN`.

#### 6. Possible Cross-Question
**Q:** Must the app restart/rebuild after editing `.env.local`?  
**A:** Yes—Next.js inlines `NEXT_PUBLIC_*` configuration at dev-server startup or production build time.

#### 7. Implementation Status
Implemented and tested

---

### Question 35
#### 1. Examiner Question
Why use both idle timeouts and absolute session expiry?

#### 2. Simple Hinglish Answer
Ma'am, **Idle Timeout (`120s`)** unattended devices par bachata hai jab user door chala jaye, lekin agar shared PC par koi mouse hilata rahe ya `"Stay Signed In"` dabata rahe toh idle timer reset hota rahega. Isliye **Absolute Max Session (`900s`)** zaroori hai—yeh 15 minute poore hote hi har haal mein force logout kar deta hai.

#### 3. Short English Answer
Idle timeouts protect idle sessions, whereas the `900s` absolute cap limits total authenticated session lifetime regardless of user activity. Clicking `"Stay Signed In"` resets inactivity only and never extends `sessionStartTs`.

#### 4. Technical Explanation
Verified in `tests/sessionConfig.test.ts` #6 (`maxSessionMs` supersedes active state) and visually displayed inside `SessionWarningModal.tsx`.

#### 5. Practical Example
Repeatedly clicking `"Stay Signed In"` keeps a session alive until minute 15 (`900s`), when `/login?reason=max-session` triggers unconditionally.

#### 6. Possible Cross-Question
**Q:** How does the warning modal avoid misleading the user near the 15-minute cap?  
**A:** It takes `Math.min(idleRemainingSeconds, maxSessionRemainingSeconds)` so remaining time never exaggerates.

#### 7. Implementation Status
Implemented and tested

---

## Section E: Encrypted Backup & Two-Factor Authentication (Q36–Q41)

### Question 36
#### 1. Examiner Question
How does encrypted backup export work?

#### 2. Simple Hinglish Answer
Ma'am, jab vault unlocked hota hai, Security Center mein user alag Backup Passphrase (min 10 chars) daal kar backup JSON download kar sakta hai. Browser naya salt, naya 256-bit backup DEK aur 600,000 PBKDF2 rounds chala kar saare items AES-256-GCM se encrypt karta hai (`securepass-backup` v2). Koi plaintext ya live vault key file mein save nahi hoti.

#### 3. Short English Answer
While unlocked, `createEncryptedBackup()` generates a dedicated salt, a dedicated 256-bit backup DEK, and encrypts credentials with AES-256-GCM (`AAD: "securepass-backup:v2"`) into a portable JSON bundle containing zero plaintext secrets or live vault keys.

#### 4. Technical Explanation
Implemented in `src/lib/vaultBackup.ts` and triggered from `src/app/dashboard/security/page.tsx`; verified by `tests/vaultBackup.test.ts`.

#### 5. Practical Example
Opening an exported `securepass-backup-2026-12-01.json` reveals only KDF metadata, `wrappedKey`, and encrypted `payload` ciphertexts.

#### 6. Possible Cross-Question
**Q:** Why not export Firestore ciphertext documents directly?  
**A:** Firestore items are cryptographically bound (`AAD`) to the original UID and live master passphrase; an independent backup envelope lets users restore cleanly into a brand-new account if needed.

#### 7. Implementation Status
Implemented and tested

---

### Question 37
#### 1. Examiner Question
What happens if the backup is corrupted or the wrong passphrase is entered?

#### 2. Simple Hinglish Answer
Ma'am, restore ke waqt code Firestore touch karne se pehle JSON size (`max 5 MB`), schema version (`v2`), authentication tag aur itemCount verify karta hai. Galat passphrase ya 1 character tamper hone par bhi restore immediately error dekar ruk jaata hai, aur duplicate items ko overwrite nahi karta.

#### 3. Short English Answer
`parseEncryptedBackupJson()` and `decryptEncryptedBackup()` enforce the `5 MB` limit, v2 schema checks, AES-GCM tag integrity, and item-count equality before writing anything to Firestore. Existing `(title, url, username)` duplicates are skipped cleanly rather than overwritten.

#### 4. Technical Explanation
Verified in `tests/vaultBackup.test.ts` #3–#5 and `importCredentials()` (`src/context/VaultContext.tsx`).

#### 5. Practical Example
Flipping a single character in `payload.ciphertext` displays `"Backup integrity verification failed"` with zero changes written to Firestore.

#### 6. Possible Cross-Question
**Q:** What if someone trims records from ciphertext JSON or alters `itemCount`?  
**A:** Either GCM decryption fails or `decryptedRecords.length !== backup.itemCount` aborts restoration safely.

#### 7. Implementation Status
Implemented and tested

---

### Question 38
#### 1. Examiner Question
Why is TOTP 2FA not yet implemented despite being in the project title?

#### 2. Simple Hinglish Answer
Ma'am, title synopsis ke hisaab se tha, lekin jab humne live Firebase project `pass-c6c3a` par real TOTP MFA implement karne ki koshish ki, toh pata chala ki Firebase `TotpMultiFactorGenerator` sirf **Firebase Authentication with Identity Platform** upgrade par chalta hai—jisme billing/plan change lagta hai (`Billing Enabled: No`). Humne fake JS OTP banana reject kiya aur Security Center + docs mein honestly `"Prerequisite Pending"` bataya hai.

#### 3. Short English Answer
Real Firebase TOTP MFA requires upgrading `pass-c6c3a` to Firebase Authentication with Identity Platform, which involves billing/project changes not enabled on our current Spark project (`Billing Enabled: No`). Rather than faking insecure JavaScript OTPs, we documented the blocker transparently and left `"Prerequisite Pending"` badges.

#### 4. Technical Explanation
Verified via Firebase MCP on `pass-c6c3a` and documented in `docs/FINAL-PROJECT-2026/09-google-login-and-mfa.md` and `src/app/dashboard/security/page.tsx`. Email Verification (an MFA prerequisite) is already built.

#### 5. Practical Example
Security Center displays `"Prerequisite Pending"` and explains the Identity Platform prerequisite instead of showing a fake OTP QR card.

#### 6. Possible Cross-Question
**Q:** Why not build your own `otplib` TOTP check inside Firestore + React?  
**A:** Storing TOTP secrets in client-readable Firestore or checking 6 digits inside React state is trivially bypassed via browser DevTools or direct Firebase Auth API calls.

#### 7. Implementation Status
Blocked (`Prerequisite Pending` — Identity Platform upgrade required)

---

### Question 39
#### 1. Examiner Question
What is the difference between OTP and TOTP?

#### 2. Simple Hinglish Answer
Ma'am, **OTP** koi bhi single-use password hai (jaise SMS ya email par aane wala code), jabki **TOTP** (Time-Based One-Time Password, RFC 6238) shared secret key + current 30-second time window se offline authenticator app mein har 30s par naya code generate karta hai—bina mobile signal ya SMS leak ke.

#### 3. Short English Answer
**OTP** refers generally to any single-use code (SMS, email, hardware), whereas **TOTP** (RFC 6238) computes rotating 6-digit codes offline every 30 seconds from a shared secret and synchronized clock, avoiding SMS SIM-swapping risks.

#### 4. Technical Explanation
Firebase Identity Platform `TotpMultiFactorGenerator` verifies RFC 6238 time-step codes server-side before minting full MFA-authenticated JWT tokens.

#### 5. Practical Example
Google Authenticator works even in Airplane Mode because TOTP derives time-based HMAC hashes locally once enrolled.

#### 6. Possible Cross-Question
**Q:** Why is authenticator TOTP safer than SMS OTP?  
**A:** SMS messages can be hijacked through SIM swapping or SS7 interception, whereas TOTP secrets remain on the physical authenticator app.

#### 7. Implementation Status
Blocked *(conceptual readiness implemented via Email Verification; TOTP backend blocked on Identity Platform)*

---

### Question 40
#### 1. Examiner Question
How is SecurePass different from Google Authenticator and Microsoft Authenticator?

#### 2. Simple Hinglish Answer
Ma'am, Google aur Microsoft Authenticator sirf **2FA token apps** hain jo logins ke liye 30-second OTP generate karti hain—woh password store/generate karne wala vault nahi hain. Jabki **SecurePass** ek encrypted password vault + unbiased password generator hai, jo khud future mein Authenticator apps ko apne second-factor lock ke roop mein use karega.

#### 3. Short English Answer
Authenticator apps generate 2FA codes for accounts you log into, whereas SecurePass is a zero-knowledge encrypted credential vault and generator. Once TOTP MFA is enabled on Firebase Identity Platform, an authenticator app protects logins *into* SecurePass itself.

#### 4. Technical Explanation
SecurePass handles encrypted credential persistence (`vaultService.ts`), unbiased random generation (`passwordGenerator.ts`), and backups (`vaultBackup.ts`), whereas RFC 6238 TOTP apps act strictly as external second-factor authenticators.

#### 5. Practical Example
Users store unique random 16-character passwords for 30 websites inside SecurePass and verify access with Authenticator codes at login.

#### 6. Possible Cross-Question
**Q:** Should users save 2FA TOTP seeds inside the exact same vault holding those passwords?  
**A:** Keeping primary passwords and 2FA authenticators separated protects against a single compromised vault unlocking both factors simultaneously.

#### 7. Implementation Status
Implemented & Planned *(vault & generator ready; TOTP enrollment blocked on Identity Platform)*

---

### Question 41
#### 1. Examiner Question
How would you recover if the authenticator device is lost?

#### 2. Simple Hinglish Answer
Ma'am, real TOTP setup mein recovery ke do safe tarike hote hain: enrollment ke waqt offline **single-use recovery codes** generate karke print/save karwana, ya strict identity verification ke baad backend **Firebase Admin SDK** se `unenroll()` chalana. Bina verification frontend se MFA bypass kabhi nahi hona chahiye.

#### 3. Short English Answer
Authentic MFA device-loss recovery uses pre-issued offline single-use backup codes generated at enrollment or verified administrative factor unenrollment via Firebase Admin SDK—never unverified client bypasses.

#### 4. Technical Explanation
Server-side `admin.auth().updateUser(uid, ...)` / factor unenrollment handles verified recovery while keeping zero-knowledge vault decryption bound to the Master Passphrase.

#### 5. Practical Example
Even if an admin disables lost MFA after identity proof, the thief/support team still cannot see vault contents without the Master Passphrase.

#### 6. Possible Cross-Question
**Q:** Does removing lost MFA reveal saved passwords to support?  
**A:** No—Firebase Identity Platform controls account authentication only; vault ciphertext stays sealed behind the Master Passphrase.

#### 7. Implementation Status
Planned *(follows Phase A Identity Platform TOTP enablement)*

---

## Section F: Password Generator, UX & Engineering Process (Q42–Q50)

### Question 42
#### 1. Examiner Question
Why use `crypto.getRandomValues()` instead of `Math.random()`?

#### 2. Simple Hinglish Answer
Ma'am, `Math.random()` ek predictable pseudo-random generator hai jo passwords ke liye unsafe hota hai. Humne Web Crypto `crypto.getRandomValues()` CSPRNG ke saath **rejection sampling** (`getUnbiasedRandomInt`) aur **Fisher-Yates shuffle** use kiya hai taaki `%` modulo bias bhi bilkul khatam ho aur har character equal probability se aaye.

#### 3. Short English Answer
`Math.random()` is non-cryptographic and predictable. SecurePass uses hardware-backed `crypto.getRandomValues()` paired with rejection sampling (`getUnbiasedRandomInt`) to eliminate modulo bias and Fisher-Yates shuffling for uniform distribution.

#### 4. Technical Explanation
Implemented in `src/lib/passwordGenerator.ts` and tested across `7` automated tests in `tests/passwordGenerator.test.ts` (asserting zero `Math.random` usage).

#### 5. Practical Example
For a 26-letter alphabet, naive `uint32 % 26` slightly over-selects `A–D` (`2^32 mod 26 = 4`); rejection sampling discards top biased integers cleanly.

#### 6. Possible Cross-Question
**Q:** Are generated passwords automatically saved into Firestore?  
**A:** No—only when the user explicitly clicks Save inside an unlocked credential form.

#### 7. Implementation Status
Implemented and tested

---

### Question 43
#### 1. Examiner Question
How does the system evaluate password strength?

#### 2. Simple Hinglish Answer
Ma'am, `evaluatePasswordStrength()` 7 heuristic checks chalata hai (`>=10`, `>=14`, `>=18` length + 4 character classes) aur user ko `Weak / Fair / Good / Strong` dikhata hai. Yeh ek visual guide hai—advanced dictionary/breach checking (`zxcvbn` / HIBP) future improvement hai, aur Master Passphrase ke liye alag `>=10` character validation enforce hai.

#### 3. Short English Answer
`evaluatePasswordStrength()` scores lengths (`>=10`, `>=14`, `>=18`) and character diversity (`uppercase`, `lowercase`, `digits`, `symbols`) into `Weak`–`Strong` feedback, while `evaluateMasterPassphraseStrength()` requires at least 10 characters for vault passphrases.

#### 4. Technical Explanation
Implemented cleanly in `src/lib/passwordGenerator.ts` and `src/lib/vaultCrypto.ts`; covered by `tests/passwordGenerator.test.ts` #6.

#### 5. Practical Example
A 16-character generated multi-class password rates `Strong (7/7)`, while `"password"` warns immediately as `Weak`.

#### 6. Possible Cross-Question
**Q:** Why not integrate HaveIBeenPwned (HIBP) yet?  
**A:** Public breach-prefix API integration (k-anonymity SHA-1 prefix matching) is documented honestly in our Phase C roadmap rather than simulated offline.

#### 7. Implementation Status
Implemented and tested

---

### Question 44
#### 1. Examiner Question
How did you make SecurePass user-friendly?

#### 2. Simple Hinglish Answer
Ma'am, aapne pichli review mein sahi kaha tha ki beginner users ko dark hacker screens ya salt/IV jargon nahi samajh aata. Isliye humne clean white UI (`#FAFAFA` / `#FFFFFF` + `#2563EB`), 5-item sidebar, easy search bar, one-click copy/reveal, inline password generator modal, aur plain messages banaye—aur raw cryptography learning ke liye optional **Encryption Lab** alag page par rakhi hai.

#### 3. Short English Answer
Designed specifically for non-technical everyday usability: minimal `#FAFAFA` white theme, simple navigation, clean labels (`My Passwords`, `Security Center`), one-click generation inside add modals, masked passwords by default, and technical cryptography telemetry separated cleanly into `/dashboard/crypto-demo`.

#### 4. Technical Explanation
Built across `DashboardShell.tsx` (responsive menu + `Escape` support), `CredentialList.tsx`, `CredentialModal.tsx`, and `DeleteConfirmModal.tsx`.

#### 5. Practical Example
Daily users never have to read "PBKDF2" or "IV" while adding or copying logins, whereas viva examiners can inspect them on `/dashboard/crypto-demo`.

#### 6. Possible Cross-Question
**Q:** Why didn't you put a `"94% Safe Score"` chart on `/dashboard`?  
**A:** Heuristic percentages without real breach telemetry mislead users; real dashboards show exact entry counts, lock state, and timeout settings.

#### 7. Implementation Status
Implemented and tested

---

### Question 45
#### 1. Examiner Question
Why exclude ambiguous characters?

#### 2. Simple Hinglish Answer
Ma'am, manually typing password ke waqt `0` vs `O` aur `1` vs `l` vs `I` fonts mein bilkul same lagte hain jisse login errors hote hain. `Exclude ambiguous characters` on karne par generator `/[0O1lI]/g` hata kar readable characters se unbiased password banata hai.

#### 3. Short English Answer
Visual collisions like `0`/`O` and `1`/`l`/`I` cause frustrating transcription errors when typing passwords on TVs, phones, or consoles. Toggling `excludeAmbiguous` strips `/[0O1lI]/g` from both guaranteed classes and the random pool.

#### 4. Technical Explanation
Verified across 30 iterations of 64-character generation in `tests/passwordGenerator.test.ts` #4 (`AMBIGUOUS_CHARS_REGEX`).

#### 5. Practical Example
Toggling the checkbox guarantees generated passwords contain readable unambiguous characters only.

#### 6. Possible Cross-Question
**Q:** Does removing 5 characters severely hurt entropy?  
**A:** At 16 characters, charset drops minimally (`88 → 83`), keeping ~102 bits of entropy—still vastly stronger than guessable logins.

#### 7. Implementation Status
Implemented and tested

---

### Question 46
#### 1. Examiner Question
What are the risks of reusing passwords across websites?

#### 2. Simple Hinglish Answer
Ma'am, ek hi password multiple sites par reuse karne se **Credential Stuffing** risk banta hai: agar ek chhoti shopping site leak hoti hai toh automated bots same email/password ko Gmail, GitHub aur bank portals par replay karte hain. Unique random passwords har account ko isolated rakhte hain.

#### 3. Short English Answer
Password reuse enables **Credential Stuffing**, where a single breach on a low-security forum lets attackers compromise high-value banking or email logins automatically. Generating and vaulting unique credentials isolates breaches to a single site.

#### 4. Technical Explanation
Embedded generator buttons directly inside `CredentialModal.tsx` make unique password creation effortless during registration/updates.

#### 5. Practical Example
Compromise of `shop-forum.example` cannot compromise `github.com` when each holds an independent 16-character generated string.

#### 6. Possible Cross-Question
**Q:** Does SecurePass currently alert users about saved reused passwords?  
**A:** A Vault Health audit (duplicate-password grouping in RAM + k-anonymity breach checks) is planned cleanly in Phase C.

#### 7. Implementation Status
Implemented and tested *(generation & unique encrypted storage implemented; reuse health analytics planned)*

---

### Question 47
#### 1. Examiner Question
How is SecurePass different from commercial managers like Bitwarden or 1Password?

#### 2. Simple Hinglish Answer
Ma'am, hum commercial products se zyada powerful hone ka jhootha claim nahi karte—Bitwarden aur 1Password ke paas extensions, mobile apps aur formal third-party audits hain. SecurePass ek **transparent B.Tech educational + practical web password manager** hai jo student-friendly Next.js + Web Crypto codebase mein genuine zero-knowledge DEK/KEK wrapping, verified Firebase rules, timeouts, backups aur interactive Encryption Lab demonstrate karta hai.

#### 3. Short English Answer
Commercial managers possess years of security audits, browser extensions, and native mobile clients. SecurePass serves as a transparent, well-structured full-stack academic implementation proving zero-knowledge AES-256-GCM DEK/KEK cryptography, strict Firestore rules, wall-clock session locks, and portable encrypted backups without opaque abstractions.

#### 4. Technical Explanation
Zero custom insecure cipher shortcuts (`CryptoJS.AES` hardcoded passphrases eliminated in favor of Web Crypto `PBKDF2-600k` + `AES-GCM` AAD).

#### 5. Practical Example
Unlike basic student CRUD projects saving plaintext/base64 credentials in MongoDB, every byte inside SecurePass Firestore is verified ciphertext.

#### 6. Possible Cross-Question
**Q:** What feature would improve daily real-world adoption most?  
**A:** A browser autofill extension (`Phase D` roadmap) paired with Identity Platform TOTP MFA (`Phase A`).

#### 7. Implementation Status
Implemented and tested

---

### Question 48
#### 1. Examiner Question
What was your personal contribution, and how did you verify AI-generated code?

#### 2. Simple Hinglish Answer
Ma'am, hum openly batate hain ki humne development accelerate karne ke liye AI coding tools (Google Antigravity / Cursor) use kiye, lekin blind copy-paste kabhi nahi kiya. Team ne architecture, Firebase project `pass-c6c3a`, rules publishing, aur live browser testing guide ki, aur har line ko `tsc`, `eslint`, `next build`, **`27` automated unit tests**, aur **`4` Firestore Emulator rules tests** se validate kiya—saath hi AI ke mock UI / fake OTP ideas ko intentionally reject kiya.

#### 3. Short English Answer
We transparently used AI tools to accelerate coding while retaining human architectural direction, Firebase project ownership (`pass-c6c3a`), explicit rejection of mock/fake security shortcuts, and strict verification via `tsc`, `eslint`, production build, 27 automated unit tests, 4 Firestore rules tests, and manual testing.

#### 4. Technical Explanation
Team history is preserved honestly across Git PRs (Anukalp, Ayushmaan, Utpal, Nishant, plus manual testing review by Dileep) and verified against `package.json` test scripts (`docs/FINAL-PROJECT-2026/14-five-member-presentation.md`).

#### 5. Practical Example
Static analysis and unit tests caught React 19 `set-state-in-effect` warnings, Node ESM typing bugs in `vaultBackup.ts`, and strict raw wrapped-key length validations prior to final release.

#### 6. Possible Cross-Question
**Q:** How did you confirm your code didn't accidentally break Firebase isolation?  
**A:** By executing negative tests inside `tests/firestoreRules.test.mjs` proving cross-user reads/deletes and plaintext writes fail with `403`.

#### 7. Implementation Status
Implemented and tested

---

### Question 49
#### 1. Examiner Question
Is SecurePass production-ready? What remains to be done?

#### 2. Simple Hinglish Answer
Ma'am, nahi—ise abhi commercial "production-ready" bolna jhooth hoga. Hamara encrypted vault, email/Google login integration, timeouts, Firestore rules aur encrypted backup genuinely kaam karte hain. Lekin public commercial launch se pehle Identity Platform TOTP MFA, Admin SDK cross-device token revocation, Master Passphrase rotation, HIBP breach check, strict CSP headers aur external security audit complete hone zaroori hain.

#### 3. Short English Answer
No—SecurePass is a verified final-year prototype with real client cryptography, not full commercial software yet. Commercial launch still requires Identity Platform TOTP 2FA, backend Admin token revocation, master passphrase rotation, HIBP audit checks, strict CSP/HSTS headers, and independent security testing.

#### 4. Technical Explanation
Honestly itemized in `docs/FINAL-PROJECT-2026/03-future-scope.md` and `docs/FINAL-PROJECT-2026/16-future-implementation-roadmap.md`.

#### 5. Practical Example
While functional locally with verified Firebase rules, enterprise readiness demands MFA + CSP + server rate limits.

#### 6. Possible Cross-Question
**Q:** Which HTTP security header should be added first before hosting publicly?  
**A:** Strict **Content-Security-Policy (CSP)** to block XSS script execution alongside **HSTS**.

#### 7. Implementation Status
Implemented and tested *(honest scope boundaries documented)*

---

### Question 50
#### 1. Examiner Question
How would you scale SecurePass to 100,000 users?

#### 2. Simple Hinglish Answer
Ma'am, architecture scaling ke liye strong hai kyunki heavy PBKDF2 hashing aur AES-GCM server par nahi, har user ke apne browser device par chalti hai—toh server CPU overload nahi hota! Firestore per-UID partition `users/{uid}` par auto-scale karta hai. Bas 100k users ke liye Blaze plan + Identity Platform quotas, Firestore query pagination (heavy accounts ke liye), Firebase App Check aur Admin backend functions lagane honge.

#### 3. Short English Answer
Client-side Web Crypto offloads heavy KDF and AES-GCM computation from central servers onto each user's device, while Firestore partitions data naturally per `users/{uid}`. Scaling to 100k users mainly involves Blaze tier quotas, cursor pagination for large vaults, Firebase App Check bot defense, and lightweight Admin SDK endpoints.

#### 4. Technical Explanation
`fetchEncryptedVaultItems()` (`src/lib/vaultService.ts`) scales per-user effortlessly for standard vaults (<500 entries) and can add cursor pagination (`limit`/`startAfter`) at scale.

#### 5. Practical Example
If 50,000 users unlock vaults at 9:00 AM simultaneously, central servers serve indexed ciphertext blobs without performing 30 billion PBKDF2 hashes centrally.

#### 6. Possible Cross-Question
**Q:** Why might cursor pagination affect encrypted keyword search?  
**A:** Since titles/usernames are encrypted, client search operates in RAM over fetched entries—so typical vaults (<500 items, <500 KB) fit cleanly in one fetch, while huge enterprise vaults require paginated warm caching or blind-index search.

#### 7. Implementation Status
Planned

---

## Section G: Google Sign-In & Multi-Provider Integration (Q51–Q53)

### Question 51
#### 1. Examiner Question
How does Google Sign-In work in SecurePass, and does signing in with Google unlock the encrypted vault?

#### 2. Simple Hinglish Answer
Ma'am, humne `/login` aur `/register` par Firebase official SDK ka `GoogleAuthProvider` aur `signInWithPopup` lagaya hai (bina kisi custom OAuth server ke). Google se login karne par user ko apna Google account select karke authentic `user.uid` mil jaata hai aur dashboard khul jaata hai—lekin **vault kabhi auto-unlock nahi hota**! Pehli baar aane wale Google user ko **"Create Your Vault"** par naya Master Passphrase banana padta hai, aur returning user ko **"Unlock Your Vault"** par apna Master Passphrase dalna padta hai.

#### 3. Short English Answer
Google Sign-In uses Firebase's modular `GoogleAuthProvider` and `signInWithPopup` with minimal default scopes (`prompt: "select_account"`). Authentication with Google proves Firebase identity (`user.uid`) and redirects to `/dashboard`, where `VaultContext` strictly requires **Create Your Vault** (first time) or **Unlock Your Vault** (returning user)—never deriving keys from Google tokens or auto-unlocking.

#### 4. Technical Explanation
Implemented in `signInWithGoogle()` inside `src/context/AuthContext.tsx` and `src/components/GoogleSignInButton.tsx`. Both Email/Password and Google sessions pass through identical `VaultContext` initialization rules (`users/{uid}/vaultMetadata/config`).

#### 5. Practical Example
Signing in with `student@gmail.com` for the first time creates Firebase user identity cleanly and immediately prompts for an independent 10+ character Vault Master Passphrase.

#### 6. Possible Cross-Question
**Q:** What OAuth permissions does SecurePass request from Google?  
**A:** Only default Firebase authentication scopes (email/basic profile identity)—zero Gmail, Drive, or Contacts scopes, and OAuth tokens are never stored.

#### 7. Implementation Status
Code-implemented, unit-tested & SSR-verified; live Google OAuth popup verification pending owner browser/Console check (`docs/FINAL-PROJECT-2026/09-google-login-and-mfa.md`)

---

### Question 52
#### 1. Examiner Question
What happens if a user already signed up with Email/Password and later clicks "Continue with Google" using the same email address?

#### 2. Simple Hinglish Answer
Ma'am, security ke liye do separate UIDs ke encrypted vaults ko sirf email match ke basis par kabhi automatically merge nahi karna chahiye! Agar Firebase `auth/account-exists-with-different-credential` ya `auth/credential-already-in-use` return kare, toh `authValidation.ts` clear error message deta hai ki pehle original method se sign in karein. Aur agar user apni Settings mein Google add karna chahe, toh humne sirf **emailVerified** users ke liye safe `linkWithPopup()` button diya hai jo same existing UID par link hota hai.

#### 3. Short English Answer
If Firebase raises `auth/account-exists-with-different-credential` or `auth/credential-already-in-use`, `authValidation.ts` surfaces a clear explanation and **never** merges separate vaults by email address. Instead, existing users who have verified their email can explicitly bind Google Sign-In to their same UID from Settings using `linkWithPopup()`.

#### 4. Technical Explanation
Implemented across `getFirebaseAuthErrorMessage()` (`src/lib/authValidation.ts`) and `linkGoogleAccount()` (`src/context/AuthContext.tsx`, gated on `auth.currentUser.emailVerified === true`). Unit-tested inside `tests/authValidation.test.ts`.

#### 5. Practical Example
Unverified accounts trying to link Google are rejected with `"Verify your email address first before linking Google Sign-In"`, preserving UID-based AAD and `firestore.rules` integrity.

#### 6. Possible Cross-Question
**Q:** Why restrict `linkWithPopup` to verified emails only?  
**A:** Allowing unverified sign-ups to link pre-hijacked OAuth providers without email verification creates pre-account takeover risks.

#### 7. Implementation Status
Code-implemented and unit-tested (`tests/authValidation.test.ts`)

---

### Question 53
#### 1. Examiner Question
Now that you added Google Sign-In, can you tell the examiner that SecurePass has Two-Factor Authentication (2FA)?

#### 2. Simple Hinglish Answer
Ma'am, bilkul nahi! **Google Sign-In ek alternative login provider hai, Two-Factor Authentication (2FA) nahi.** 2FA ka matlab hota hai *do alag-alag verification factors* ek hi login ke dauran—jaise password + 6-digit TOTP authenticator code. Google Sign-In se sirf user Email/Password ke bajaye Google OAuth se first-factor login kar sakta hai. Humne Security Center card par clearly likha hai ki TOTP MFA abhi bhi Identity Platform upgrade ki wajah se pending hai.

#### 3. Short English Answer
No. Google Sign-In is an alternate **first-factor** authentication method, not Two-Factor Authentication. TOTP 2FA requires verifying a second factor (`TotpMultiFactorGenerator`) after primary login, which remains blocked pending Firebase Identity Platform upgrade on `pass-c6c3a` (`docs/FINAL-PROJECT-2026/09-google-login-and-mfa.md`).

#### 4. Technical Explanation
Explicitly clarified both visually in `src/app/dashboard/security/page.tsx` (`"Google Sign-In is a login provider rather than two-factor authentication"`) and in architectural docs.

#### 5. Practical Example
Clicking `"Continue with Google"` signs in with one provider popup without checking any second TOTP app code from SecurePass itself.

#### 6. Possible Cross-Question
**Q:** What happens if an account later has Google's own Google 2-Step Verification turned on?  
**A:** That protects their external Google account during the Google popup, which is helpful—but SecurePass itself still only activates native Firebase TOTP MFA once Identity Platform is enabled.

#### 7. Implementation Status
Clarified honestly across Security Center UI and documentation

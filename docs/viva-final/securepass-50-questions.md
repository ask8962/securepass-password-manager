# SecurePass V2 — Complete 50-Question Viva Master Guide

**Project:** SecurePass — A Secure Password Manager with Two-Factor Authentication (2FA)  
**Group:** G195 · B.Tech CSE Final Year · GLA University, Mathura  
**Branch:** `feature/securepass-v2` · **Firebase Project:** `pass-c6c3a`  

---

## Quick Revision Sheet (Important Numbers & Definitions)

- **`AES-256-GCM`:** Authenticated symmetric encryption (256-bit key + 96-bit nonce + 128-bit auth tag). Encrypts both vault DEK wrapping and every credential payload (`title`, `url`, `username`, `password`, `notes`).
- **`PBKDF2` (`PBKDF2-SHA256`, `600,000` iterations):** Key Derivation Function turning the user's Master Passphrase + 128-bit random salt into the Key Encryption Key (KEK). Benchmarked at `~408–501 ms` in Node 22 Web Crypto.
- **`256-bit Vault Key` (DEK):** Random AES-256 Data Encryption Key generated locally per user, stored only as `wrappedKey` in Firestore, and held in browser RAM as `extractable: false` while unlocked.
- **`96-bit AES-GCM Nonce (IV)`:** Fresh `12`-byte random value generated via `crypto.getRandomValues()` on every single encryption write.
- **`Firebase Auth`:** Handles account identity (`createUserWithEmailAndPassword`, `signInWithEmailAndPassword`, `updateProfile`, `sendPasswordResetEmail`, `sendEmailVerification`, `onAuthStateChanged`, `signOut`).
- **`Firestore Security Rules`:** Strict deny-by-default rules (`firestore.rules`) requiring `request.auth.uid == userId` and ciphertext-only fields (`version`, `iv`, `ciphertext`, `createdAt`, `updatedAt`).
- **`60-second` Vault Auto-Lock:** `NEXT_PUBLIC_VAULT_AUTOLOCK_SECONDS=60` wipes decrypted items and DEK from RAM on inactivity.
- **`120-second` Idle Logout (`15s` Warning):** `NEXT_PUBLIC_IDLE_LOGOUT_SECONDS=120`, `NEXT_PUBLIC_SESSION_WARNING_SECONDS=15` prompts `"Stay Signed In"` / `"Logout Now"`, then signs out Firebase.
- **`900-second` Maximum Session:** `NEXT_PUBLIC_MAX_SESSION_SECONDS=900` forces logout 15 minutes after login even if active (`Stay Signed In` cannot bypass this).
- **`Encrypted Backup & Restore`:** `securepass-backup` v2 JSON (`PBKDF2-600k` + wrapped backup DEK + `AES-256-GCM`, 5 MB max, duplicate-overwrite protection).
- **`TOTP MFA Current Status`:** **Blocked** — Firebase project `pass-c6c3a` (`Billing Enabled: No`) is not upgraded to Identity Platform; no fake frontend OTP is implemented.

---

## Section A: Security and Hacking (Q1–Q10)

### Question 1
#### 1. Examiner Question
What happens if the SecurePass server or Firebase database is hacked?

#### 2. Simple Hinglish Answer
Ma'am, agar hamara Cloud Firestore database hack ya leak ho jaye, tab bhi attacker ko user ke plaintext passwords ya website names nahi milenge, kyunki browser pehle hi har credential ko AES-256-GCM se encrypt karke bhejta hai. Database mein sirf ciphertext, 96-bit IV, random salt aur wrapped key envelope save rehta hai. Lekin main yeh nahi bolunga ki system 100% safe hai—agar kisi user ne bahut kamzor Master Passphrase rakha ho jaise `1234567890`, toh attacker leak hone ke baad offline brute-force try kar sakta hai. Isliye hum minimum 10 characters aur strong passphrase enforce karte hain aur PBKDF2 ke 600,000 iterations use karte hain.

#### 3. Short English Answer
If Firestore is breached, attackers only obtain AES-256-GCM encrypted ciphertexts, random salts, nonces, and wrapped DEKs—never plaintext passwords or website titles. However, a breached database does allow offline guessing attacks against weak user-chosen master passphrases, which is why we enforce at least 10 characters and 600,000 PBKDF2-SHA-256 iterations.

#### 4. Technical Explanation
In `src/lib/vaultCrypto.ts` (`encryptVaultItem`), `{ title, url, username, password, notes }` are serialized to JSON and encrypted client-side using a 256-bit AES-GCM Data Encryption Key (DEK) with UID/itemId AAD binding. `src/lib/vaultService.ts` writes only `{ version, iv, ciphertext, createdAt, updatedAt }` to `users/{uid}/vaultItems/{itemId}`, and `firestore.rules` rejects any plaintext field via `hasOnly(...)`.

#### 5. Practical Example
If an attacker dumps `users/u123/vaultItems/item-1` from Firestore, they only see Base64 ciphertext like `v8K...==` and `iv`, without knowing whether the site is GitHub or a bank, or what the password is. Only if the user chose an easily guessable passphrase could offline KDF cracking succeed.

#### 6. Possible Cross-Question
**Q:** Can't the attacker just unwrap the `wrappedKey` stored in `vaultMetadata/config`?  
**A:** No, because `wrappedKey` is encrypted by a KEK derived from the user's Master Passphrase + random 128-bit salt using 600,000 PBKDF2 rounds, and the passphrase is never stored anywhere.

#### 7. Implementation Status
Implemented and tested

---

### Question 2
#### 1. Examiner Question
What happens if an attacker steals a user's Firebase login credentials?

#### 2. Simple Hinglish Answer
Ma'am, agar attacker kisi tarah user ka email aur Firebase login password chura bhi le, toh woh sirf Firebase dashboard mein login kar payega—lekin saved passwords phir bhi nahi dekh payega. Kyunki hamare project mein Firebase account password aur Vault Master Passphrase bilkul alag-alag hain. Login karne ke baad bhi attacker ko `Unlock Your Vault` screen milegi jahan bina Master Passphrase ke Firestore ka ciphertext decrypt nahi ho sakta. Haan, attacker login karke naye records add ya purane encrypted records delete zaroor kar sakta hai jab tak MFA enable na ho, isliye account password strong rakhna aur future TOTP MFA zaroori hai.

#### 3. Short English Answer
If an attacker steals the Firebase email and password, they can sign into the dashboard, but they still cannot read any saved credentials because decryption requires the separate Vault Master Passphrase. However, because they hold the authenticated `uid`, they could delete encrypted documents or create a bogus vault unless MFA is enabled.

#### 4. Technical Explanation
`signInWithEmailAndPassword` in `src/app/login/page.tsx` only authenticates Firebase Auth (`AuthContext.tsx`). When `VaultContext.tsx` loads `users/{uid}/vaultMetadata/config`, `status` becomes `"locked"`, requiring `unwrapVaultKey(envelope, masterPassphrase, user.uid)` in `src/lib/vaultCrypto.ts` before any credential can be decrypted.

#### 5. Practical Example
Even if a user reuses their Firebase password on another leaked site and an attacker signs in as them, the dashboard displays `"Vault Locked"` and refuses access to saved entries without the separate Master Passphrase.

#### 6. Possible Cross-Question
**Q:** What damage could the attacker still do after logging in with stolen Firebase credentials?  
**A:** Since `firestore.rules` recognizes their `request.auth.uid`, they could delete existing encrypted items (denial of service), which is why keeping off-device encrypted backups and future TOTP 2FA are important.

#### 7. Implementation Status
Implemented and tested

---

### Question 3
#### 1. Examiner Question
What happens if the user's laptop or phone is stolen?

#### 2. Simple Hinglish Answer
Ma'am, agar user ka laptop ya phone lock state mein chori hota hai, toh hamari app mein koi bhi password ya encryption key `localStorage`, `sessionStorage`, ya `IndexedDB` mein save nahi rehti. Chor agar browser kholega bhi, toh 60 seconds inactivity par Vault lock ho jata hai aur 120 seconds par Firebase automatic logout kar deta hai. Dobara login karne ke liye usse email, Firebase password, aur Master Passphrase teeno chahiye honge. Aur agar device par full disk encryption ya OS password na ho aur device pehle se unlocked ho, toh yeh OS-level risk rehta hai jise sirf web app puri tarah nahi rok sakti.

#### 3. Short English Answer
If the device is stolen while locked or after 60–120 seconds of inactivity, the vault key and decrypted secrets have already been purged from RAM, and nothing sensitive is stored on disk (`localStorage` or `IndexedDB`). Accessing credentials again requires both Firebase login and the Master Passphrase.

#### 4. Technical Explanation
`VaultContext.tsx` keeps `vaultKeyRef` and `items` strictly in React component RAM, so page reload or tab close discards them. Meanwhile `SessionContext.tsx` tracks wall-clock timestamps (`vaultAutoLockSeconds: 60`, `idleLogoutSeconds: 120`) and calls `lockVault()` followed by `logout()`.

#### 5. Practical Example
A student closes their laptop lid in the library and forgets it; 2 minutes later when someone opens it and wakes the browser tab, `visibilitychange` triggers `evaluateSessionClock()`, immediately locking the vault and signing out to `/login?reason=idle`.

#### 6. Possible Cross-Question
**Q:** Can you remotely wipe or log out the stolen laptop from another phone?  
**A:** Currently no—our `"Logout This Device"` only signs out the current browser; remote refresh-token revocation across devices requires Firebase Admin SDK on a backend server.

#### 7. Implementation Status
Implemented and tested

---

### Question 4
#### 1. Examiner Question
What happens if the device is stolen while the vault is unlocked?

#### 2. Simple Hinglish Answer
Ma'am, main bilkul sach bolunga—agar chor ne laptop usi waqt chheen liya jab vault unlocked tha aur screen active thi, toh us 60-second window ke andar woh screen par maujood credentials dekh sakta hai ya browser RAM inspect kar sakta hai. Hum sirf itna risk kam kar sakte hain ki 60 seconds inactivity par vault automatically lock ho jaye aur 120 seconds par automatic logout ho jaye, aur passwords default mein masked (`••••••••••••`) rahein. Isse zyada protection OS lock screen (Windows Hello / PIN) aur full-disk encryption se hi milti hai, koi bhi web app unlocked device ke physical theft ko magic se nahi rok sakti.

#### 3. Short English Answer
If a device is stolen while unlocked, an attacker with immediate physical access could view or extract unlocked secrets from RAM before the 60-second inactivity auto-lock triggers. Passwords remain masked by default in the UI, and auto-lock/idle logout limit the exposure window, but physical OS-level lock protection is still essential.

#### 4. Technical Explanation
In `src/components/CredentialList.tsx`, passwords render masked (`••••••••••••`) unless toggled in `revealedIds`. `SessionContext.tsx` evaluates `vaultAutoLockSeconds` (60s) and `idleLogoutSeconds` (120s) every second and clears `vaultKeyRef.current = null` on lock (`VaultContext.tsx`), while Security Center explicitly documents this stolen-device RAM exposure limit (`src/app/dashboard/security/page.tsx`).

#### 5. Practical Example
If a thief snatches an unlocked laptop and keeps moving the mouse every 20 seconds, the idle timer stays reset—until the 900-second maximum session timer (`NEXT_PUBLIC_MAX_SESSION_SECONDS=900`) forces an unconditional logout.

#### 6. Possible Cross-Question
**Q:** Why not set `vaultAutoLockSeconds` to 5 seconds to prevent this?  
**A:** A 5-second timeout would lock out normal users while reading or copying a password; `60` seconds is a configurable `.env.local` balance between usability and security.

#### 7. Implementation Status
Implemented and tested

---

### Question 5
#### 1. Examiner Question
What happens if Firebase servers crash or become permanently unavailable?

#### 2. Simple Hinglish Answer
Ma'am, agar Firebase servers temporarily crash ya down ho jayein, toh hamara app fake "Saved" message nahi dikhata—woh user ko saaf network/connection error dikha deta hai aur unlocked data ko bina wajah delete nahi karta. Aur agar man lo Firebase hamesha ke liye band ho jaye ya account block ho jaye, toh us disaster recovery ke liye humne Milestone 8 mein Encrypted JSON Backup Export & Restore feature banaya hai. User pehle se apna encrypted `.json` backup kisi USB drive ya alag storage mein rakh sakta hai, aur baad mein naye account ya restore flow mein recover kar sakta hai.

#### 3. Short English Answer
During temporary Firebase outages, SecurePass displays honest connection errors, never fakes offline cloud saves, and never caches plaintext credentials locally. For permanent server loss or vendor lock-in, users can rely on off-device encrypted JSON backups exported via `vaultBackup.ts`.

#### 4. Technical Explanation
`getFirestoreErrorMessage()` in `src/lib/vaultService.ts` maps `unavailable` / `not-found` errors to explicit user warnings without mutating React state falsely. Separately, `createEncryptedBackup()` in `src/lib/vaultBackup.ts` exports a portable `securepass-backup` v2 JSON bundle encrypted with PBKDF2-600k + AES-256-GCM that can be decrypted independently of Firebase UIDs.

#### 5. Practical Example
If Firestore is unreachable while adding a new GitHub password, `createEncryptedVaultItem()` throws `"Cannot reach Cloud Firestore right now... your changes were not saved to the cloud"`, preventing silent data loss.

#### 6. Possible Cross-Question
**Q:** If Firebase goes down while offline, why not save passwords in `localStorage` and sync later?  
**A:** Caching plaintext or encryption keys in `localStorage` weakens device security; if users want an offline copy, they can export an encrypted JSON backup.

#### 7. Implementation Status
Implemented and tested

---

### Question 6
#### 1. Examiner Question
What if the user forgets their master passphrase?

#### 2. Simple Hinglish Answer
Ma'am, yeh ek zero-knowledge password manager ka sabse important trade-off hai: agar user apna Master Passphrase bhool gaya aur uske paas koi alag encrypted backup bhi nahi hai, toh uska vault permanently unlock nahi ho sakta. Server ya admin bhi uska data recover nahi kar sakte kyunki hamare paas plaintext passphrase ya unwrapped key kabhi aati hi nahi hai. Hum "Create Your Vault" screen par pehle hi clear warning checkbox dikhate hain ki Forgot Password sirf Firebase login reset karta hai, Master Passphrase nahi. Agar user ne pehle alag backup passphrase ke saath JSON backup export kiya ho, toh woh us backup se data wapas la sakta hai.

#### 3. Short English Answer
If a user forgets their Master Passphrase and has no external encrypted backup created with a remembered backup passphrase, their stored vault data is permanently unrecoverable. Because SecurePass never stores the passphrase or unwrapped DEK on Firebase, neither support nor email password reset can decrypt the vault.

#### 4. Technical Explanation
`VaultGate.tsx` requires users to check an explicit recovery acknowledgment before calling `setupVault()`. `unwrapVaultKey()` in `src/lib/vaultCrypto.ts` relies strictly on the user's passphrase to derive the KEK via PBKDF2-SHA-256; there is no server-side escrow key.

#### 5. Practical Example
A user resets their Firebase login via `"Forgot password?"`, signs back in, and still sees `"Unlock Your Vault"`—entering any passphrase other than the original Master Passphrase fails decryption.

#### 6. Possible Cross-Question
**Q:** How do commercial apps like Bitwarden or 1Password help when users forget passphrases?  
**A:** Some offer printed Emergency Kits, Recovery Codes, or organization key-escrow, which are planned future enhancements for SecurePass beyond our current backup JSON flow.

#### 7. Implementation Status
Implemented and tested

---

### Question 7
#### 1. Examiner Question
How does the system detect modified or corrupted ciphertext?

#### 2. Simple Hinglish Answer
Ma'am, hum AES-256-GCM mode use karte hain jo encryption ke saath-saath integrity check bhi deta hai. Jab bhi koi password ya vault key encrypt hoti hai, AES-GCM automatically ek 128-bit authentication tag aur hamara AAD (`uid` + `itemId`) attach karta hai. Agar kisi attacker ne database mein ek single bit bhi change kar di ya ciphertext corrupt ho gaya, toh `crypto.subtle.decrypt()` aur `unwrapKey()` authentication tag mismatch pakad kar turant error throw kar dete hain—aur corrupt data screen par kabhi show nahi hota.

#### 3. Short English Answer
SecurePass uses AES-256-GCM authenticated encryption, which automatically generates and verifies a 128-bit authentication tag alongside Additional Authenticated Data (AAD). Any single-bit modification in the IV, ciphertext, wrapped key, or UID/itemId context fails tag verification and raises an immediate decryption error.

#### 4. Technical Explanation
In `src/lib/vaultCrypto.ts`, `unwrapVaultKey()` passes `additionalData: buildVaultConfigAad(uid)` and `decryptVaultItem()` passes `additionalData: buildVaultItemAad(uid, itemId)` to Web Crypto `AES-GCM`. In `VaultContext.tsx`, `decryptVaultItemRecords()` catches per-item failures and reports `corruptedCount` in an alert banner rather than rendering invalid data.

#### 5. Practical Example
In `tests/vaultCrypto.test.ts`, flipping just the first character of `wrappedKey` or `ciphertext` (or changing `item-1` to `item-2`) triggers immediate rejection (`Incorrect master passphrase or corrupted vault configuration` / `Could not decrypt credential`).

#### 6. Possible Cross-Question
**Q:** What would happen if you used AES-CBC without HMAC instead of AES-GCM?  
**A:** AES-CBC alone does not verify integrity, so tampered ciphertext might decrypt silently into garbage or fall victim to padding oracle attacks.

#### 7. Implementation Status
Implemented and tested

---

### Question 8
#### 1. Examiner Question
Can encryption protect users against malware or malicious browser extensions?

#### 2. Simple Hinglish Answer
Ma'am, bilkul nahi—aur hume yeh clearly accept karna chahiye. Encryption sirf tab protect karti hai jab data Firestore mein stored ho ya network par ja raha ho. Agar user ke computer mein pehle se keylogger malware hai ya browser mein koi malicious extension installed hai jisko page DOM read karne ki permission hai, toh woh user ke keyboard se typed Master Passphrase ya unlocked screen par maujood passwords chura sakta hai. Isliye Security Center mein hum clearly user ko device hygiene aur untrusted extensions se bachne ki guidance dete hain.

#### 3. Short English Answer
No, encryption cannot protect against active local malware, keyloggers, or malicious browser extensions. Client-side cryptography protects data at rest in Firestore and in transit, whereas local malware can intercept keystrokes or read unlocked browser RAM and DOM state.

#### 4. Technical Explanation
Web Crypto runs inside the browser's JavaScript execution context (`src/lib/vaultCrypto.ts`). Even though `vaultKey` is non-extractable (`extractable: false`), once `VaultContext.tsx` decrypts `items` into React state for rendering (`CredentialList.tsx`), malicious extensions with host permissions or OS keyloggers can access displayed inputs or clipboard contents.

#### 5. Practical Example
If a malicious browser extension reads `input[type="password"]` values or hooks `navigator.clipboard.writeText`, it can capture a password the moment the user clicks Show or Copy.

#### 6. Possible Cross-Question
**Q:** Then what is the point of client-side encryption if malware can still steal data?  
**A:** Client-side encryption protects against cloud database leaks, rogue server admins, and network snooping—different threat layers require different defenses (OS antivirus + browser isolation).

#### 7. Implementation Status
Implemented and tested

---

### Question 9
#### 1. Examiner Question
How do Firestore Security Rules prevent users from accessing each other's vaults?

#### 2. Simple Hinglish Answer
Ma'am, har user ka data Firestore mein `users/{uid}/vaultMetadata` aur `users/{uid}/vaultItems` path ke andar stored hota hai. Hamari `firestore.rules` file mein `isOwner(userId)` function check karta hai ki `request.auth != null && request.auth.uid == userId`—matlab sirf wahi authenticated user apna data read, write, ya delete kar sakta hai jiska Firebase token UID path wale `{userId}` se match kare. Saath hi default rule mein sab kuch `allow read, write: if false;` se block hai, aur humne isse Firebase Emulator aur live Firestore dono par test kiya hai.

#### 3. Short English Answer
`firestore.rules` enforces strict deny-by-default ownership on `users/{userId}/...` using `request.auth != null && request.auth.uid == userId`, alongside schema validation (`hasOnly`) that rejects plaintext fields. Every unmatched path is explicitly denied (`allow read, write: if false`).

#### 4. Technical Explanation
In `firestore.rules`, `isOwner(userId)` governs reads/writes on `vaultMetadata/{docId}` (restricted to `docId == 'config'` with `allow delete: if false`) and `vaultItems/{itemId}` (`isValidVaultItem` enforces only `version`, `iv`, `ciphertext`, `createdAt`, `updatedAt` and immutable `createdAt` on updates). `tests/firestoreRules.test.mjs` proves User A receives HTTP `403` when reading, updating, or deleting User B's documents.

#### 5. Practical Example
If User A logs in and tries to fetch `users/userB/vaultItems/item-1` directly via the Firebase SDK or REST API, Firestore server rules reject the request with `permission-denied` (`403`) before any data leaves the server.

#### 6. Possible Cross-Question
**Q:** Why keep `allow delete: if false;` on `vaultMetadata/config`?  
**A:** To prevent accidental deletion of the wrapped vault key envelope while encrypted items still exist in `vaultItems`, which would orphan all saved credentials.

#### 7. Implementation Status
Implemented and tested

---

### Question 10
#### 1. Examiner Question
What happens if someone steals an encrypted backup file?

#### 2. Simple Hinglish Answer
Ma'am, agar kisi ke haath hamari exported `.json` backup file lag bhi jaye, toh usse sidhe koi password nahi milega kyunki backup file ke andar ek bhi plaintext password, master passphrase, ya unwrapped key nahi hoti. Backup ke saare records ek random 256-bit backup key se AES-256-GCM encrypted hote hain, aur woh backup key user ke Backup Passphrase + 600,000 PBKDF2 rounds se locked rehti hai. Haan, agar user ne backup export karte waqt bahut aasan passphrase rakha ho, toh chor offline guessing try kar sakta hai—isliye hum kam se kam 10-character strong backup passphrase enforce karte hain.

#### 3. Short English Answer
A stolen `securepass-backup-*.json` file exposes only ciphertext, KDF metadata, and a wrapped backup key—zero plaintext passwords or passphrases. However, just like a database leak, an attacker possessing the file can run offline password guessing if the chosen backup passphrase is weak.

#### 4. Technical Explanation
`createEncryptedBackup()` in `src/lib/vaultBackup.ts` requires `MIN_BACKUP_PASSPHRASE_LENGTH` (10 chars), generates a fresh 16-byte salt, fresh 256-bit backup DEK, and separate 96-bit IVs (`wrappedKey.iv` and `payload.iv`) with AAD `"securepass-backup:v2"`. Automated test #1 in `tests/vaultBackup.test.ts` asserts zero plaintext secrets or backup passphrases appear anywhere in the exported JSON.

#### 5. Practical Example
Opening an exported `securepass-backup-2026-12-01.json` in Notepad shows `{ "format": "securepass-backup", "version": 2, "itemCount": 2, "kdf": {...}, "wrappedKey": {...}, "payload": {...} }`—completely unreadable without the backup passphrase.

#### 6. Possible Cross-Question
**Q:** If a thief modifies one character in `payload.ciphertext` before you restore it, what happens?  
**A:** `decryptEncryptedBackup()` fails GCM tag verification (`Backup integrity verification failed`) and aborts before writing anything to Firestore.

#### 7. Implementation Status
Implemented and tested

---

## Section B: Encryption and Key Management (Q11–Q20)

### Question 11
#### 1. Examiner Question
What are encryption and decryption? How does SecurePass use them?

#### 2. Simple Hinglish Answer
Ma'am, encryption ka matlab hai readable data (plaintext) ko ek mathematical key ki help se unreadable format (ciphertext) mein badalna, aur decryption ka matlab usi sahi key se us ciphertext ko wapas readable banana. SecurePass mein saari encryption aur decryption user ke browser ke andar W3C Web Crypto API (`crypto.subtle`) se hoti hai, server par nahi. Jab aap password save karte hain toh browser use encrypt karke Firestore bhejta hai, aur jab vault unlock karte hain toh browser cloud se ciphertext laakar RAM mein decrypt karta hai.

#### 3. Short English Answer
Encryption converts readable plaintext into unreadable ciphertext using a cryptographic key, while decryption reverses it using the authorized key. SecurePass performs all AES-256-GCM encryption and decryption strictly inside the browser via the Web Crypto API before storing or after reading Firestore records.

#### 4. Technical Explanation
`encryptVaultItem()` in `src/lib/vaultCrypto.ts` transforms `VaultSecretData` into `{ version: 2, iv, ciphertext }` before `vaultService.ts` writes to Firestore. On unlock, `decryptVaultItem()` converts the stored ciphertext back into memory-only `DecryptedVaultItem` objects.

#### 5. Practical Example
Typing `GitHub` and `MySecret@99` in `CredentialModal.tsx` produces an unreadable Base64 string before leaving the browser; only unlocking with the Master Passphrase restores the readable string in memory.

#### 6. Possible Cross-Question
**Q:** Why do you run Web Crypto on the client rather than a Node/Python API route?  
**A:** If a backend server encrypted the passwords, the server would temporarily see plaintext passwords and keys; client-side Web Crypto preserves zero-knowledge privacy.

#### 7. Implementation Status
Implemented and tested

---

### Question 12
#### 1. Examiner Question
What is AES-256-GCM and why is it used?

#### 2. Simple Hinglish Answer
Ma'am, AES-256-GCM ka matlab hai Advanced Encryption Standard with a 256-bit key in Galois/Counter Mode. Humne isse isliye use kiya kyunki yeh industry ka gold standard hai jo sirf data ko hide (confidentiality) hi nahi karta, balki saath mein integrity aur authenticity bhi check karta hai. Matlab agar kisi ne ciphertext mein chhedchhad ki ya galat key lagayi, toh GCM mode turant tag reject karke decryption rok deta hai. Saath hi yeh browser ke native Web Crypto API mein hardware-accelerated aur fast chalta hai.

#### 3. Short English Answer
AES-256-GCM is an industry-standard Authenticated Encryption with Associated Data (AEAD) cipher using 256-bit keys in Galois/Counter Mode. We use it because it guarantees both data confidentiality and tamper detection (via a 128-bit authentication tag) natively in the browser Web Crypto API.

#### 4. Technical Explanation
Configured in `src/lib/vaultCrypto.ts` (`AES_KEY_BITS = 256`, `IV_LENGTH_BYTES = 12`, `AES_GCM_TAG_BYTES = 16`). Every `crypto.subtle.wrapKey`, `unwrapKey`, `encrypt`, and `decrypt` call uses `{ name: "AES-GCM", iv, additionalData: aad }`.

#### 5. Practical Example
Entering a wrong Master Passphrase causes `unwrapKey()` to fail the 128-bit GCM authentication tag check immediately instead of returning corrupted characters.

#### 6. Possible Cross-Question
**Q:** What happens if you ever reuse the same IV with the same key in AES-GCM?  
**A:** Reusing a nonce/IV under the same GCM key breaks confidentiality and authentication; therefore, SecurePass calls `randomBytes(12)` freshly on every single write.

#### 7. Implementation Status
Implemented and tested

---

### Question 13
#### 1. Examiner Question
What is the difference between Firebase login passwords and master passphrases?

#### 2. Simple Hinglish Answer
Ma'am, Firebase login password sirf user ki identity check karne ke liye hota hai taaki Firebase Auth jaan sake ki account ka owner kaun hai—aur isse user "Forgot password" email se reset bhi kar sakta hai. Jabki Vault Master Passphrase sirf local encryption key (KEK) derive karne ke liye hota hai aur kabhi bhi Firebase server par send ya store nahi hota. Dono ko alag rakhne ka fayda yeh hai ki agar Firebase account password leak ya reset bhi ho jaye, tab bhi saved vault bina Master Passphrase ke lock hi rahega.

#### 3. Short English Answer
The Firebase login password authenticates the user's account identity on Firebase servers and can be reset via email. The Vault Master Passphrase never leaves the client browser and is used exclusively to derive the local key that unwraps the encrypted vault DEK.

#### 4. Technical Explanation
`src/app/login/page.tsx` sends the account password to Firebase `signInWithEmailAndPassword()`, whereas `VaultGate.tsx` passes the Master Passphrase only to `setupVault()` / `unlockVault()` inside `VaultContext.tsx`, which invokes `deriveWrappingKey()` locally without network transmission of the passphrase.

#### 5. Practical Example
A user logs in with their Google/Firebase account password (`AccountPass@123`), gets redirected to `/dashboard`, and must then enter a different passphrase (`MyVaultSecretPhrase#2026`) to decrypt credentials.

#### 6. Possible Cross-Question
**Q:** Could a user accidentally set both passwords to the same string?  
**A:** Technically possible since the browser cannot compare against the Firebase auth password after login, so UI guidance strongly advises choosing a separate, longer Master Passphrase (`>= 10` chars).

#### 7. Implementation Status
Implemented and tested

---

### Question 14
#### 1. Examiner Question
What are DEK and KEK, and why use two keys?

#### 2. Simple Hinglish Answer
Ma'am, DEK ka matlab hai Data Encryption Key—yeh ek random 256-bit key hai jo saare saved passwords ko encrypt karti hai. Aur KEK ka matlab hai Key Encryption Key—jo user ke Master Passphrase se PBKDF2 ke through banti hai aur sirf us DEK ko wrap (lock) karke rakhti hai. Do keys rakhne ke 2 bade fayde hain: pehla, agar vault mein 200 passwords hon, toh unlock karte waqt heavy PBKDF2 sirf 1 baar chalani padti hai (200 baar nahi); doosra, future mein agar user Master Passphrase badalna chahe toh sirf DEK ko re-wrap karna padega, saare 200 items re-encrypt nahi karne padenge.

#### 3. Short English Answer
The DEK (Data Encryption Key) is a randomly generated 256-bit AES-GCM key that encrypts vault credentials, while the KEK (Key Encryption Key) is derived from the Master Passphrase via PBKDF2 to wrap/protect the DEK. Using two keys runs the expensive KDF only once at unlock and decouples credential encryption from passphrase rotation.

#### 4. Technical Explanation
In `createVaultConfigEnvelope()` (`src/lib/vaultCrypto.ts`), `crypto.subtle.generateKey` creates a random 256-bit DEK, `deriveWrappingKey()` produces the KEK, and `crypto.subtle.wrapKey("raw", extractableDek, wrappingKey, ...)` outputs `wrappedKey` stored in `users/{uid}/vaultMetadata/config`. Unlock unwraps the DEK once into RAM as `extractable: false`.

#### 5. Practical Example
If a user has 50 saved credentials, unlocking runs PBKDF2 (`600,000` iterations, `~408–501 ms`) once to unwrap the DEK, then decrypts all 50 items almost instantaneously in milliseconds.

#### 6. Possible Cross-Question
**Q:** Why did you mark the unwrapped DEK `extractable: false` in Web Crypto?  
**A:** So JavaScript cannot export the raw DEK bytes out of the browser's `CryptoKey` object handle via `subtle.exportKey()`.

#### 7. Implementation Status
Implemented and tested

---

### Question 15
#### 1. Examiner Question
What is PBKDF2-SHA-256 and why use 600,000 iterations?

#### 2. Simple Hinglish Answer
Ma'am, PBKDF2-SHA-256 ek Password-Based Key Derivation Function hai jo human-typed Master Passphrase ko ek strong 256-bit cryptographic key (KEK) mein convert karta hai. Hamare purane Week-1 prototype mein `100,000` iterations the, lekin OWASP ke latest security standard ke hisaab se PBKDF2-SHA-256 ke liye kam se kam `600,000` iterations recommended hain. Isse har guess par hashing 6 guna zyada time leti hai—hamare benchmark mein ek unlock sirf ~408–501 ms leta hai jo user ke liye smooth hai, lekin attacker ke liye brute-force bahut slow ho jaata hai.

#### 3. Short English Answer
PBKDF2-HMAC-SHA-256 is a standardized key derivation function that stretches a user's passphrase using a salt and repeated hashing into a cryptographic key. Upgrading from 100,000 to 600,000 iterations aligns with OWASP guidance, slowing down offline brute-force attacks 6× while taking ~408–501 ms per unlock in our benchmark.

#### 4. Technical Explanation
`VAULT_KDF_ITERATIONS = 600_000` in `src/lib/vaultCrypto.ts` (`deriveWrappingKey`), stored inside each user's `kdf` metadata (`{ algorithm: "PBKDF2-SHA256", iterations: 600000, salt }`). `benchmarkKdfDerivation()` in `tests/vaultCrypto.test.ts` measured `407.89 ms`–`500.89 ms` in Node 22 Web Crypto.

#### 5. Practical Example
An attacker trying 1,000,000 guessed passphrases against a leaked `wrappedKey` must perform 600 billion SHA-256 operations instead of 100 billion, raising attack cost significantly.

#### 6. Possible Cross-Question
**Q:** Why didn't you use Argon2id instead of PBKDF2?  
**A:** Argon2id provides stronger memory-hardness against GPUs, which is a known trade-off, but browsers' native Web Crypto API (`crypto.subtle`) does not support Argon2id without bundling third-party WebAssembly libraries.

#### 7. Implementation Status
Implemented and tested

---

### Question 16
#### 1. Examiner Question
What is the difference between a salt and an IV?

#### 2. Simple Hinglish Answer
Ma'am, Salt aur IV dono random bytes hote hain aur dono secret nahi hote, lekin dono ka kaam bilkul alag hai. **Salt** (`128-bit` / 16 bytes) PBKDF2 key derivation mein use hota hai taaki agar do users same Master Passphrase bhi rakhein, toh unki derived KEK bilkul alag bane aur rainbow tables fail ho jayein. Jabki **IV / Nonce** (`96-bit` / 12 bytes) AES-GCM encryption mein use hota hai taaki same DEK se agar ek hi password do baar encrypt kiya jaye, toh har baar bilkul alag ciphertext generate ho.

#### 3. Short English Answer
A **Salt** (128-bit in SecurePass) is random input to PBKDF2 key derivation so identical passphrases yield different keys and defeat precomputed tables. An **IV/Nonce** (96-bit in SecurePass) is a unique per-encryption input to AES-GCM ensuring identical plaintexts encrypt to completely different ciphertexts under the same key.

#### 4. Technical Explanation
`SALT_LENGTH_BYTES = 16` is generated once per vault in `createVaultConfigEnvelope()` (and per backup in `createEncryptedBackup()`), whereas `IV_LENGTH_BYTES = 12` is generated freshly via `randomBytes(12)` every time `encryptVaultItem()` or `wrapKey()` runs (`src/lib/vaultCrypto.ts`).

#### 5. Practical Example
Test #5 in `tests/vaultCrypto.test.ts` encrypts `"SamePasswordEveryTime#1"` twice with the same `vaultKey` and asserts `first.iv !== second.iv` and `first.ciphertext !== second.ciphertext`.

#### 6. Possible Cross-Question
**Q:** Do salt and IV need to be kept secret?  
**A:** No, both can safely be stored publicly alongside ciphertext in Firestore; only randomness/uniqueness matters.

#### 7. Implementation Status
Implemented and tested

---

### Question 17
#### 1. Examiner Question
What is an authentication tag?

#### 2. Simple Hinglish Answer
Ma'am, authentication tag ek cryptographic checksum (MAC) hota hai jo AES-GCM mode encryption ke saath 128-bit (16 bytes) ka tag bana kar ciphertext ke end mein jod deta hai. Yeh tag guarantee karta hai ki encrypted data aur uska AAD (`uid` aur `itemId`) raste mein ya database mein bilkul bhi badla nahi gaya hai. Jab browser `decrypt()` ya `unwrapKey()` chalata hai, pehle woh tag verify hota hai—aur agar galat passphrase ho ya 1 byte bhi tampered ho, toh decryption turant reject ho jaati hai.

#### 3. Short English Answer
An authentication tag is a 128-bit integrity proof automatically appended to the ciphertext by AES-GCM. During decryption, Web Crypto recalculates and checks this tag—along with our UID/itemId AAD—and immediately rejects wrong passphrases or tampered data.

#### 4. Technical Explanation
In `src/lib/vaultCrypto.ts`, `AES_GCM_TAG_BYTES = 16`. That is why `validateVaultConfigEnvelope()` verifies `wrappedKey` is exactly `48` bytes (`32`-byte 256-bit DEK + `16`-byte GCM tag), and `decryptVaultItem()` rejects payloads shorter than `16` bytes or throwing `OperationError`.

#### 5. Practical Example
In `src/app/dashboard/crypto-demo/page.tsx` and `VaultGate.tsx`, entering a 1-character wrong passphrase results in `"Incorrect master passphrase or corrupted vault configuration"` because the 128-bit tag check fails.

#### 6. Possible Cross-Question
**Q:** What is AAD (Additional Authenticated Data) in your tag calculation?  
**A:** AAD (`securepass:vault-item:v2:{uid}:{itemId}`) is unencrypted context included in the GCM authentication tag so an item's ciphertext cannot be moved to another user or item ID.

#### 7. Implementation Status
Implemented and tested

---

### Question 18
#### 1. Examiner Question
What is the difference between hashing, encoding, and encryption?

#### 2. Simple Hinglish Answer
Ma'am, yeh teeno bilkul alag concepts hain:
1. **Encoding (jaise Base64):** Sirf data ka format badalna hai taaki binary bytes text/JSON mein store ho sakein—isme koi key nahi hoti, koi bhi decode kar sakta hai.
2. **Hashing (jaise SHA-256):** Ek one-way mathematical fingerprint hota hai jise wapas reverse karke original password nahi nikal sakte.
3. **Encryption (jaise AES-256-GCM):** Two-way process hai jisme key se data lock hota hai aur sahi key se wapas decrypt karke original password mil jaata hai.
SecurePass mein password verification ke liye Firebase hashing use karta hai, passwords store karne ke liye AES-256-GCM encryption use hoti hai, aur ciphertext/IV ko Firestore string mein rakhne ke liye Base64 encoding use hoti hai.

#### 3. Short English Answer
**Encoding** (e.g., Base64) reversibly converts binary formats for transport without secrecy; **Hashing** (e.g., SHA-256) is a one-way irreversible digest; **Encryption** (e.g., AES-256-GCM) reversibly locks data using a secret key. SecurePass uses AES-256-GCM to protect secrets, SHA-256 inside PBKDF2 for key derivation, and Base64 (`bytesToBase64`) to store binary buffers in Firestore JSON.

#### 4. Technical Explanation
`bytesToBase64()` and `base64ToBytes()` in `src/lib/vaultCrypto.ts` handle encoding; `PBKDF2` with `SHA-256` handles iterated key derivation; `AES-GCM` handles reversible authenticated encryption/decryption.

#### 5. Practical Example
If someone mistakes Base64 (`atob()`) for encryption, anyone can decode it in 1 second; we only apply Base64 *after* AES-256-GCM has already encrypted the bytes.

#### 6. Possible Cross-Question
**Q:** Why can't a password manager use SHA-256 hashing to store user site passwords?  
**A:** Because hashing is one-way—if you hashed a user's Gmail password, the user could never view or copy it back out later!

#### 7. Implementation Status
Implemented and tested

---

### Question 19
#### 1. Examiner Question
How are credentials encrypted before being saved in Firestore?

#### 2. Simple Hinglish Answer
Ma'am, jab user "Save Password" par click karta hai, toh `createEncryptedVaultItem()` sabse pehle client browser mein hi `crypto.randomUUID()` se ek unique `itemId` banata hai aur ek naya 96-bit random IV generate karta hai. Uske baad website title, URL, username, password aur notes ko ek JSON object mein bundle karke memory mein rakhi 256-bit DEK aur `uid + itemId` AAD ke saath AES-256-GCM se encrypt kar diya jaata hai. Phir Firestore mein sirf `version`, `iv`, `ciphertext`, aur timestamps save hote hain—koi plaintext field kabhi network par jaata hi nahi.

#### 3. Short English Answer
Before any Firestore write, `createEncryptedVaultItem()` generates a client-side UUID and a fresh 96-bit random IV, serializes `{ title, url, username, password, notes }` into JSON, and encrypts it via AES-256-GCM with the in-memory DEK and UID/itemId AAD. Only `{ version, iv, ciphertext, createdAt, updatedAt }` are transmitted to Firestore.

#### 4. Technical Explanation
Executed in `src/lib/vaultService.ts` (`createEncryptedVaultItem` / `updateEncryptedVaultItem`) calling `encryptVaultItem()` (`src/lib/vaultCrypto.ts`) and writing via Firebase modular `setDoc` / `updateDoc`. Updating an entry always generates a brand-new 96-bit IV while preserving `createdAt`.

#### 5. Practical Example
Saving `GitHub` with username `dev@gla.ac.in` results in a Firestore document having zero occurrences of `"GitHub"` or `"dev@gla.ac.in"`—just `version: 2`, `iv`, `ciphertext`, and server timestamps.

#### 6. Possible Cross-Question
**Q:** Why generate the `itemId` UUID on the client before calling Firestore instead of using `addDoc()`?  
**A:** Because we bind `itemId` into AES-GCM's AAD before encrypting, so knowing the document ID upfront lets us encrypt and write in one atomic `setDoc()` call.

#### 7. Implementation Status
Implemented and tested

---

### Question 20
#### 1. Examiner Question
How does the vault validate the master passphrase without storing it?

#### 2. Simple Hinglish Answer
Ma'am, hum Master Passphrase ya uska hash kahin store hi nahi karte—hum **Authenticated Key Unwrapping** se validate karte hain. Setup ke waqt browser random DEK banakar user ke passphrase se derived KEK ke saath AES-GCM `wrapKey()` karta hai aur `wrappedKey` Firestore mein rakh deta hai. Jab user unlock karne ke liye passphrase enter karta hai, toh browser wahi KEK dobara derive karke `unwrapKey()` try karta hai: agar passphrase sahi hai toh 128-bit GCM auth tag match hota hai aur vault khul jaata hai; galat hone par tag fail hota hai aur vault locked rehta hai.

#### 3. Short English Answer
SecurePass validates the Master Passphrase through authenticated key unwrapping rather than storing a passphrase hash. `unwrapVaultKey()` derives the KEK using the stored salt and attempts `AES-GCM` `unwrapKey()` on `wrappedKey`: only the exact passphrase satisfies the 128-bit authentication tag and UID AAD check.

#### 4. Technical Explanation
Implemented in `unwrapVaultKey()` (`src/lib/vaultCrypto.ts`). Before calling Web Crypto, `validateVaultConfigEnvelope()` verifies `version === 2`, algorithm `"PBKDF2-SHA256"`, bounded iterations (`100,000–5,000,000`), 16-byte salt, 12-byte IV, and 48-byte wrapped key size.

#### 5. Practical Example
If a user types `"MyPassphrase2026"` instead of `"MyPassphrase2026!"`, the derived KEK differs completely, `unwrapKey()` throws `OperationError`, and `VaultGate.tsx` shows a generic failure message.

#### 6. Possible Cross-Question
**Q:** Why not store a SHA-256 hash of the master passphrase in Firestore to check it faster?  
**A:** Storing a fast hash of the passphrase would give a database attacker an easy offline brute-force oracle without even attacking the key envelope; key unwrapping validates directly and securely.

#### 7. Implementation Status
Implemented and tested

---

## Section C: Firebase and Database (Q21–Q28)

### Question 21
#### 1. Examiner Question
What is the difference between Firebase Authentication and Cloud Firestore?

#### 2. Simple Hinglish Answer
Ma'am, Firebase Authentication aur Cloud Firestore do alag Firebase services hain: **Firebase Auth** sirf user ka identity aur login system manage karta hai (jaise signup, email/password verification, `uid`, reset email, aur login session). Jabki **Cloud Firestore** ek NoSQL cloud database hai jahan hum har user ke encrypted documents—yani `vaultMetadata/config` aur `vaultItems`—store karte hain. Auth batata hai ki "user kaun hai", aur Firestore `firestore.rules` ke through us `uid` ko sirf uska apna encrypted data access karne deta hai.

#### 3. Short English Answer
Firebase Authentication manages user identity, credentials, email verification, and signed ID tokens (`uid`), whereas Cloud Firestore is a NoSQL document database storing each user's encrypted vault metadata and ciphertext items. Firestore uses Firebase Auth's `request.auth.uid` inside Security Rules to isolate user data.

#### 4. Technical Explanation
`src/lib/firebase.ts` initializes both modular SDK singletons (`getAuth(app)` and `getFirestore(app)`). `AuthContext.tsx` observes Auth state, while `vaultService.ts` performs Firestore `getDoc`, `setDoc`, `updateDoc`, `deleteDoc`, and `getDocs` queries under `users/{uid}/...`.

#### 5. Practical Example
When a new user registers at `/register`, their account appears in Firebase Console under **Authentication → Users**, while their encrypted passwords appear under **Firestore Database → `users/{uid}/vaultItems`**.

#### 6. Possible Cross-Question
**Q:** If you delete a user from Firebase Authentication, does their Firestore data delete automatically?  
**A:** No—deleting an Auth user stops them from signing in (`request.auth` becomes invalid), but removing their Firestore documents cleanly requires an explicit delete flow or Firebase extension/Cloud Function.

#### 7. Implementation Status
Implemented and tested

---

### Question 22
#### 1. Examiner Question
Why use Firebase with Next.js rather than implement a Python backend immediately?

#### 2. Simple Hinglish Answer
Ma'am, shuru mein synopsis mein Python FastAPI backend ka option rakha gaya tha, lekin hamara core goal tha ek genuinely working, secure zero-knowledge password manager time par (Dec 5 deadline se pehle) deliver karna. Next.js + Firebase Auth + Cloud Firestore + Web Crypto ke saath hume production-grade identity handling, TLS transport, database rules isolation, aur zero plaintext exposure directly mil gaya—bina alag server deploy aur maintain kiye. Aur kyunki saari encryption client-side hoti hai, serverless architecture zero-knowledge model ke liye zyada clean bhi hai; future mein Python/Node backend sirf optional admin token revocation ya breach-check ke liye add ho sakta hai.

#### 3. Short English Answer
Using Next.js with Firebase Auth, Cloud Firestore, and browser Web Crypto allowed us to ship a complete zero-knowledge encrypted vault cleanly without maintaining extra infrastructure or duplicating authentication logic. Because encryption runs exclusively in the browser, Firebase acts purely as a hardened identity and ciphertext store.

#### 4. Technical Explanation
Our modular Next.js App Router codebase isolates database calls inside `src/lib/vaultService.ts` and auth inside `src/context/AuthContext.tsx`, avoiding unnecessary Docker/Redis/Python microservices while remaining extensible if server-side Admin SDK features (like cross-device token revocation) are added later.

#### 5. Practical Example
Instead of spending weeks building custom JWT auth, password-reset mailers, and database ACL middleware in Python, Firebase handles Auth and `firestore.rules` out of the box while we focused on DEK/KEK encryption, session controls, and rules testing.

#### 6. Possible Cross-Question
**Q:** What limitation did skipping a custom backend introduce?  
**A:** Features requiring privileged Admin credentials—specifically revoking Firebase refresh tokens across remote stolen devices and programmatic server MFA config—cannot run purely from a browser client.

#### 7. Implementation Status
Implemented and tested

---

### Question 23
#### 1. Examiner Question
What are Firestore Security Rules and `request.auth.uid`?

#### 2. Simple Hinglish Answer
Ma'am, Firestore Security Rules server-side rules hote hain jo Google ke Firestore servers par har read, create, update, aur delete request par chalte hain—chahe frontend bypass karke koi directly API call hi kyun na kare. `request.auth.uid` us logged-in user ki verified ID hoti hai jo Firebase Auth token se aati hai. Hamare `firestore.rules` mein `isOwner(userId)` check karta hai ki `request.auth != null && request.auth.uid == userId`, aur saath hi field types, string sizes, aur `hasOnly(...)` bhi validate karta hai taaki koi plaintext ya galat schema database mein save na kar sake.

#### 3. Short English Answer
Firestore Security Rules are server-enforced access control policies evaluated on every database request before data is read or written. `request.auth.uid` holds the caller's verified Firebase user ID from their signed token, ensuring each user can read/write only documents under their own `users/{uid}/...` path matching our ciphertext-only schema.

#### 4. Technical Explanation
Defined in `firestore.rules` and verified against `cloud-firestore-emulator-v1.18.2.jar` (`tests/firestoreRules.test.mjs`, 4/4 tests passing) as well as published on `pass-c6c3a`. Validates `version == 2`, `PBKDF2-SHA256`, iteration bounds `100000..5000000`, salt/iv lengths, ciphertext max `32768` chars, and immutable `createdAt`.

#### 5. Practical Example
Even if a rogue script crafts a write request to `users/userA/vaultItems/item-1` containing `{ password: "plaintext123" }`, Firestore rejects it with `403 PERMISSION_DENIED` because `hasOnly(['version', 'iv', 'ciphertext', 'createdAt', 'updatedAt'])` fails.

#### 6. Possible Cross-Question
**Q:** Can an attacker spoof `request.auth.uid` in an HTTP request?  
**A:** No—Firebase Auth ID tokens are cryptographically signed RS256 JWTs verified by Google's servers before `request.auth` is populated.

#### 7. Implementation Status
Implemented and tested

---

### Question 24
#### 1. Examiner Question
Does resetting a Firebase account password unlock the encrypted vault?

#### 2. Simple Hinglish Answer
Ma'am, bilkul nahi! Jab user login page par "Forgot password?" click karta hai, toh Firebase `sendPasswordResetEmail()` uska sirf **Firebase login account password** reset karta hai. Jab woh naye password se sign in karega, tab bhi uska vault locked hi rahega aur usse apna purana **Vault Master Passphrase** dalna padega. Agar reset email se vault khul jaata, toh iska matlab hota ki server ke paas encryption key hai—jo zero-knowledge security ko tod deta.

#### 3. Short English Answer
No. Resetting a Firebase account password via `"Forgot password?"` (`sendPasswordResetEmail`) only restores login access to Firebase Authentication. Because the Vault DEK is wrapped exclusively by the separate Master Passphrase, the vault stays encrypted and locked until the original Master Passphrase is entered.

#### 4. Technical Explanation
`src/app/login/page.tsx` explicitly warns users inside the reset panel: *"This resets your login password only. It does not reset or recover your vault master passphrase."* `VaultContext.tsx` still requires `unwrapVaultKey()` against `users/{uid}/vaultMetadata/config`.

#### 5. Practical Example
If a user forgets their login password, resets it via email, and logs back in, their saved credentials remain safely encrypted and require their original Master Passphrase to view.

#### 6. Possible Cross-Question
**Q:** Then why have "Forgot password?" on the login page at all?  
**A:** Because users frequently forget their account login password while remembering their Master Passphrase (or having an encrypted backup), so resetting login lets them regain access to their encrypted account.

#### 7. Implementation Status
Implemented and tested *(reset UI & warning implemented and code-verified; email delivery depends on Firebase Auth mail service)*

---

### Question 25
#### 1. Examiner Question
What does `onAuthStateChanged()` do?

#### 2. Simple Hinglish Answer
Ma'am, `onAuthStateChanged()` Firebase Auth SDK ka real-time listener hai jo hamesha nazar rakhta hai ki abhi koi user signed in hai ya signed out. Page refresh (`F5`) karne par jab React dobara start hota hai, toh yeh listener check karta hai ki Firebase session valid hai ya nahi, aur automatically user state restore kar deta hai. Hamare `AuthContext.tsx` mein humne iske andar ek aur security check lagaya hai: jab bhi `uid` change hota hai ya user logout hota hai, yeh turant `registerAccountCleanup()` call karke RAM se saari decrypted vault keys wipe kar deta hai.

#### 3. Short English Answer
`onAuthStateChanged()` is Firebase's real-time authentication state observer that restores the signed-in `User` across page reloads and reacts to sign-ins or sign-outs. In `AuthContext.tsx`, we also compare the previous `uid` on every change and immediately trigger memory cleanup hooks if the user logs out or switches accounts.

#### 4. Technical Explanation
Implemented in `src/context/AuthContext.tsx` inside `useEffect`, tracking `previousUidRef`. When `previousUidRef.current !== null && previousUidRef.current !== nextUid`, `runCleanupListeners()` executes synchronously, clearing `VaultContext` (`vaultKeyRef`, `items`) and `SessionContext` timers.

#### 5. Practical Example
If User A signs out and User B logs into the same browser session, `onAuthStateChanged()` detects the UID change and ensures zero residual items from User A remain in React state.

#### 6. Possible Cross-Question
**Q:** Why show `"Loading session..."` while `onAuthStateChanged` initializes?  
**A:** Because Firebase asynchronously checks persisted session tokens on page load; waiting for `loading` to become `false` prevents mistakenly redirecting already logged-in users to `/login`.

#### 7. Implementation Status
Implemented and tested

---

### Question 26
#### 1. Examiner Question
What happens during an internet outage?

#### 2. Simple Hinglish Answer
Ma'am, agar user ka internet band ho jaye toh hamara app crash nahi hota aur na hi jhootha "Saved successfully" message dikhata hai. Jab user Firestore se metadata load karne ya password save/edit/delete karne ki koshish karta hai, toh `vaultService.ts` clean connection error dikhata hai ki `"your changes were not saved to the cloud"`. Saath hi hum unlocked RAM state ko zabardasti delete nahi karte aur offline fallback ke naam par kabhi plaintext passwords `localStorage` mein save nahi karte—haalat normal hone par Retry button ya save dubara try ho sakta hai.

#### 3. Short English Answer
During a network outage, SecurePass fails safely: `getFirestoreErrorMessage()` surfaces clear offline warnings without faking cloud writes, never writes plaintext fallback data to disk, and keeps existing valid unlocked state intact until auto-lock expires. Standalone features like `/generator` and `/dashboard/crypto-demo` continue running locally in browser Web Crypto.

#### 4. Technical Explanation
`src/lib/vaultService.ts` catches Firestore `unavailable` / network errors and throws human-readable errors before `VaultContext.tsx` updates the in-memory `items` array. On initial load failures, `VaultGate.tsx` shows `"Retry Connection"` (`reloadVaultMetadata()`).

#### 5. Practical Example
If Wi-Fi drops just before clicking `"Save Password"`, the modal displays the Firestore network error instead of closing and pretending the entry was saved.

#### 6. Possible Cross-Question
**Q:** Why not enable Firestore offline persistence cache for passwords?  
**A:** Enabling persistent disk cache (`IndexedDB`) writes encrypted data locally; keeping strict online writes guarantees users know immediately whether cloud persistence actually succeeded.

#### 7. Implementation Status
Implemented but not browser-verified *(error handling coded in `vaultService.ts` / `VaultGate.tsx`; offline browser simulation not executed separately)*

---

### Question 27
#### 1. Examiner Question
How can deleted Firestore records be recovered?

#### 2. Simple Hinglish Answer
Ma'am, jab user kisi credential ko delete confirm karta hai (`DeleteConfirmModal`), toh woh document Firestore se permanently `deleteDoc()` ho jaata hai—Firebase par recycle bin nahi hota. Isliye pehle toh hum deletion se pehle ek confirmation modal dikhate hain taaki galti se click na ho. Aur agar koi credential galti se delete ho jaye, toh recovery ka ek hi safe tarika hai: user apne off-device exported **Encrypted JSON Backup** se `Security Center` mein restore kar sakta hai (bina existing records overwrite kiye).

#### 3. Short English Answer
Deleting a credential calls Firestore `deleteDoc()` permanently without a cloud trash bin, protected first by a confirmation modal (`DeleteConfirmModal.tsx`). Deleted records can only be recovered if the user previously exported an off-device encrypted backup JSON (`vaultBackup.ts`), which restores missing entries without overwriting existing ones.

#### 4. Technical Explanation
`deleteEncryptedVaultItem()` (`src/lib/vaultService.ts`) runs `deleteDoc()` only after user confirmation in `DeleteConfirmModal.tsx`. During backup restore, `importCredentials()` (`src/context/VaultContext.tsx`) compares `(title, url, username)` and re-adds deleted records cleanly while skipping duplicates.

#### 5. Practical Example
A user accidentally deletes their GitHub credential; by uploading last week's `securepass-backup-*.json` in Security Center and entering the backup passphrase, `importCredentials` restores only the missing GitHub entry (`added: 1, skipped: existing`).

#### 6. Possible Cross-Question
**Q:** What if they never exported a backup?  
**A:** Then deleted items cannot be recovered from SecurePass, unless the project team had enabled paid Firestore point-in-time recovery at the Google Cloud infrastructure level.

#### 7. Implementation Status
Implemented and tested

---

### Question 28
#### 1. Examiner Question
Are Firebase Web SDK keys public or private?

#### 2. Simple Hinglish Answer
Ma'am, `.env.local` mein jo `NEXT_PUBLIC_FIREBASE_*` keys hoti hain (`apiKey`, `authDomain`, `projectId`, `appId`), woh **public client identifiers** hoti hain—private secrets nahi. Google aur Firebase ka design hi aisa hai ki har browser client ko yeh config chahiye hoti hai Firebase servers se connect karne ke liye. Security in keys ko chhupane se nahi, balki **Firebase Auth verification** aur server-side **`firestore.rules`** se aati hai. Haan, **Firebase Admin SDK private key** (service account JSON) hamesha strictly secret hoti hai—aur humne kabhi koi Admin private key client ya repo mein nahi rakhi.

#### 3. Short English Answer
Firebase Web SDK configuration values (`NEXT_PUBLIC_FIREBASE_*`) are intentionally public client identifiers required by browsers to connect to Firebase services; security comes from Firebase Auth tokens and `firestore.rules`, not key secrecy. By contrast, Firebase Admin SDK service-account private keys are strictly confidential and are never included in our repo.

#### 4. Technical Explanation
`src/lib/firebase.ts` reads `NEXT_PUBLIC_FIREBASE_*` only for client initialization (`initializeApp`). Even if someone inspects the browser bundle and copies `apiKey` + `projectId`, `firestore.rules` still rejects unauthenticated or cross-user requests (`403 Permission Denied`).

#### 5. Practical Example
If a stranger reads `projectId: "pass-c6c3a"` in Chrome DevTools Network tab and attempts to query `users/userA/vaultItems`, Firestore denies access because they lack User A's signed Firebase ID token.

#### 6. Possible Cross-Question
**Q:** Then why put them in `.env.local` and `.gitignore` instead of hardcoding them in `firebase.ts`?  
**A:** Keeping environment config in `.env.local` makes switching Firebase projects (dev vs staging) clean without editing source code and respects team repository hygiene.

#### 7. Implementation Status
Implemented and tested

---

## Section D: Sessions and Device Security (Q29–Q35)

### Question 29
#### 1. Examiner Question
What is session-based authentication?

#### 2. Simple Hinglish Answer
Ma'am, session-based authentication ka matlab hai ki jab user ek baar login kar leta hai, toh usse har click ya page change par baar-baar apna email aur account password nahi dalna padta. Firebase Auth browser mein signed tokens manage karta hai taaki user authenticated rahe. Lekin SecurePass mein humne iske upar ek extra privacy rule rakha hai: Firebase session `F5` refresh par active reh sakta hai, par **Vault Master Key** sirf React RAM mein rehti hai—matlab refresh karne par user ko login dubara nahi karna padega, lekin vault phir bhi locked milega jab tak Master Passphrase na daalo.

#### 3. Short English Answer
Session-based authentication preserves a user's signed-in identity across page navigations and refreshes without re-entering account credentials every request. In SecurePass, Firebase Auth manages the account session while our `VaultContext` intentionally keeps the unwrapped vault key strictly volatile in RAM so refreshes re-lock the vault.

#### 4. Technical Explanation
Firebase Auth persists the user session locally and notifies `AuthProvider` (`onAuthStateChanged`), while `SessionProvider` (`src/context/SessionContext.tsx`) enforces configurable idle (`120s`) and absolute (`900s`) wall-clock limits. Meanwhile `VaultContext.tsx` holds `vaultKeyRef` solely in memory.

#### 5. Practical Example
After signing in and unlocking the vault, pressing `F5` keeps the user logged in on `/dashboard`, while automatically showing `"Unlock Your Vault"` to protect saved credentials.

#### 6. Possible Cross-Question
**Q:** Why not keep the user's Master Passphrase in `sessionStorage` so F5 doesn't lock the vault?  
**A:** Saving the Master Passphrase or DEK in `sessionStorage` leaves secrets accessible to disk inspection or malicious scripts across reloads; our design prioritizes safety over skipping unlock on refresh.

#### 7. Implementation Status
Implemented and tested

---

### Question 30
#### 1. Examiner Question
What is the difference between vault auto-lock and automatic logout?

#### 2. Simple Hinglish Answer
Ma'am, dono mein clear difference hai:
1. **Vault Auto-Lock (`60` seconds inactivity):** Ismein sirf saved passwords wala vault lock hota hai—RAM se `vaultKey` aur decrypted passwords delete ho jaate hain, lekin user Firebase account mein abhi bhi signed in rehta hai. Dobara passwords dekhne ke liye bas Master Passphrase dalna padta hai.
2. **Automatic Logout (`120` seconds inactivity ya `900` seconds max session):** Ismein poora Firebase Auth session hi `signOut()` ho jaata hai aur user `/login` page par redirect ho jaata hai—matlab dubara aane ke liye email, Firebase password, aur Master Passphrase sab dalna padega.

#### 3. Short English Answer
**Vault auto-lock (`60s` idle)** purges the decrypted items and vault key from RAM while keeping the user signed into Firebase so they only re-enter their Master Passphrase. **Automatic logout (`120s` idle or `900s` max)** locks the vault *and* calls Firebase `signOut()`, redirecting to `/login` so full re-authentication is required.

#### 4. Technical Explanation
`evaluateSessionClock()` in `src/lib/sessionConfig.ts` checks `vaultAutoLockSeconds` (`60`) independently of `idleLogoutSeconds` (`120`) and `maxSessionSeconds` (`900`). At 60s idle, `SessionContext.tsx` calls `lockVault()`; at 120s idle (after a 15s warning modal) or 900s max, it calls `performForcedLogout()`.

#### 5. Practical Example
If a user steps away for 75 seconds, they return to `"Unlock Your Vault"` (quick unlock with Master Passphrase). If they leave for 3 minutes, they are redirected to `/login?reason=idle`.

#### 6. Possible Cross-Question
**Q:** What happens if the user is inactive for 105 seconds?  
**A:** At 60s the vault locked, and at 105s (`120 - 15`) `SessionWarningModal` pops up with a live `15s` countdown offering `"Stay Signed In"` or `"Logout Now"`.

#### 7. Implementation Status
Implemented and tested

---

### Question 31
#### 1. Examiner Question
How do timeouts handle background tabs and sleeping devices?

#### 2. Simple Hinglish Answer
Ma'am, ek common bug hota hai ki agar developers sirf `setTimeout()` use karein, toh Chrome background tabs mein timers slow kar deta hai ya laptop sleep mode mein timer ruk jaata hai—jisse 2 minute wala logout 2 ghante baad bhi nahi hota. Isse bachne ke liye humne **wall-clock timestamps (`Date.now()`)** use kiye hain jo `localStorage` mein sirf login time aur last activity time rakhte hain (koi password nahi). Jaise hi user tab par wapas aata hai ya laptop wake hota hai, `visibilitychange` aur `focus` events immediately real elapsed time check karke instant lock aur sign-out kar dete hain.

#### 3. Short English Answer
Because browsers throttle `setTimeout`/`setInterval` in background tabs and pause timers during device sleep, SecurePass evaluates real elapsed wall-clock time (`Date.now()`) against stored `sessionStartTs` and `lastActivityTs` timestamps. On `visibilitychange` or `focus` events, expired sessions lock and sign out immediately upon wakeup.

#### 4. Technical Explanation
In `src/context/SessionContext.tsx`, `evaluateNow()` runs every 1s *and* inside `visibilitychange` / `focus` listeners, plus once immediately on mount/refresh (`preCheck`). Pure `evaluateSessionClock()` logic in `src/lib/sessionConfig.ts` is unit-tested (`tests/sessionConfig.test.ts` #4 & #5) for sleeping/resumed clock jumps.

#### 5. Practical Example
A user logs in at 2:00 PM, switches to another app or puts their laptop to sleep for 20 minutes, and wakes it at 2:20 PM: the very millisecond the tab gains focus, `evaluateNow()` detects `now - lastActivityTs > 120s` and immediately signs them out.

#### 6. Possible Cross-Question
**Q:** Do you store any secrets in `localStorage` for this?  
**A:** No—only numeric epoch timestamps (`securepass:session:start:{uid}`, `securepass:session:activity:{uid}`), never passphrases, keys, or credentials.

#### 7. Implementation Status
Implemented and tested *(wall-clock logic unit-tested; manual idle auto-lock/logout verified by user; multi-minute sleep test not separately scripted)*

---

### Question 32
#### 1. Examiner Question
How does multi-tab logout synchronization work?

#### 2. Simple Hinglish Answer
Ma'am, agar user ne SecurePass ke do browser tabs khol rakhe hain aur Tab 1 mein Logout button dabata hai, toh Tab 2 purane state mein open nahi rehna chahiye. Humne `SessionContext.tsx` mein `window.addEventListener("storage", ...)` use kiya hai. Jab ek tab sign out karta hai, toh woh `localStorage` mein `securepass:session:logout` timestamp likhta hai—jisko sunte hi doosre saare open tabs turant apni vault RAM wipe karke `logout()` aur `/login` redirect chala dete hain. Isi tarah ek tab mein activity hone par doosre tab ka idle timer bhi sync rehta hai.

#### 3. Short English Answer
Multi-tab coordination uses browser `window.addEventListener("storage")` events in `SessionContext.tsx`. When any tab logs out, it writes `securepass:session:logout` to `localStorage`, prompting all sibling tabs in the same browser to lock their vault memory and sign out immediately; activity timestamps are likewise shared across tabs.

#### 4. Technical Explanation
Inside `SessionContext.tsx`, `performForcedLogout()` calls `writeTimestamp(LOGOUT_BROADCAST_KEY, Date.now())`. Other open tabs receive the `StorageEvent` and immediately execute `lockVault()` + `logout()` + `router.replace("/login?reason=signed-out")`.

#### 5. Practical Example
Opening `/dashboard` in Tab A and `/dashboard/vault` in Tab B, then clicking `"Logout"` in Tab A causes Tab B to lock its decrypted state and redirect to `/login` automatically.

#### 6. Possible Cross-Question
**Q:** Does `storage` event sync work across completely different browsers like Chrome and Edge or incognito windows?  
**A:** No—`localStorage` `storage` events only coordinate tabs sharing the same browser profile and origin; separate browsers or devices have independent sessions.

#### 7. Implementation Status
Implemented but not browser-verified *(coded in `SessionContext.tsx`; multi-tab browser test not yet formally executed)*

---

### Question 33
#### 1. Examiner Question
Does frontend logout invalidate an already stolen Firebase token?

#### 2. Simple Hinglish Answer
Ma'am, iska imaandar answer hai **Nahi**—aur yeh hume clear pata hona chahiye. Jab frontend `signOut(auth)` call karta hai, toh woh sirf current browser se Firebase session aur cookies clear karta hai aur hamari vault RAM wipe karta hai. Lekin agar koi attacker pehle hi kisi tarah valid Firebase ID token ya refresh token chura chuka hai, toh woh token tab tak valid reh sakta hai jab tak server par Firebase Admin SDK se `revokeRefreshTokens(uid)` call na kiya jaye. Isliye hamare Security Center mein button `"Logout This Device"` likha hai, fake `"Sign Out All Devices"` nahi.

#### 3. Short English Answer
No. Frontend `signOut()` clears Firebase session tokens and memory on the current browser, but it cannot revoke an already-extracted refresh token or remote session. Server-side token revocation requires Firebase Admin SDK (`revokeRefreshTokens`) running on a trusted backend.

#### 4. Technical Explanation
`AuthContext.tsx` calls client modular `fbSignOut(auth)`. Because SecurePass currently has no privileged Admin SDK backend (and intentionally never ships Admin credentials to the client), `src/app/dashboard/security/page.tsx` explicitly documents this exact limitation under `"Logout This Device"`.

#### 5. Practical Example
If a stolen ID token (valid up to 1 hour) was copied before clicking `"Logout This Device"`, the browser clears cleanly, while server-side revocation of that token would require a backend endpoint.

#### 6. Possible Cross-Question
**Q:** Even if an attacker steals a Firebase ID token, can they decrypt your vault passwords?  
**A:** No—the ID token only allows reading encrypted ciphertext from Firestore, not decrypting it without the separate Master Passphrase.

#### 7. Implementation Status
Implemented and tested *(client logout tested; limitation accurately documented)*

---

### Question 34
#### 1. Examiner Question
How are timeout values configured through `.env.local`?

#### 2. Simple Hinglish Answer
Ma'am, humne char `NEXT_PUBLIC_*` environment variables `.env.local` aur `.env.example` mein define kiye hain: `NEXT_PUBLIC_VAULT_AUTOLOCK_SECONDS=60`, `NEXT_PUBLIC_IDLE_LOGOUT_SECONDS=120`, `NEXT_PUBLIC_SESSION_WARNING_SECONDS=15`, aur `NEXT_PUBLIC_MAX_SESSION_SECONDS=900`. Hamara `parseSessionConfig()` function inhe read karke strictly validate karta hai—agar koi galti se negative number, text, ya invalid warning time daal de, toh app crash hone ke bajaye safe default values aur valid bounds par fallback kar leta hai. Settings page par user current active timeouts dekh bhi sakta hai.

#### 3. Short English Answer
All four timeout settings (`60s`, `120s`, `15s`, `900s`) are read from `NEXT_PUBLIC_*` variables in `.env.local` by `getSessionConfig()` in `src/lib/sessionConfig.ts`. `parseSessionConfig()` validates positive integers within safe bounds, ensures `warningSeconds < idleLogoutSeconds`, and falls back to defaults if invalid.

#### 4. Technical Explanation
`parsePositiveInt()` in `src/lib/sessionConfig.ts` uses `/^\d+$/` and min/max clamping (`vaultAutoLock`: `10–86400s`, `idleLogout`: `20–86400s`, `maxSession`: `60–604800s`, `warning`: `5–3600s` and `< idleLogoutSeconds`). Tested in `tests/sessionConfig.test.ts` #1 and #2, and rendered read-only in `src/app/dashboard/settings/page.tsx`.

#### 5. Practical Example
If someone accidentally sets `NEXT_PUBLIC_IDLE_LOGOUT_SECONDS="abc"` or `"-10"`, `parseSessionConfig()` automatically falls back to `120` seconds instead of breaking timers with `NaN`.

#### 6. Possible Cross-Question
**Q:** Do users need to restart Next.js after changing `.env.local` timeouts?  
**A:** Yes—because `NEXT_PUBLIC_*` variables are embedded at compile/dev bundle time in Next.js, restarting `npm run dev` or rebuilding applies updated values.

#### 7. Implementation Status
Implemented and tested

---

### Question 35
#### 1. Examiner Question
Why use both idle timeouts and absolute session expiry?

#### 2. Simple Hinglish Answer
Ma'am, dono alag-alag risk cover karte hain: **Idle Timeout (`120` seconds)** tab bachata hai jab user kaam chhod kar kahin chala jaye aur laptop unattended reh jaye. Lekin agar koi attacker ya shared-PC user mouse hilata rahe ya `"Stay Signed In"` click karta rahe, toh idle timeout kabhi trigger hi nahi hoga! Isliye **Absolute Max Session (`900` seconds / 15 min)** zaroori hai—yeh login start hone ke 15 minute baad har haal mein force logout kar deta hai, chahe user active hi kyun na ho.

#### 3. Short English Answer
Idle timeouts (`120s`) protect unattended devices when a user walks away, whereas absolute session expiration (`900s`) caps total session lifetime even during continuous activity. Crucially, clicking `"Stay Signed In"` resets only inactivity, never bypassing the 900-second maximum cap.

#### 4. Technical Explanation
In `src/context/SessionContext.tsx`, `staySignedIn()` updates `lastActivityRef.current = now` while leaving `sessionStartRef.current` unchanged. In `evaluateSessionClock()`, `maxElapsedMs >= maxSessionMs` takes top precedence and returns `logoutReason: "max-session"` (`tests/sessionConfig.test.ts` #6).

#### 5. Practical Example
If a student uses SecurePass on a lab computer and clicks `"Stay Signed In"` at 105s, they stay signed in—but at the 15-minute mark (`900s`), `SessionContext` unconditionally redirects to `/login?reason=max-session`.

#### 6. Possible Cross-Question
**Q:** In `SessionWarningModal`, why show `"Maximum session time remaining"` alongside the idle countdown?  
**A:** So the user transparently knows how much absolute session time remains before forced sign-out, and our countdown uses `Math.min(idleRemainingSeconds, maxSessionRemainingSeconds)` so it never lies.

#### 7. Implementation Status
Implemented and tested

---

## Section E: Backup and MFA (Q36–Q41)

### Question 36
#### 1. Examiner Question
How does encrypted backup export work?

#### 2. Simple Hinglish Answer
Ma'am, Security Center mein jab vault unlocked hota hai, toh user **"Export Encrypted Backup"** mein apna ek backup passphrase daal kar `.json` file download kar sakta hai. Browser locally ek naya 128-bit salt aur ek naya 256-bit backup DEK banata hai, backup passphrase par 600,000 PBKDF2 iterations chalata hai, aur saare credentials ko `AES-256-GCM` se encrypt karke `securepass-backup` version 2 JSON banata hai. Is file mein koi plaintext password, master passphrase, ya live vault key bilkul nahi hoti.

#### 3. Short English Answer
While unlocked, `createEncryptedBackup()` in `src/lib/vaultBackup.ts` generates a fresh salt, a fresh 256-bit backup DEK, and encrypts all vault records using AES-256-GCM with AAD `"securepass-backup:v2"` before downloading a `.json` file. No plaintext passwords, passphrases, or unwrapped keys are ever written to the file.

#### 4. Technical Explanation
`src/app/dashboard/security/page.tsx` calls `createEncryptedBackup(items, exportPassphrase)` (`MIN_BACKUP_PASSPHRASE_LENGTH = 10`), creates a `Blob` download `securepass-backup-YYYY-MM-DD.json`, and clears the passphrase input. Each backup creates its own independent wrapped DEK so the live vault's non-extractable DEK never needs exporting.

#### 5. Practical Example
Exporting 2 credentials produces JSON containing `format: "securepass-backup"`, `version: 2`, `itemCount: 2`, `kdf`, `wrappedKey`, and `payload`—verified by `tests/vaultBackup.test.ts` #1 and confirmed working manually.

#### 6. Possible Cross-Question
**Q:** Why generate a separate backup DEK instead of just copying the Firestore `vaultItems` directly into JSON?  
**A:** Copying Firestore documents directly binds them to the original account's UID (`AAD`) and forces the same master passphrase; a dedicated backup envelope works even when restoring into a new Firebase account after total account loss.

#### 7. Implementation Status
Implemented and tested

---

### Question 37
#### 1. Examiner Question
What happens if the backup is corrupted or the wrong passphrase is entered?

#### 2. Simple Hinglish Answer
Ma'am, restore karte waqt hamara code Firestore mein ek bhi record likhne se pehle 3 strict checks chalata hai: pehle `parseEncryptedBackupJson()` file size (`max 5 MB`), JSON format, `version == 2`, aur Base64 lengths check karta hai; doosra `decryptEncryptedBackup()` authentication tag verify karta hai—galat passphrase ya tampered ciphertext hone par turant error throw hota hai; aur teesra, duplicate items (`title`, `url`, `username`) overwrite karne ke bajaye safely skip kar deta hai.

#### 3. Short English Answer
Before modifying Firestore, `parseEncryptedBackupJson()` rejects invalid JSON, wrong formats/versions, or files over 5 MB, and `decryptEncryptedBackup()` verifies the AES-GCM authentication tags. Any wrong passphrase or corrupted byte aborts restoration safely with zero writes, and valid restores skip existing duplicates to prevent overwriting.

#### 4. Technical Explanation
Implemented in `src/lib/vaultBackup.ts` and `importCredentials()` in `src/context/VaultContext.tsx`, and verified in `tests/vaultBackup.test.ts` (#3 wrong passphrase, #4 tampered ciphertext, #5 wrong format/version/5 MB limit).

#### 5. Practical Example
Uploading a modified backup JSON or typing one wrong character in the backup passphrase shows `"Backup integrity verification failed"` or `"Incorrect backup passphrase or corrupted backup file"`, leaving the existing vault untouched.

#### 6. Possible Cross-Question
**Q:** What if the `itemCount` header in the backup JSON is manually changed to hide deleted entries?  
**A:** `decryptEncryptedBackup()` checks `decryptedRecords.length !== backup.itemCount` and aborts with `"Backup item count mismatch; restore aborted."`

#### 7. Implementation Status
Implemented and tested

---

### Question 38
#### 1. Examiner Question
Why is TOTP 2FA not yet implemented despite being in the project title?

#### 2. Simple Hinglish Answer
Ma'am, yeh project hamari synopsis aur initial proposal ke hisaab se "with Two-Factor Authentication (2FA)" title par start hua tha. Jab humne V2 mein real production-grade TOTP MFA implement karne ke liye Firebase project `pass-c6c3a` check kiya, toh official Firebase docs aur project status se pata chala ki TOTP MFA (`TotpMultiFactorGenerator`) sirf **Firebase Authentication with Identity Platform** upgrade ke baad chalta hai—jisme billing/Spark-limit changes aur Admin configuration prerequisites lagte hain. Hum chahte toh JavaScript mein fake 6-digit OTP dikha sakte the, par humne dishonest fake security nahi banayi aur UI + docs mein honestly `"Prerequisite Pending"` mark kiya hai.

#### 3. Short English Answer
The project title reflects the original academic proposal, and while investigating real TOTP MFA implementation, we confirmed that official Firebase TOTP MFA (`TotpMultiFactorGenerator`) requires upgrading `pass-c6c3a` to Firebase Authentication with Identity Platform and enabling MFA configuration via Admin/REST APIs. Rather than faking frontend-only OTPs or silently enabling billing changes, we honestly marked TOTP MFA as blocked pending that upgrade.

#### 4. Technical Explanation
Verified via Firebase MCP on `pass-c6c3a` (`Billing Enabled: No`) and official Firebase docs (`firebase.google.com/docs/auth/web/totp-mfa`). Standard Firebase Auth does not support MFA (`Product Comparison: Multi-factor authentication = No`). `src/app/dashboard/security/page.tsx` and `docs/v2/otp-implementation-status.md` document exact console steps to enable it later, and Email Verification (a mandatory MFA prerequisite) is already built.

#### 5. Practical Example
If an examiner opens `/dashboard/security`, the Two-Factor Authentication card clearly shows badge `"Prerequisite Pending"` and explains the Identity Platform requirement honestly instead of simulating a fake QR/OTP popup.

#### 6. Possible Cross-Question
**Q:** Why couldn't you just use `otplib` in JavaScript and store a TOTP secret in Firestore?  
**A:** Storing a TOTP secret in client-readable Firestore or verifying the 6-digit code in browser JavaScript allows any attacker to read the secret or bypass the UI check—only server-verified MFA (Identity Platform) actually enforces second-factor authentication before issuing Firebase ID tokens.

#### 7. Implementation Status
Blocked *(requires Firebase Identity Platform project upgrade / billing review on `pass-c6c3a`)*

---

### Question 39
#### 1. Examiner Question
What is the difference between OTP and TOTP?

#### 2. Simple Hinglish Answer
Ma'am, **OTP** (One-Time Password) ek general term hai—koi bhi password jo sirf ek baar use hota hai, jaise SMS ya email par aane wala code. Jabki **TOTP** (Time-Based One-Time Password, RFC 6238) ek specific offline algorithm hai jisme shared secret key aur current 30-second time window (`HMAC-SHA1`) se har 30 seconds mein naya 6-digit code banta hai—bina SMS ya internet ke, jaise Google Authenticator app mein hota hai.

#### 3. Short English Answer
**OTP** is a broad term for any single-use code (typically delivered via SMS or email), whereas **TOTP** (Time-Based One-Time Password, RFC 6238) is an offline algorithm combining a shared secret and the current 30-second timestamp to generate rotating 6-digit codes inside authenticator apps without SMS delivery risks.

#### 4. Technical Explanation
In Firebase Identity Platform (`TotpMultiFactorGenerator`), enrollment generates a `TotpSecret` URI scanned as a QR code by an authenticator app, and Firebase's backend validates 30-second time intervals (`adjacentIntervals` clock drift) before minting an MFA-verified token.

#### 5. Practical Example
SMS OTP fails if your phone has zero mobile signal or suffers SIM-swapping attacks, whereas Google Authenticator generates valid 6-digit TOTP codes completely offline every 30 seconds.

#### 6. Possible Cross-Question
**Q:** Why is TOTP preferred over SMS OTP for a password manager?  
**A:** SMS can be intercepted via SIM-swapping or SS7 attacks, while TOTP secrets stay inside the user's authenticator app.

#### 7. Implementation Status
Blocked *(conceptual knowledge; real Firebase TOTP MFA blocked pending Identity Platform upgrade)*

---

### Question 40
#### 1. Examiner Question
How is SecurePass different from Google Authenticator and Microsoft Authenticator?

#### 2. Simple Hinglish Answer
Ma'am, Google Authenticator aur Microsoft Authenticator sirf **2FA TOTP token generators** hain—woh login ke waqt 6-digit codes generate karte hain, lekin aapke websites ke usernames, notes, aur passwords encrypt karke manage karne ke liye full password manager vault nahi hain. Jabki **SecurePass** ek **Client-Side Encrypted Password Vault + Password Generator** hai jo aapke saare credentials ko AES-256-GCM se encrypt karke cloud mein store karta hai, aur future mein Authenticator apps ko *apne* account ki 2FA security ke liye use karne ke liye design kiya gaya hai.

#### 3. Short English Answer
Google Authenticator and Microsoft Authenticator are 2FA authenticator apps that generate rotating 6-digit TOTP codes for logins, whereas SecurePass is a zero-knowledge encrypted credential vault and password generator. In a complete deployment, an authenticator app acts as the second factor protecting the SecurePass account itself.

#### 4. Technical Explanation
SecurePass manages encrypted `{ title, url, username, password, notes }` records in Firestore (`vaultService.ts`) with DEK/KEK wrapping (`vaultCrypto.ts`), unbiased password generation (`passwordGenerator.ts`), and encrypted backups (`vaultBackup.ts`), whereas authenticator apps generate RFC 6238 codes from enrolled TOTP secrets.

#### 5. Practical Example
You use SecurePass to store and generate strong unique passwords for 30 websites, and you would use Google Authenticator to provide the 6-digit second factor when signing into SecurePass (once Identity Platform TOTP is enabled).

#### 6. Possible Cross-Question
**Q:** Should someone store both their website passwords AND their TOTP 2FA secrets inside the exact same vault?  
**A:** Security best practice separates them (or keeps strong second-factor protection on the vault), because storing passwords and 2FA codes in one place creates a single point of failure if unlocked.

#### 7. Implementation Status
Implemented and tested *(vault & generator implemented; TOTP MFA integration blocked on Identity Platform)*

---

### Question 41
#### 1. Examiner Question
How would you recover if the authenticator device is lost?

#### 2. Simple Hinglish Answer
Ma'am, agar TOTP MFA enable ho aur user ka phone (jisme Google Authenticator tha) kho jaye, toh account lockout se bachne ke liye do real solutions hote hain: pehla, enrollment ke waqt single-use **backup recovery codes** generate karke offline print/save karwana; aur doosra, administrator support verification ke baad Firebase Admin SDK se us user ka enrolled TOTP factor unenroll karwana (`multiFactor().unenroll()`). Lekin important baat yeh hai ki bina verification bypass kiye kabhi frontend se MFA disable nahi hona chahiye.

#### 3. Short English Answer
If an enrolled TOTP authenticator device is lost, safe recovery relies on pre-generated single-use backup recovery codes stored offline at enrollment time, or verified administrative unenrollment via Firebase Admin SDK. Users must never be allowed to bypass MFA via unverified client calls.

#### 4. Technical Explanation
Per official Identity Platform documentation (`enabling-totp-mfa`), removing a lost factor requires either signing in with another enrolled second factor (or recovery code flow) or privileged server-side `admin.auth().updateUser(uid, { multiFactor: ... })` / `unenroll()` after reauthentication.

#### 5. Practical Example
If a user drops their phone into water before switching devices, entering one of their printed 8-character backup recovery codes (in a full MFA system) allows signing in and re-enrolling a new phone.

#### 6. Possible Cross-Question
**Q:** If an admin removes MFA on Firebase after identity verification, does the admin suddenly see the user's vault passwords?  
**A:** No—removing Firebase MFA only lets them attempt Firebase login again; the vault still remains locked behind the user's Master Passphrase.

#### 7. Implementation Status
Planned *(not implemented because Milestone 7 TOTP MFA is blocked on Identity Platform)*

---

## Section F: Generator, UX and Engineering (Q42–Q50)

### Question 42
#### 1. Examiner Question
Why use `crypto.getRandomValues()` instead of `Math.random()`?

#### 2. Simple Hinglish Answer
Ma'am, JavaScript ka normal `Math.random()` ek predictable pseudo-random generator hota hai jo cryptography ke liye safe nahi hai—agar attacker kuch outputs dekh le toh agla output guess karna aasan ho sakta hai. Jabki `crypto.getRandomValues()` OS ke hardware/cryptographic entropy source (CSPRNG) se genuine unpredictable random numbers deta hai. Aur humne ek extra step bhi liya: simple `% pool.length` karne par modulo bias aata hai, isliye humne `getUnbiasedRandomInt()` mein **rejection sampling** aur **Fisher-Yates shuffle** lagaya hai taaki har character bilkul equal probability se aaye.

#### 3. Short English Answer
`Math.random()` is a non-cryptographic, predictable PRNG unsuitable for security secrets. SecurePass uses Web Crypto's `crypto.getRandomValues()` CSPRNG combined with rejection sampling (`getUnbiasedRandomInt`) and Fisher-Yates shuffling so character selection is both unpredictable and free of modulo bias.

#### 4. Technical Explanation
In `src/lib/passwordGenerator.ts`, `getUnbiasedRandomInt(max)` discards any 32-bit unsigned integer `>= Math.floor(2^32 / max) * max`, guarantees one random character from each selected class (`uppercase`, `lowercase`, `numbers`, `special`), fills remaining slots from `pool`, and shuffles uniformly. Tested by 7 unit tests in `tests/passwordGenerator.test.ts` (including verifying zero `Math.random` calls in code).

#### 5. Practical Example
For a 26-letter uppercase pool, `2^32 % 26 = 4`, meaning naive `% 26` slightly favors `A–D`; rejection sampling discards the top 4 integers (`>= 4294967292`) so every letter has an exact equal probability.

#### 6. Possible Cross-Question
**Q:** Does your password generator automatically save generated passwords to Firestore?  
**A:** No—generated passwords stay strictly in transient UI state until the user explicitly copies or clicks `"Save Password"` inside an unlocked vault.

#### 7. Implementation Status
Implemented and tested

---

### Question 43
#### 1. Examiner Question
How does the system evaluate password strength?

#### 2. Simple Hinglish Answer
Ma'am, hamara password generator aur credential modal `evaluatePasswordStrength()` function use karta hai jo 7 rules par score calculate karta hai: length (`>= 10`, `>= 14`, `>= 18`) aur 4 character types (uppercase, lowercase, digits, symbols). Is score ke base par woh user ko simple color bar dikhata hai (`Weak`, `Fair`, `Good`, `Strong`). Aur main yeh bhi honestly batana chahunga ki yeh ek fast client-side heuristic guide hai—true dictionary/breach checking (jaise `zxcvbn` ya HaveIBeenPwned k-anonymity) nahi hai, aur Master Passphrase ke liye hum alag se kam se kam 10 characters enforce karte hain.

#### 3. Short English Answer
`evaluatePasswordStrength()` computes a 7-point heuristic score across three length thresholds (`>=10`, `>=14`, `>=18`) and four character classes, mapping results to `Weak`, `Fair`, `Good`, or `Strong`. It is a simple visual guide rather than a dictionary/breach estimator, while Master Passphrases additionally require a minimum of 10 characters (`evaluateMasterPassphraseStrength`).

#### 4. Technical Explanation
Implemented in `src/lib/passwordGenerator.ts` (`evaluatePasswordStrength`) and `src/lib/vaultCrypto.ts` (`evaluateMasterPassphraseStrength`), tested in `tests/passwordGenerator.test.ts` #6.

#### 5. Practical Example
A 6-character password `"abc123"` scores `<= 2` (`Weak`), whereas a 16-character generated password with all 4 classes (`X9!kP2@mR7#vL4$qW8`) scores `7/7` (`Strong`, green bar).

#### 6. Possible Cross-Question
**Q:** Why can a 7-rule meter occasionally overrate a pattern like `"Abcdefgh123456!@"`?  
**A:** Rule-based meters check character diversity and length rather than dictionary words or keyboard sequences, which is why adding `zxcvbn` entropy estimation is a smart future upgrade.

#### 7. Implementation Status
Implemented and tested

---

### Question 44
#### 1. Examiner Question
How did you make SecurePass user-friendly?

#### 2. Simple Hinglish Answer
Ma'am, pichli review mein aapne bilkul sahi point out kiya tha ki normal users ko dark hacker dashboards ya salt/IV jaisi heavy technical terms samajh nahi aati. Isliye humne V2 UI ko clean white background (`#FAFAFA` aur `#FFFFFF` cards) ke saath bilkul simple banaya hai: clean sidebar (`Dashboard`, `My Passwords`, `Password Generator`, `Security Center`, `Settings`), clear search bar, one-click Copy buttons, Add modal ke andar hi strong password button, aur plain Hindi/English friendly error messages. Saari cryptographic technical details (salt/IV/ciphertext) humne normal vault se hata kar ek alag optional **Encryption Lab** page par rakh di hain.

#### 3. Short English Answer
We designed SecurePass for non-technical users using a minimal light-mode interface (`#FAFAFA` / `#FFFFFF` with `#2563EB` accents), a 5-item sidebar, plain-language error messages, inline password generation inside the Add modal, and one-click copy/reveal controls. All raw cryptographic details (salt, IV, ciphertext) are kept out of the primary vault and isolated inside the optional `Encryption Lab` (`/dashboard/crypto-demo`).

#### 4. Technical Explanation
Built across `src/components/DashboardShell.tsx` (responsive drawer + `Escape` support + keyboard focus rings in `globals.css`), `src/components/CredentialList.tsx`, `src/components/CredentialModal.tsx`, and `src/components/DeleteConfirmModal.tsx`.

#### 5. Practical Example
A beginner sees `"Add Password"` and `"Copy"` rather than `"PBKDF2 Salt"` or `"96-bit Nonce"`, while examiners who want to inspect raw encryption steps can visit `/dashboard/crypto-demo`.

#### 6. Possible Cross-Question
**Q:** Why not display a `"95% Protected"` security score donut chart on the dashboard?  
**A:** Because security percentages without real breach telemetry are fake vanity metrics that mislead users; we only show real counts, lock status, and verified timeout settings.

#### 7. Implementation Status
Implemented and tested

---

### Question 45
#### 1. Examiner Question
Why exclude ambiguous characters?

#### 2. Simple Hinglish Answer
Ma'am, jab user kisi naye computer ya TV screen par generated password dekh kar manually type karta hai, toh `0` (zero) aur `O` (capital O), ya `1` (one), `l` (small L), aur `I` (capital I) bilkul ek jaise dikhte hain. Is confusion ki wajah se user galat password type karke baar-baar login fail kar leta hai. Isliye `Exclude ambiguous characters` checkbox enable karne par hum `/[0O1lI]/g` ko character pool aur required character sets dono se filter kar dete hain.

#### 3. Short English Answer
Characters like `0` vs `O` and `1` vs `l` vs `I` look visually identical in many fonts, causing frustrating login errors when users manually transcribe generated passwords. Enabling `excludeAmbiguous` strips `/[0O1lI]/g` from both the active character pool and guaranteed character sets.

#### 4. Technical Explanation
Defined as `AMBIGUOUS_CHARS_REGEX = /[0O1lI]/g` in `src/lib/passwordGenerator.ts` (originally added by Ayushmaan in PR #3 and refactored into the unbiased generator). Verified across 30 runs of 64-character generation in `tests/passwordGenerator.test.ts` #4.

#### 5. Practical Example
A student typing their Wi-Fi or college ERP password off a phone screen toggles `Exclude ambiguous characters` and gets `kR8#mP4$vN9!xQ2@` without guessing whether a character is `l` or `1`.

#### 6. Possible Cross-Question
**Q:** Does removing 5 characters (`0, O, 1, l, I`) weaken a 16-character password significantly?  
**A:** Removing 5 characters out of ~88 only slightly reduces charset size (`88` → `83`), still leaving ~102 bits of randomness at length 16—more than enough for practical security.

#### 7. Implementation Status
Implemented and tested

---

### Question 46
#### 1. Examiner Question
What are the risks of reusing passwords across websites?

#### 2. Simple Hinglish Answer
Ma'am, agar koi user ek hi password apne college portal, shopping site, aur Gmail par reuse karta hai, aur unmein se ek chhoti shopping website hack ho jaati hai, toh attackers **Credential Stuffing** attack karte hain. Matlab automated bots usi leaked email + password combination ko Amazon, GitHub, aur banking sites par try karte hain—aur ek leak se saare accounts compromise ho jaate hain. SecurePass ka built-in unbiased Password Generator aur encrypted vault har site ke liye alag unique password rakhna bilkul easy banata hai.

#### 3. Short English Answer
Reusing one password across multiple services exposes every account to **Credential Stuffing**: when one small site suffers a data breach, attackers automatically replay those leaked email-password pairs across banking, email, and social sites. A password manager eliminates this domino effect by storing a unique strong password per site.

#### 4. Technical Explanation
`CredentialModal.tsx` integrates `generateCryptographicPassword()` directly beside the password input so users create unique 16+ character random credentials in one click and encrypt each independently in Firestore.

#### 5. Practical Example
If a forum leaks `student@gla.ac.in / CommonPass123`, automated scripts can log into their GitHub or email within minutes—whereas unique generated passwords isolate any single breach to that one site.

#### 6. Possible Cross-Question
**Q:** Does SecurePass currently check if a saved password has appeared in public breaches like HaveIBeenPwned?  
**A:** No—breach lookup (k-anonymity API integration) is not implemented in V2 yet and is a planned future improvement.

#### 7. Implementation Status
Implemented and tested *(unique generation & storage implemented; HIBP breach audit planned)*

---

### Question 47
#### 1. Examiner Question
How is SecurePass different from existing password managers?

#### 2. Simple Hinglish Answer
Ma'am, commercially Bitwarden ya 1Password bahut mature products hain jinke paas browser extensions, mobile apps, aur multi-year security audits hain—hum unse zyada secure hone ka jhootha claim nahi karte. SecurePass ka focus ek **transparent, beginner-friendly B.Tech academic architecture** banana tha jisme zero-knowledge client encryption (`AES-256-GCM` + `PBKDF2 600k` DEK/KEK), configurable timeouts, strict tested Firestore rules, encrypted portable backups, aur students ke liye optional **Encryption Lab** ek simple clean Next.js + Firebase codebase mein ek saath milte hain.

#### 3. Short English Answer
Commercial tools like Bitwarden and 1Password offer mature browser autofill extensions, native mobile apps, and independent third-party audits, which an academic project cannot match in scope. SecurePass differentiates itself as a transparent, clean, zero-knowledge educational and practical web vault combining Next.js 16, Web Crypto DEK/KEK wrapping, tested Firestore rules, configurable auto-lock, and an optional Encryption Lab.

#### 4. Technical Explanation
Built strictly with browser Web Crypto + Firebase Auth/Firestore + Next.js App Router, avoiding opaque server code while demonstrating verifiable security boundaries (`firestore.rules`, `tests/*.test.*`) and honest reporting of incomplete/blocked features (TOTP MFA).

#### 5. Practical Example
Unlike simple student CRUD projects that store passwords in plain MySQL/MongoDB or use weak `CryptoJS.AES.encrypt(pass, "secret")` hardcoded keys, SecurePass uses per-user random DEKs, 600,000 KDF rounds, AAD context binding, and verified database isolation rules.

#### 6. Possible Cross-Question
**Q:** What single feature would make SecurePass genuinely competitive for daily personal use?  
**A:** Building a browser autofill extension (to prevent phishing domains and avoid clipboard exposure) plus enabling Identity Platform TOTP MFA.

#### 7. Implementation Status
Implemented and tested

---

### Question 48
#### 1. Examiner Question
What was your personal contribution, and how did you verify AI-generated code?

#### 2. Simple Hinglish Answer
Ma'am, hum bilkul honestly batate hain ki humne development speed badhane ke liye AI tools (Cursor / Google Antigravity) ki help li—lekin humne kabhi blind copy-paste nahi kiya. Har team member ne apne module ko review aur verify kiya: maine architecture design, Firebase console setup (`pass-c6c3a`), Firestore Security Rules publish karne, aur live browser testing (`login`, `ciphertext check`, `F5 lock`, `60s/120s timeout`, `backup restore`, `cross-user denial`) par kaam kiya. Saath hi humne code verify karne ke liye `npx tsc --noEmit`, `npm run lint`, `npm run build`, `25` unit tests, aur `4` Firestore emulator security rules tests chalaye—aur AI ke purane mock/dark components aur fake OTP ideas ko deliberately reject aur delete kiya.

#### 3. Short English Answer
We openly used AI assistants (Cursor / Google Antigravity) to accelerate implementation, while guiding the architecture, configuring Firebase Console (`pass-c6c3a`), rejecting unsafe suggestions like fake frontend OTPs and mock cards, and verifying every module through `tsc`, `eslint`, `next build`, 25 unit tests, 4 Firestore rules tests, and live manual testing. Each team member reviewed and owns explaining their assigned area.

#### 4. Technical Explanation
Git history (`main` + `feature/securepass-v2`) records actual team PRs (PR #2 Nishant, PR #3 Ayushmaan, PR #4 Utpal, integration by Anukalp; auth/session manual review by Dileep). Verification commands in `package.json` (`test:unit`, `test:rules`, `lint`, `build`) confirm runtime behavior empirically.

#### 5. Practical Example
During testing, automated checks caught 4 React 19 `set-state-in-effect` issues, a Node ESM type-import bug in `vaultBackup.ts`, and an early wrapped-key length edge case—all of which we fixed and re-verified before accepting the code.

#### 6. Possible Cross-Question
**Q:** How did you catch mistakes made by the AI?  
**A:** By running strict TypeScript + ESLint, writing negative security tests (wrong passphrases, tampered ciphertexts, cross-user Firestore 403 tests), and inspecting Firestore Console directly instead of trusting UI messages.

#### 7. Implementation Status
Implemented and tested

---

### Question 49
#### 1. Examiner Question
Is SecurePass production-ready? What remains to be done?

#### 2. Simple Hinglish Answer
Ma'am, nahi—main ise "production-ready" nahi bolunga, kyunki ek real commercial password manager ke liye abhi kuch zaroori cheezein baaki hain. Hamara core encrypted vault, auth, session timeouts, security rules, aur encrypted backup cleanly kaam karta hai. Lekin commercial production ke liye hume: (1) Identity Platform upgrade karke real TOTP 2FA enable karna, (2) server-side Admin SDK endpoint se cross-device token revocation aur rate limiting add karna, (3) Master Passphrase change/rotation flow, (4) HaveIBeenPwned breach checking aur `zxcvbn` strength analysis, aur (5) professional external security audit + browser E2E suite (Playwright) complete karna baaki hai.

#### 3. Short English Answer
No—SecurePass is a solid, verified final-year prototype with real encryption and database isolation, not commercial production software yet. Remaining work includes enabling Identity Platform TOTP MFA, adding backend Admin SDK cross-device token revocation, implementing master passphrase rotation, adding breach checks (`HIBP`), and passing an independent security audit.

#### 4. Technical Explanation
Documented transparently in `docs/v2/implemented-vs-planned.md` and `docs/v2/security-model.md`. Current V2 satisfies academic zero-knowledge security fundamentals without fabricating production certifications.

#### 5. Practical Example
Right now a user can safely demonstrate encrypted cloud storage and recovery on `localhost`, whereas launching publicly to thousands of users would first require enabling Identity Platform MFA, custom domain HTTPS, CSP headers, and backend rate-limiting.

#### 6. Possible Cross-Question
**Q:** What HTTP security header would you add first before deploying Next.js publicly?  
**A:** A strict **Content-Security-Policy (CSP)** header to mitigate XSS script injection risks, along with HSTS (`Strict-Transport-Security`).

#### 7. Implementation Status
Implemented and tested *(honest assessment documented across `docs/v2/`)*

---

### Question 50
#### 1. Examiner Question
How would you scale SecurePass to 100,000 users?

#### 2. Simple Hinglish Answer
Ma'am, 100,000 users tak scale karne ke liye hamara architecture already achhi position mein hai kyunki heavy encryption/decryption (PBKDF2 aur AES-GCM) server par nahi, balki har user ke apne browser CPU par run hota hai—toh server CPU bottleneck nahi banta! Database side par Cloud Firestore horizontally auto-scale karta hai aur har user ka path `users/{uid}/vaultItems` isolated hai, isliye queries `O(user_items)` rehti hain. Bas hume pagination add karni hogi (1,000+ items wale heavy users ke liye), Firebase Blaze plan + App Check lagana hoga DDoS/bot abuse rokne ke liye, aur Admin SDK backend / Cloud Functions se remote token revocation aur audit logs handle karne honge.

#### 3. Short English Answer
Because PBKDF2 and AES-256-GCM execute on each client's device rather than a central server, cryptographic CPU load naturally scales horizontally with users, and Firestore partitions data cleanly per `users/{uid}`. Scaling to 100,000 users mainly requires upgrading to Firebase Blaze (for Identity Platform's 50k+ MAU tier and Firestore quotas), adding Firestore query pagination, enabling Firebase App Check against abuse, and adding a backend for remote session revocation.

#### 4. Technical Explanation
In `src/lib/vaultService.ts`, `fetchEncryptedVaultItems()` currently loads all `vaultItems` via `getDocs()`; at high item counts per user, cursor pagination (`startAfter`, `limit`) and cached decrypted indexing in RAM would optimize bandwidth. On the auth layer, Identity Platform Blaze tier raises Spark's 3,000 DAU limit to 50,000 free MAUs + metered scaling.

#### 5. Practical Example
With 100,000 users simultaneously unlocking their vaults at 9:00 AM, zero PBKDF2 hashing hits our servers—each user's laptop spends ~450 ms locally while Firestore only serves small indexed document reads per UID.

#### 6. Possible Cross-Question
**Q:** Would searching inside encrypted items break at scale if you paginate Firestore reads?  
**A:** Yes—because titles and usernames are encrypted, search runs in browser RAM over decrypted items, so either all encrypted items for one user are fetched/cached in session RAM (most personal vaults have <500 items, <500 KB) or an encrypted search-index pattern is introduced later.

#### 7. Implementation Status
Planned *(architectural scalability path documented)*

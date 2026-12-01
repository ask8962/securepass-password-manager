# 13 — Top 20 High-Priority Examiner Viva Questions (Quick Spoken Answers)

Prepared specifically around our supervisor's practical security questions (server hacking, laptop theft, server crash, recovery, trust, usability, AI assistance, and TOTP 2FA honesty). Each answer is concise enough to speak naturally in **20–35 seconds** without memorizing long textbook definitions.

---

### 1. What happens if the SecurePass server or Firebase database is hacked?
- **Hinglish:** *"Ma'am, agar Firestore hack ho jaye tab bhi attacker ko plaintext passwords ya website titles nahi milenge, kyunki browser har record ko `AES-256-GCM` se encrypt karke bhejta hai. Database mein sirf ciphertext, 96-bit IV, salt aur wrapped key rehti hai. Haan, agar user ne weak Master Passphrase rakha ho toh offline brute-force risk rehta hai, isliye hum 10+ chars aur `600,000` PBKDF2 rounds use karte hain."*
- **Short English:** Firestore only holds AES-256-GCM ciphertexts, IVs, salts, and wrapped DEKs—zero plaintext passwords. Only weak user-chosen passphrases remain vulnerable to offline brute-force attacks.

### 2. What happens if someone steals a user's email and Firebase login password (or Google login)?
- **Hinglish:** *"Ma'am, agar attacker Firebase login ya Google account access kar le toh woh sirf dashboard khol payega—saved passwords phir bhi locked rahenge. Kyunki account login aur Vault Master Passphrase bilkul alag hain. Bina Master Passphrase ke vault decrypt nahi ho sakta."*
- **Short English:** Account authentication and vault decryption are independent; a stolen login lets an attacker reach the `Unlock Your Vault` screen, not the decrypted secrets. (Though without MFA, an attacker with UID access could delete encrypted items.)

### 3. What happens if the user's laptop or phone is stolen while locked?
- **Hinglish:** *"Ma'am, hamari app `localStorage` ya `IndexedDB` mein koi password ya encryption key save nahi karti. 60 seconds mein vault lock aur 120 seconds mein idle logout browser RAM clean kar deta hai, isliye locked/closed laptop se data nahi nikalta."*
- **Short English:** Secrets live only in volatile RAM and purge after 60s inactivity (`120s` logout). On a locked or idle device, zero credentials remain readable in browser storage.

### 4. What happens if the laptop is stolen while the vault is actively unlocked?
- **Hinglish:** *"Ma'am, bilkul sach bolun toh agar chor ne unlocked screen ke 60 seconds ke andar laptop chheen liya, toh tab tak RAM ya screen par data expose ho sakta hai jab tak 60s auto-lock ya 900s hard cap fire na ho. Koi bhi web app OS lock screen (`Win + L`) aur disk encryption ki jagah nahi le sakti."*
- **Short English:** While actively unlocked inside the 60s window, secrets exist in browser memory. Auto-lock, masked passwords, and the 900s session cap shrink the exposure window, while OS lock screen remains essential.

### 5. What happens if Firebase servers crash or the user is offline?
- **Hinglish:** *"Ma'am, server outage par app jhootha 'Saved' message nahi dikhata—`vaultService.ts` clean network error deta hai aur insecure plaintext cache nahi banata. Aur permanent cloud loss se bachne ke liye user encrypted JSON backup off-device export aur restore kar sakta hai."*
- **Short English:** Temporary outages surface honest network errors without faking saves or caching plaintext; permanent outages are handled via portable `securepass-backup` v2 encrypted JSON backups.

### 6. Can users reset a forgotten Master Passphrase using "Forgot password?"?
- **Hinglish:** *"Ma'am, nahi. 'Forgot password?' sirf Firebase login password reset karta hai—Master Passphrase kabhi server par jaata hi nahi. Agar Master Passphrase bhool gaye aur alag backup JSON nahi hai, toh zero-knowledge ki wajah se data recover nahi ho sakta. Yeh hum setup par checkbox se pehle confirm karwate hain."*
- **Short English:** No. Email reset restores only Firebase login identity. Because the Master Passphrase never touches servers, forgotten passphrases cannot be reset without an external encrypted backup JSON.

### 7. How do you detect modified, corrupted, or swapped ciphertext?
- **Hinglish:** *"Ma'am, hum `AES-256-GCM` use karte hain jo 128-bit authentication tag aur `uid + itemId` AAD attach karta hai. Database mein 1 bit badalne par ya galat passphrase dalne par tag fail hote hi decryption turant reject ho jaati hai."*
- **Short English:** Every key wrap and item encryption includes a 128-bit GCM auth tag bound to `uid` and `itemId` AAD, immediately rejecting tampering or cross-record swaps.

### 8. Can encryption protect against keyloggers or malicious browser extensions?
- **Hinglish:** *"Ma'am, nahi. Encryption sirf Firestore storage aur HTTPS network traffic ko bachati hai. Agar device mein pehle se keylogger ya malicious extension hai, toh woh typed passphrase ya unlocked screen data read kar sakta hai."*
- **Short English:** No. Client-side encryption protects stored/transmitted data, not compromised endpoints with active keyloggers or privileged malicious extensions.

### 9. Why should users trust SecurePass instead of normal student CRUD apps?
- **Hinglish:** *"Ma'am, student apps aksar plaintext ya hardcoded key store karte hain. Humne open verifiable Web Crypto DEK/KEK encryption, 600k PBKDF2 rounds, `firestore.rules` cross-user isolation, auto-lock timers, aur honest error/MFA reporting use ki hai—aur Firestore Console par ciphertext live dikhaya jaa sakta hai."*
- **Short English:** Users can inspect verified client encryption, server-enforced `firestore.rules` (403 cross-user tests), volatile RAM lifecycle, and zero fake security claims.

### 10. How do Firestore Security Rules isolate different users?
- **Hinglish:** *"Ma'am, `firestore.rules` mein `request.auth != null && request.auth.uid == userId` laga hai aur `hasOnly(...)` sirf `version`, `iv`, `ciphertext`, aur timestamps allow karta hai. Baaki sab default mein blocked hai (`403 Permission Denied`)."*
- **Short English:** `firestore.rules` enforces `request.auth.uid == userId`, restricts `vaultItems` writes strictly to ciphertext schema fields via `hasOnly()`, and denies everything else by default.

### 11. What are DEK and KEK, and why use two keys?
- **Hinglish:** *"Ma'am, DEK ek random 256-bit key hai jo saare passwords encrypt karti hai, aur KEK Master Passphrase + salt se ban kar sirf DEK ko wrap karti hai. Isse 200 passwords kholne par heavy PBKDF2 sirf 1 baar chalti hai."*
- **Short English:** The random 256-bit DEK encrypts vault records, while the PBKDF2-derived KEK wraps the DEK—running the heavy KDF once per unlock and enabling future passphrase rotation.

### 12. Why PBKDF2-SHA-256 with 600,000 iterations instead of Argon2id?
- **Hinglish:** *"Ma'am, OWASP standard PBKDF2-SHA-256 ke liye 600,000 rounds recommend karta hai jo offline attacks ko 6× slow karta hai (~400 ms unlock). Humne Argon2id ki jagah native Web Crypto PBKDF2 liya taaki browser standard mein zero unreviewed WASM dependency rahe."*
- **Short English:** PBKDF2-HMAC-SHA256 (600,000 rounds) meets OWASP benchmarks natively in `crypto.subtle` without third-party WASM dependencies, while recognizing Argon2id's stronger GPU resistance.

### 13. What is the difference between 60s vault auto-lock and 120s/900s auto-logout?
- **Hinglish:** *"Ma'am, 60s idle par sirf vault lock hota hai (RAM keys clear, Firebase login active); jabki 120s idle par (`15s` warning ke baad) ya 900s total cap par Firebase poora sign out karke `/login` bhej deta hai. Sab `Date.now()` wall-clock se check hota hai."*
- **Short English:** 60s wipes volatile vault memory; 120s idle (after a 15s warning modal) and 900s absolute session cap call `signOut()` using tamper-resistant `Date.now()` elapsed checks.

### 14. Why does "Logout This Device" say "This Device" instead of "All Devices"?
- **Hinglish:** *"Ma'am, kyunki client browser ka `signOut()` sirf is browser aur same browser ke tabs ko logout karta hai. Kisi chori hue phone ka stolen refresh token globally revoke karne ke liye server-side Firebase Admin SDK chahiye, jo future phase mein hai."*
- **Short English:** Client `signOut()` cannot revoke remote refresh tokens; true global revocation requires Firebase Admin SDK (`revokeRefreshTokens`) on a trusted server.

### 15. Why is Google Sign-In NOT Two-Factor Authentication, and why is TOTP pending?
- **Hinglish:** *"Ma'am, Google Sign-In sirf account login (`Something you log in with`) hai—2FA nahi. Aur real Firebase TOTP MFA (`TotpMultiFactorGenerator`) sirf Identity Platform upgrade ke baad chalta hai (`pass-c6c3a` abhi Spark plan par hai). Humne nakli frontend OTP nahi banaya aur Security Center mein `Prerequisite Pending` likha hai."*
- **Short English:** Google OAuth authenticates identity cleanly while still requiring the Master Passphrase, and it is not 2FA. Official TOTP MFA is blocked pending Identity Platform upgrade rather than faked on the client.

### 16. Why use `crypto.getRandomValues()` + rejection sampling in the Password Generator?
- **Hinglish:** *"Ma'am, `Math.random()` predictable hota hai, isliye hum native CSPRNG `crypto.getRandomValues()` ke saath rejection sampling aur Fisher-Yates shuffle use karte hain taaki zero modulo bias rahe."*
- **Short English:** Web Crypto's CSPRNG with rejection sampling and Fisher-Yates shuffling ensures unpredictable, uniformly distributed characters (`8–128` length, optional `[0O1lI]` exclusion).

### 17. How does Encrypted Backup Export & Restore work safely?
- **Hinglish:** *"Ma'am, user backup passphrase se `securepass-backup` v2 JSON export kar sakta hai jisme naya 256-bit backup DEK aur `AES-256-GCM` ciphertext hota hai (zero plaintext). Restore par 5 MB cap, format, auth tag check hota hai aur duplicate records overwrite nahi hote."*
- **Short English:** `vaultBackup.ts` exports zero plaintext secrets in an encrypted v2 envelope and verifies size, schema, and GCM tags before non-destructively restoring missing entries.

### 18. Why did you choose Firebase + Next.js instead of building a custom Python FastAPI server first?
- **Hinglish:** *"Ma'am, client-side encryption zero-knowledge hai—hume user auth, TLS, aur Firestore rules reliability ek clean deadline mein chahiye thi. Server CPU par encryption load na dalkar browser Web Crypto aur Firebase Rules use karna zyada modular aur practical sabit hua."*
- **Short English:** Next.js + Firebase Auth + Firestore Security Rules delivered hardened auth and isolated storage quickly while keeping encryption strictly client-side; an Admin SDK backend remains additive for remote token revocation.

### 19. How did you verify AI-assisted development and ensure code quality?
- **Hinglish:** *"Ma'am, humne AI tools (Cursor / Antigravity) use kiye lekin blindly trust nahi kiya: old mock/dark UI aur fake OTP ideas hataaye, `npx tsc --noEmit`, `eslint`, `next build`, unit tests, Firestore Emulator 403 rules tests, aur live Firebase Console verification khud run kiye."*
- **Short English:** Every AI-assisted module was audited, stripped of placeholder mocks, and verified with strict TypeScript, ESLint, production build, automated unit tests, Firestore emulator rules tests, and live testing.

### 20. Is SecurePass ready for commercial release today? What are its top 3 gaps?
- **Hinglish:** *"Ma'am, academic prototype ke liye yeh genuinely secure aur verified hai, lekin commercial production ke liye 3 cheezein baaki hain: (1) Identity Platform TOTP MFA, (2) Backend Admin SDK global logout/rate-limiting, aur (3) Browser extension autofill + CSP/external security audit."*
- **Short English:** It is a strong verified academic zero-knowledge prototype, not commercial production software yet—pending Identity Platform TOTP MFA, backend session revocation, and browser autofill + external audit.

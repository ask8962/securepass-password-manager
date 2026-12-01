# 13 — Top 20 Critical Viva Questions

**SecurePass V2 · Group G195 · GLA University, Mathura**  
**Prepared:** 1 December 2026 · **Project presentation:** 5 December 2026  
**Purpose:** Most useful rapid preparation for the mentor’s practical security concerns

> **Evidence note:** This package is based on the AI development report supplied by the project team and the team's nine reported successful live tests. The author did not access the local source repository or independently reproduce the tests. Where code paths are named, they are taken from that report and should be checked against the actual working tree before final submission.

## Prepare in this order

First master **server hack, device theft, server crash, master passphrase loss, AES-GCM, DEK/KEK, Firestore rules, sessions and unfinished MFA**. You should be able to speak each answer in about 15–25 seconds.

### 1. What happens if Firebase/Firestore is hacked?

**Say this:** Ma’am, attacker ko Firestore records mil jaayein to woh normally ciphertext dekhega, original passwords directly nahi. Actual decrypt karne ke liye vault key chahiye jo master passphrase se protected hai. Lekin weak passphrase par offline guessing possible hai aur hacked browser alag risk hai.

**If mam cross-questions — Is the database completely safe then?** No. Confidentiality has defenses, but availability, malicious clients and weak secrets still matter.

### 2. What if an attacker knows the Firebase login password?

**Say this:** Firebase login se attacker account ke ciphertext tak pahunch sakta hai, lekin vault unlock ke liye alag master passphrase chahiye. Dono secret same ya weak hue to risk badh jayega. Account password change aur real MFA future controls hain.

**If mam cross-questions — Is this already 2FA?** No. A vault passphrase is an encryption secret; actual second-factor enforcement is different.

### 3. What if a locked laptop or phone is stolen?

**Say this:** Agar vault locked hai to thief ko unlock passphrase chahiye. App inactivity par vault lock aur later Firebase logout karti hai. Lekin device malware aur stolen browser sessions ka risk zero nahi hota.

**If mam cross-questions — Can remote logout solve theft?** Not completely; client logout is local and remote token revocation needs trusted infrastructure.

### 4. What if the device is stolen while the vault is unlocked?

**Say this:** Unlocked vault mein plaintext temporarily available hota hai, toh attacker passwords copy kar sakta hai. Auto-lock exposure time reduce karega but instant theft stop nahi karega. Isi liye sensitive services ke passwords rotate karna pad sakta hai.

**If mam cross-questions — Why keep keys in RAM?** The app needs cryptographic key access to decrypt records while the user is actively using the vault.

### 5. What if Firestore becomes unavailable or crashes?

**Say this:** Cloud offline hua to server reads/writes fail ho sakte hain. App fake saved message nahi dikhani chahiye. Separately saved encrypted backup recovery mein help karega, lekin outage aur permanent data loss same problem nahi hain.

**If mam cross-questions — Does AES encryption prevent outages?** No; encryption protects confidentiality, not cloud availability.

### 6. What if the master passphrase is forgotten?

**Say this:** Master passphrase se KEK banti hai jo DEK unlock karti hai. Passphrase lost ho aur separate recovery key bhi na ho, to vault irrecoverable ho sakta hai. Firebase password reset is problem ko solve nahi karta.

**If mam cross-questions — Can support simply reset vault encryption?** Not without a predesigned recovery key; otherwise it would undermine confidentiality.

### 7. How do you stop User A reading User B’s vault?

**Say this:** Firestore rules mein authenticated user UID ko document path ke owner UID se compare kiya gaya hai. User A ke token se User B ka path request karne par deny milna chahiye. Emulator tests aur team browser test dono reported pass hain.

**If mam cross-questions — Why need rules if records are encrypted?** Rules also protect authorization, metadata exposure and data modification.

### 8. What are encryption and decryption?

**Say this:** Encryption readable username/password ko key ki help se ciphertext banata hai. Decryption right key se usse wapas readable banata hai. SecurePass encryption browser mein karta hai aur Firestore mein ciphertext rakhta hai.

**If mam cross-questions — Why not hashing?** Password managers must retrieve saved website passwords; hashes are not reversible.

### 9. What is AES-256-GCM and why use it?

**Say this:** AES-256-GCM ek authenticated encryption mode hai. 256-bit key use hoti hai aur tag data tampering detect karne mein help karta hai. Wrong key ya changed ciphertext par decrypt fail hoga.

**If mam cross-questions — Does 256-bit mean unhackable?** No; implementation bugs and compromised devices remain possible.

### 10. What is the difference between Firebase password and master passphrase?

**Say this:** Firebase password user identity ke liye hai; master passphrase vault key unlock karti hai. Ek first lock aur ek second lock samjho. Firebase reset se master passphrase automatically reset nahi hoti.

**If mam cross-questions — Is this two-factor authentication?** No. It is a separate encryption step, not an independent login factor.

### 11. What are DEK and KEK?

**Say this:** DEK randomly generated vault key hai jo actual saved items encrypt karti hai. KEK master passphrase se derived hoti hai jo DEK ko wrap/unwrap karti hai. Isse vault data key aur login secret ka role separate rahta hai.

**If mam cross-questions — Why not encrypt every item directly with the passphrase?** Key separation supports controlled rewrapping and simpler data-key lifecycle.

### 12. What is PBKDF2-SHA-256 and why 600,000 iterations?

**Say this:** PBKDF2 passphrase aur random salt se cryptographic key derive karta hai. 600,000 rounds har password guess expensive banate hain. AI report ka ~408ms benchmark sirf us environment ka hai; weak passphrase fir bhi crack ho sakti hai.

**If mam cross-questions — Why not infinite iterations?** Too many rounds hurt usability and performance; work factor must be benchmarked.

### 13. What is the difference between salt and IV/nonce?

**Say this:** Salt KDF mein passphrase-derived keys ko unique banane mein help karta hai. Nonce AES-GCM encryption ke per-operation input ka part hai; same key ke saath repeat nahi karna chahiye. Dono nonsecret ho sakte hain but kaam alag hai.

**If mam cross-questions — Can IV be reused?** Not with the same AES-GCM key; reuse can catastrophically weaken security.

### 14. How is a correct master passphrase verified without storing it?

**Say this:** Entered passphrase se KEK derive hoti hai. Usse stored wrapped DEK decrypt karne ki koshish hoti hai. Correct secret aur valid auth tag ho tab unlock successful hota hai; plaintext master secret store nahi hota.

**If mam cross-questions — Is the passphrase sent to Firebase?** The intended design uses it locally; verify code/network logs to ensure it is never transmitted.

### 15. What are Firestore Security Rules and request.auth.uid?

**Say this:** Security Rules server-side policies hain jo reads/writes allow/deny karti hain. request.auth.uid signed-in Firebase account ka unique ID hota hai. Hum owner UID se compare karte hain aur invalid document shapes ko deny karte hain.

**If mam cross-questions — Does UI route guarding replace rules?** No; route guards are UX; rules are the database authorization boundary.

### 16. What is session-based authentication?

**Say this:** User login hone ke baad app current authenticated state maintain karti hai. Firebase tokens issue karta hai; hum client-side session state/timeouts track karte hain. Vault unlock iske upar separate layer hai.

**If mam cross-questions — Does our timer invalidate all Firebase tokens?** No; it triggers this client’s sign-out.

### 17. What is the difference between 60-second auto-lock and 120-second logout?

**Say this:** 60 seconds par decrypted vault band ho jata hai, par Firebase login stay kar sakta hai. 120 seconds idle par app Firebase signOut bhi karti hai. Two controls different risks handle karte hain.

**If mam cross-questions — Why not just one timeout?** Separating vault and account controls improves usability without conflating their security roles.

### 18. Will client logout invalidate a stolen Firebase token?

**Say this:** Nahi. signOut mainly local Firebase session end karta hai. Stolen token ke risk ke liye trusted backend se refresh token revoke aur authorization checks chahiye. Ye current scope mein nahi hai.

**If mam cross-questions — How to revoke globally?** Trusted Admin SDK revocation plus revocation-aware enforcement.

### 19. How does SecurePass encrypted backup work?

**Say this:** Security Center se encrypted JSON download hota hai, plaintext CSV nahi. Format metadata, authenticated ciphertext aur restore validation contain karta hai. Team ne encrypted export aur restore browser mein pass report kiya.

**If mam cross-questions — Is it automatic nightly backup?** No; current evidence covers manual export/import.

### 20. Why is TOTP 2FA not implemented although in the title?

**Say this:** Ma’am, original project scope mein 2FA hai, but official Firebase TOTP ke liye Authentication with Identity Platform setup prerequisite hai. Humne fake frontend OTP nahi banaya. Is feature ko honestly future scope mark kiya hai.

**If mam cross-questions — Is master passphrase equal to 2FA?** No; master passphrase protects encryption, not a separate login factor.

## 30-second presentation opening

> "Good morning, ma'am. SecurePass is our B.Tech password manager project. Firebase verifies account identity, while a separate master passphrase unlocks the encrypted vault. We encrypt records with AES-256-GCM before storing them in Firestore and use Security Rules to restrict each account's data. We tested incorrect passphrases, encrypted persistence, cross-account denial, auto-lock, logout and encrypted backup restoration. Official TOTP MFA is still planned."

## The one sentence you must not forget

**"Encryption protects confidentiality; authorization prevents cross-user access; backups protect recoverability; session controls reduce unattended-device exposure — none of these alone makes a system unhackable."**

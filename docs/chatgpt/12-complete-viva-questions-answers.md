# 12 — Complete SecurePass Viva: 50 Questions & Answers

**SecurePass V2 · Group G195 · GLA University, Mathura**  
**Prepared:** 1 December 2026 · **Project presentation:** 5 December 2026  
**Purpose:** Spoken Hinglish + quick English, practical example, follow-up and real status

> **Evidence note:** This package is based on the AI development report supplied by the project team and the team's nine reported successful live tests. The author did not access the local source repository or independently reproduce the tests. Where code paths are named, they are taken from that report and should be checked against the actual working tree before final submission.

## How to revise

Read the **Hinglish** answer aloud. Use the **Short English** answer if the examiner expects formal English. The example and follow-up are there to handle cross-questioning. These are preparation questions, not a claim that the supervisor will definitely ask them.


## Security & incidents

### Q1. What happens if Firebase/Firestore is hacked?

**Hinglish answer:** Ma’am, attacker ko Firestore records mil jaayein to woh normally ciphertext dekhega, original passwords directly nahi. Actual decrypt karne ke liye vault key chahiye jo master passphrase se protected hai. Lekin weak passphrase par offline guessing possible hai aur hacked browser alag risk hai.

**Short English:** Client-side AES-GCM protects stored credential confidentiality; database theft does not immediately expose plaintext. Weak passphrases and compromised clients remain risks.

**Example:** Firestore console mein saved item ciphertext dikhta hai, readable Gmail password nahi.

**Likely cross-question:** Is the database completely safe then?  
**Response:** No. Confidentiality has defenses, but availability, malicious clients and weak secrets still matter.

**Status:** Implemented; reported tests.

### Q2. What if an attacker knows the Firebase login password?

**Hinglish answer:** Firebase login se attacker account ke ciphertext tak pahunch sakta hai, lekin vault unlock ke liye alag master passphrase chahiye. Dono secret same ya weak hue to risk badh jayega. Account password change aur real MFA future controls hain.

**Short English:** Firebase identity access is different from vault decryption. A separate master passphrase is required to unwrap the vault key.

**Example:** Stolen login se dashboard aa sakta hai; locked vault passphrase maangega.

**Likely cross-question:** Is this already 2FA?  
**Response:** No. A vault passphrase is an encryption secret; actual second-factor enforcement is different.

**Status:** Implemented; reported tests.

### Q3. What if a locked laptop or phone is stolen?

**Hinglish answer:** Agar vault locked hai to thief ko unlock passphrase chahiye. App inactivity par vault lock aur later Firebase logout karti hai. Lekin device malware aur stolen browser sessions ka risk zero nahi hota.

**Short English:** Vault locking limits immediate access, but a compromised device or stolen session can still create risk.

**Example:** 60 seconds inactivity ke baad vault lock observed hua.

**Likely cross-question:** Can remote logout solve theft?  
**Response:** Not completely; client logout is local and remote token revocation needs trusted infrastructure.

**Status:** Implemented; reported tests.

### Q4. What if the device is stolen while the vault is unlocked?

**Hinglish answer:** Unlocked vault mein plaintext temporarily available hota hai, toh attacker passwords copy kar sakta hai. Auto-lock exposure time reduce karega but instant theft stop nahi karega. Isi liye sensitive services ke passwords rotate karna pad sakta hai.

**Short English:** An unlocked or malware-compromised device may expose decrypted credentials before inactivity locking occurs.

**Example:** Someone snatches laptop in front of already open credential list.

**Likely cross-question:** Why keep keys in RAM?  
**Response:** The app needs cryptographic key access to decrypt records while the user is actively using the vault.

**Status:** Implemented; reported tests.

### Q5. What if Firestore becomes unavailable or crashes?

**Hinglish answer:** Cloud offline hua to server reads/writes fail ho sakte hain. App fake saved message nahi dikhani chahiye. Separately saved encrypted backup recovery mein help karega, lekin outage aur permanent data loss same problem nahi hain.

**Short English:** Cloud outage affects availability. A separately stored valid encrypted backup can support recovery but is not a guarantee.

**Example:** Network disconnect karke save karne par honest error show hona chahiye.

**Likely cross-question:** Does AES encryption prevent outages?  
**Response:** No; encryption protects confidentiality, not cloud availability.

**Status:** Implemented; reported tests.

### Q6. What if the master passphrase is forgotten?

**Hinglish answer:** Master passphrase se KEK banti hai jo DEK unlock karti hai. Passphrase lost ho aur separate recovery key bhi na ho, to vault irrecoverable ho sakta hai. Firebase password reset is problem ko solve nahi karta.

**Short English:** Without the master passphrase or separately designed recovery material, encrypted vault data may be unrecoverable.

**Example:** Account password reset link chal sakta hai but vault still locked rahega.

**Likely cross-question:** Can support simply reset vault encryption?  
**Response:** Not without a predesigned recovery key; otherwise it would undermine confidentiality.

**Status:** Implemented; reported tests.

### Q7. What if someone modifies encrypted Firestore data?

**Hinglish answer:** AES-GCM authentication tag verify karta hai. Agar ciphertext ya authenticated metadata tamper hua, decrypt fail hona chahiye. Integrity protect hoti hai, lekin attacker deletion karke availability damage kar sakta hai.

**Short English:** AES-GCM authenticated decryption detects unauthorized data modification and rejects altered records.

**Example:** One byte of ciphertext change karo, decrypt error expected.

**Likely cross-question:** Can the system recover deleted ciphertext?  
**Response:** Only from an intact prior backup/version; integrity checks cannot restore deleted data.

**Status:** Implemented; reported tests.

### Q8. Can malicious browser extensions steal passwords despite encryption?

**Hinglish answer:** Haan. Encryption at rest secure hai but malicious extension unlocked form aur key access observe kar sakta hai. Hum full protection claim nahi karte. Safe browser aur future XSS/security audit important hain.

**Short English:** Client-side encryption does not protect against malicious code running in the client during unlock.

**Example:** Extension clipboard ya visible password read kar sakta hai.

**Likely cross-question:** What is the defense?  
**Response:** Reduce untrusted extensions, enforce content security, audit dependencies and respond to exposed accounts.

**Status:** Implemented; reported tests.

### Q9. How do you stop User A reading User B’s vault?

**Hinglish answer:** Firestore rules mein authenticated user UID ko document path ke owner UID se compare kiya gaya hai. User A ke token se User B ka path request karne par deny milna chahiye. Emulator tests aur team browser test dono reported pass hain.

**Short English:** Firestore Security Rules restrict access to records owned by the authenticated UID.

**Example:** User A tries `/users/userB/vaultItems/...`; access denied.

**Likely cross-question:** Why need rules if records are encrypted?  
**Response:** Rules also protect authorization, metadata exposure and data modification.

**Status:** Implemented; reported tests.

### Q10. What if an encrypted backup file is stolen?

**Hinglish answer:** Backup plaintext nahi, encrypted JSON hai. Chori hua backup directly readable nahi hona chahiye. Lekin weak backup secret par offline guesses possible hain, isliye strong secret aur safe storage dono zaruri hain.

**Short English:** Encrypted backup protects confidentiality if keys and passphrases remain strong; theft still enables offline attacks.

**Example:** Attacker gets backup from USB drive.

**Likely cross-question:** Where should backup be stored?  
**Response:** In an independent, secure location; not only on the same device as the vault.

**Status:** Implemented; reported tests.


## Encryption

### Q11. What are encryption and decryption?

**Hinglish answer:** Encryption readable username/password ko key ki help se ciphertext banata hai. Decryption right key se usse wapas readable banata hai. SecurePass encryption browser mein karta hai aur Firestore mein ciphertext rakhta hai.

**Short English:** Encryption converts readable data into ciphertext; decryption restores it with the correct key.

**Example:** Demo credential save karo then Firestore mein unreadable field dikhao.

**Likely cross-question:** Why not hashing?  
**Response:** Password managers must retrieve saved website passwords; hashes are not reversible.

**Status:** Implemented; reported tests.

### Q12. What is AES-256-GCM and why use it?

**Hinglish answer:** AES-256-GCM ek authenticated encryption mode hai. 256-bit key use hoti hai aur tag data tampering detect karne mein help karta hai. Wrong key ya changed ciphertext par decrypt fail hoga.

**Short English:** AES-256-GCM is authenticated encryption providing confidentiality and integrity when used correctly.

**Example:** Wrong passphrase ya modified ciphertext fails decryption.

**Likely cross-question:** Does 256-bit mean unhackable?  
**Response:** No; implementation bugs and compromised devices remain possible.

**Status:** Implemented; reported tests.

### Q13. What is the difference between Firebase password and master passphrase?

**Hinglish answer:** Firebase password user identity ke liye hai; master passphrase vault key unlock karti hai. Ek first lock aur ek second lock samjho. Firebase reset se master passphrase automatically reset nahi hoti.

**Short English:** Firebase credentials authenticate the account; master passphrase protects encryption keys.

**Example:** Login succeeds but vault remains locked.

**Likely cross-question:** Is this two-factor authentication?  
**Response:** No. It is a separate encryption step, not an independent login factor.

**Status:** Implemented; reported tests.

### Q14. What are DEK and KEK?

**Hinglish answer:** DEK randomly generated vault key hai jo actual saved items encrypt karti hai. KEK master passphrase se derived hoti hai jo DEK ko wrap/unwrap karti hai. Isse vault data key aur login secret ka role separate rahta hai.

**Short English:** DEK encrypts credentials; KEK derived from the master passphrase wraps the DEK.

**Example:** Change passphrase design mein DEK re-encryption se bach sakta hai if wrapping is safely updated.

**Likely cross-question:** Why not encrypt every item directly with the passphrase?  
**Response:** Key separation supports controlled rewrapping and simpler data-key lifecycle.

**Status:** Implemented; reported tests.

### Q15. What is PBKDF2-SHA-256 and why 600,000 iterations?

**Hinglish answer:** PBKDF2 passphrase aur random salt se cryptographic key derive karta hai. 600,000 rounds har password guess expensive banate hain. AI report ka ~408ms benchmark sirf us environment ka hai; weak passphrase fir bhi crack ho sakti hai.

**Short English:** PBKDF2-SHA-256 derives a wrapping key and makes offline guessing more costly through repeated computation.

**Example:** Unwrap karne se pehle KDF derivation hoti hai.

**Likely cross-question:** Why not infinite iterations?  
**Response:** Too many rounds hurt usability and performance; work factor must be benchmarked.

**Status:** Implemented; reported tests.

### Q16. What is the difference between salt and IV/nonce?

**Hinglish answer:** Salt KDF mein passphrase-derived keys ko unique banane mein help karta hai. Nonce AES-GCM encryption ke per-operation input ka part hai; same key ke saath repeat nahi karna chahiye. Dono nonsecret ho sakte hain but kaam alag hai.

**Short English:** Salt belongs to key derivation; a nonce is a per-encryption uniqueness requirement for AES-GCM.

**Example:** User config salt aur each credential encryption nonce separate hain.

**Likely cross-question:** Can IV be reused?  
**Response:** Not with the same AES-GCM key; reuse can catastrophically weaken security.

**Status:** Implemented; reported tests.

### Q17. What is an AES-GCM authentication tag?

**Hinglish answer:** Tag decrypt time check hota hai ki ciphertext alter hua ya key/AAD wrong toh nahi. Verification fail hone par plaintext use nahi karna chahiye. Ye integrity proof hai, backup ka substitute nahi.

**Short English:** An authentication tag validates ciphertext and authenticated context before successful decryption.

**Example:** Tamper hone par app safe error show karti hai.

**Likely cross-question:** Does it stop deletions?  
**Response:** No; integrity rejects tampering but cannot guarantee availability.

**Status:** Implemented; reported tests.

### Q18. How are hashing, encoding and encryption different?

**Hinglish answer:** Hashing generally one-way verification ke liye hota hai. Encoding representation change karta hai, like Base64; privacy nahi deta. Encryption key se reversible hai, isliye vault password retrieve kar sakta hai.

**Short English:** Hashing is effectively one-way; encoding is reversible formatting; encryption is key-controlled reversible protection.

**Example:** Base64 string is not secure just because it looks random.

**Likely cross-question:** What does Firebase do with account passwords?  
**Response:** Firebase Authentication manages verification; our app should never store raw account passwords.

**Status:** Implemented; reported tests.

### Q19. What exactly happens before a credential reaches Firestore?

**Hinglish answer:** User unlock karta hai; app DEK available karti hai. Title, URL, username, password, notes client browser mein encode aur AES-GCM encrypt hote hain with fresh nonce. Fir Firestore mein ciphertext plus metadata upload hota hai.

**Short English:** The unlocked client encrypts credential fields with the vault DEK before sending ciphertext and metadata to Firestore.

**Example:** Firestore record inspect karke plaintext absence show karo.

**Likely cross-question:** Can Firestore still see metadata?  
**Response:** Yes, document paths, IDs and nonsecret metadata can remain visible.

**Status:** Implemented; reported tests.

### Q20. How is a correct master passphrase verified without storing it?

**Hinglish answer:** Entered passphrase se KEK derive hoti hai. Usse stored wrapped DEK decrypt karne ki koshish hoti hai. Correct secret aur valid auth tag ho tab unlock successful hota hai; plaintext master secret store nahi hota.

**Short English:** Successful authenticated unwrapping of the encrypted vault key validates the entered passphrase indirectly.

**Example:** Wrong passphrase test failed during live testing.

**Likely cross-question:** Is the passphrase sent to Firebase?  
**Response:** The intended design uses it locally; verify code/network logs to ensure it is never transmitted.

**Status:** Implemented; reported tests.


## Firebase

### Q21. What is Firebase Authentication vs Firestore?

**Hinglish answer:** Firebase Auth login identity aur sessions manage karta hai. Firestore ek NoSQL database hai jo encrypted vault items save karta hai. Security Rules decide karti hain kis UID ko kaunsa record access allowed hai.

**Short English:** Authentication establishes user identity; Firestore stores authorized encrypted application data.

**Example:** Register/login Auth mein, saved credentials Firestore mein.

**Likely cross-question:** Are Firestore rules automatic?  
**Response:** Rules must be configured, published and tested.

**Status:** Implemented; reported tests.

### Q22. Why Next.js and Firebase instead of FastAPI?

**Hinglish answer:** Project deadline mein managed authentication aur data storage choose karna practical tha. Next.js frontend maintainable hai aur Firebase backend-like services provide karta hai. Security ke liye rules aur local crypto phir bhi implement karna padta hai.

**Short English:** Managed Firebase services reduced custom backend scope while preserving real authentication, persistence and authorization work.

**Example:** No separate Python server needed for basic encrypted CRUD.

**Likely cross-question:** Would a backend ever help?  
**Response:** Yes, for trusted token revocation, audit controls and account incident workflows.

**Status:** Implemented; reported tests.

### Q23. What are Firestore Security Rules and request.auth.uid?

**Hinglish answer:** Security Rules server-side policies hain jo reads/writes allow/deny karti hain. request.auth.uid signed-in Firebase account ka unique ID hota hai. Hum owner UID se compare karte hain aur invalid document shapes ko deny karte hain.

**Short English:** Rules enforce per-user database authorization using the authenticated UID and shape validation.

**Example:** Cross-user denial test pass hua.

**Likely cross-question:** Does UI route guarding replace rules?  
**Response:** No; route guards are UX; rules are the database authorization boundary.

**Status:** Implemented; reported tests.

### Q24. Does resetting the Firebase password recover the vault?

**Hinglish answer:** Nahi. Email password reset se login credential change hota hai, master passphrase nahi. Wrapped DEK ab bhi separate secret se protected rahegi. Recovery key na ho toh user lock out ho sakta hai.

**Short English:** Firebase account recovery does not decrypt or reset a separately encrypted vault.

**Example:** Forgot Firebase password → login restored; vault still asks master passphrase.

**Likely cross-question:** How can recovery work later?  
**Response:** A separately generated recovery key could independently wrap the DEK.

**Status:** Implemented; reported tests.

### Q25. What does onAuthStateChanged do?

**Hinglish answer:** Firebase auth state change listener hai. Login, logout aur page reload par current user state update karta hai. SecurePass iske basis par protected UI aur account-change vault cleanup handle kar sakta hai.

**Short English:** It observes Firebase authentication state changes and allows the app to react to login/logout.

**Example:** Sign out ke baad dashboard redirect.

**Likely cross-question:** Does it prove master vault unlocked?  
**Response:** No; Firebase authentication state and vault unlock state must be separate.

**Status:** Implemented; reported tests.

### Q26. What happens if there is no internet?

**Hinglish answer:** Firebase requests unavailable ho sakti hain. App ko clear error show karni chahiye aur fake success nahi bolna chahiye. In-memory decrypted data shayad tab tak rahe jab tak vault unlocked hai, but offline persistence promise nahi karte.

**Short English:** Network-dependent reads and writes may fail; the app must report persistence failures accurately.

**Example:** Disconnect internet before saving synthetic credential.

**Likely cross-question:** Can we cache plaintext to work offline?  
**Response:** That adds risk; never silently persist secrets as plaintext.

**Status:** Implemented; reported tests.

### Q27. What if a Firestore vault record gets deleted?

**Hinglish answer:** Agar prior encrypted backup hai toh restore possible hai. Backup nahi hai to data permanently lost ho sakta hai. Encryption ka role confidentiality hai, deletion rollback nahi.

**Short English:** Recovery depends on a valid earlier backup or configured database recovery mechanism.

**Example:** Export backup, delete test entry, restore.

**Likely cross-question:** Does backup always contain latest edit?  
**Response:** Only if backup was created after that edit.

**Status:** Implemented; reported tests.

### Q28. Is a Firebase API key a private secret?

**Hinglish answer:** Firebase Web config ka API key generally public client identifier hota hai. Security Auth, Security Rules, quotas aur authorized configurations par depend karti hai. Admin SDK private keys ko kabhi client/env public prefix mein nahi rakhna chahiye.

**Short English:** Web SDK config is typically client-side configuration, not an administrative secret; rules and Auth enforce access.

**Example:** `NEXT_PUBLIC_FIREBASE_*` compiled browser code mein accessible hota hai.

**Likely cross-question:** Should .env.local still be ignored?  
**Response:** Yes for project hygiene, and to avoid accidental private or unrelated secrets.

**Status:** Implemented; reported tests.


## Sessions

### Q29. What is session-based authentication?

**Hinglish answer:** User login hone ke baad app current authenticated state maintain karti hai. Firebase tokens issue karta hai; hum client-side session state/timeouts track karte hain. Vault unlock iske upar separate layer hai.

**Short English:** Authentication sessions track a signed-in identity; SecurePass also tracks local vault unlock state and expiry.

**Example:** Login ke baad dashboard, but locked vault.

**Likely cross-question:** Does our timer invalidate all Firebase tokens?  
**Response:** No; it triggers this client’s sign-out.

**Status:** Implemented; reported tests.

### Q30. What is the difference between 60-second auto-lock and 120-second logout?

**Hinglish answer:** 60 seconds par decrypted vault band ho jata hai, par Firebase login stay kar sakta hai. 120 seconds idle par app Firebase signOut bhi karti hai. Two controls different risks handle karte hain.

**Short English:** Auto-lock protects decrypted local data; idle logout ends this browser’s Firebase session.

**Example:** At 60s unlock screen; at 120s login screen.

**Likely cross-question:** Why not just one timeout?  
**Response:** Separating vault and account controls improves usability without conflating their security roles.

**Status:** Implemented; reported tests.

### Q31. What if the tab sleeps or goes into background?

**Hinglish answer:** Simple timer background mein delay ho sakta hai. Reported implementation Date.now wall-clock aur visibilitychange se resume par elapsed time check karta hai. Isse sleep ke baad old unlocked screen re-evaluate hoti hai.

**Short English:** Wall-clock expiry checks and visibility events help enforce timeouts after browser suspension.

**Example:** Tab 3 min background, return → expired session should be handled.

**Likely cross-question:** Is client-only enforcement absolute?  
**Response:** No; attacker-controlled browser code can be tampered with.

**Status:** Implemented; reported tests.

### Q32. How does multiple-tab logout work?

**Hinglish answer:** Report mein multi-tab synchronization implemented bataya gaya hai. Basic idea: one tab ke auth/logout state change par doosre tabs bhi unlock data clear aur sign-out state update karein. Exact event handler SessionContext mein check karna chahiye.

**Short English:** The design synchronizes logout state across tabs; the exact mechanism should be verified in SessionContext.

**Example:** Tab A logout karne par Tab B ko locked/signed out hona chahiye.

**Likely cross-question:** Was live multi-tab test reported?  
**Response:** No separate manual multi-tab pass was supplied.

**Status:** Implemented; reported tests.

### Q33. Will client logout invalidate a stolen Firebase token?

**Hinglish answer:** Nahi. signOut mainly local Firebase session end karta hai. Stolen token ke risk ke liye trusted backend se refresh token revoke aur authorization checks chahiye. Ye current scope mein nahi hai.

**Short English:** Client-side sign-out does not guarantee revocation of already stolen tokens on other devices.

**Example:** Attacker copies valid token before local sign-out.

**Likely cross-question:** How to revoke globally?  
**Response:** Trusted Admin SDK revocation plus revocation-aware enforcement.

**Status:** Implemented; reported tests.

### Q34. How can session timeout be changed in .env.local?

**Hinglish answer:** NEXT_PUBLIC_VAULT_AUTOLOCK_SECONDS aur IDLE_LOGOUT_SECONDS jaisi values seconds mein set hoti hain. App reload/rebuild ke liye dev server restart karna pad sakta hai. Ye public client config hai, server-enforced security rule nahi.

**Short English:** The app reads configured idle, lock, warning and absolute timeouts from public environment variables.

**Example:** Set 60/120/15/900 for demo.

**Likely cross-question:** Can a malicious client alter these limits?  
**Response:** Yes; server-side enforcement requires trusted mechanisms.

**Status:** Implemented; reported tests.

### Q35. Why have both idle and absolute session expiry?

**Hinglish answer:** Idle limit unattended laptop risk reduce karta hai. Absolute limit continuously active session ko bhi maximum period ke baad end karti hai. Dono alag conditions handle karte hain.

**Short English:** Idle expiry responds to inactivity; absolute expiry limits session duration regardless of activity.

**Example:** Active user also reaches 900-second cap.

**Likely cross-question:** Can Stay Signed In bypass the absolute limit?  
**Response:** It should not; it should reset idle activity only.

**Status:** Implemented; reported tests.


## Backup & MFA

### Q36. How does SecurePass encrypted backup work?

**Hinglish answer:** Security Center se encrypted JSON download hota hai, plaintext CSV nahi. Format metadata, authenticated ciphertext aur restore validation contain karta hai. Team ne encrypted export aur restore browser mein pass report kiya.

**Short English:** Backup exports encrypted data and necessary metadata, then validates authenticated decryption on restore.

**Example:** Export, simulate data loss, restore synthetic account.

**Likely cross-question:** Is it automatic nightly backup?  
**Response:** No; current evidence covers manual export/import.

**Status:** Implemented; reported tests.

### Q37. What if backup is corrupted or passphrase is wrong?

**Hinglish answer:** App ko import reject karna chahiye, current vault silently overwrite nahi karna chahiye. AES-GCM verification aur schema checks prevent invalid restore. User ko doosra valid backup use karna hoga.

**Short English:** Malformed or unauthenticated backup data must be rejected without corrupting existing records.

**Example:** Change one ciphertext character and try restore.

**Likely cross-question:** Can tamper detection restore original bytes?  
**Response:** No; it detects damage, not reconstructs missing data.

**Status:** Implemented; reported tests.

### Q38. Why is TOTP 2FA not implemented although in the title?

**Hinglish answer:** Ma’am, original project scope mein 2FA hai, but official Firebase TOTP ke liye Authentication with Identity Platform setup prerequisite hai. Humne fake frontend OTP nahi banaya. Is feature ko honestly future scope mark kiya hai.

**Short English:** True TOTP MFA remains pending because the official provider workflow needs Identity Platform configuration.

**Example:** Current security center TOTP pending status.

**Likely cross-question:** Is master passphrase equal to 2FA?  
**Response:** No; master passphrase protects encryption, not a separate login factor.

**Status:** Not implemented: official TOTP.

### Q39. What is OTP vs TOTP?

**Hinglish answer:** OTP ek one-time code concept hai. TOTP time-based code hota hai, often around 30 seconds window, secret aur time se generate hota hai. SecurePass official TOTP verify nahi karta abhi.

**Short English:** TOTP is a time-based one-time password standard, normally verified by a trusted authenticator provider.

**Example:** Google Authenticator ka rotating 6-digit code.

**Likely cross-question:** Can we verify OTP only on frontend?  
**Response:** No; the verifier must be trusted, not client-controlled.

**Status:** Concept known; TOTP pending.

### Q40. How is SecurePass different from Google/Microsoft Authenticator?

**Hinglish answer:** Authenticator app usually extra login codes banati hai, SecurePass credentials save/manage karne wala password vault hai. MFA ek complementary feature ho sakta hai. Product categories same nahi hain.

**Short English:** Authenticator apps generate second-factor credentials; SecurePass manages encrypted website account credentials.

**Example:** Vault stores website passwords; authenticator gives sign-in code.

**Likely cross-question:** Should SecurePass replace them?  
**Response:** No; it should integrate with supported MFA instead of claiming replacement.

**Status:** Core vault implemented; TOTP pending.

### Q41. What if the authenticator device is lost?

**Hinglish answer:** Current app mein TOTP enrolled hi nahi hai. Future real MFA mein recovery codes, alternate factor aur secure account recovery design chahiye. Bina plan ke forced MFA user lockout badha sakta hai.

**Short English:** TOTP recovery must be designed with recovery codes or another trusted factor before enforcement.

**Example:** User loses phone with Google Authenticator.

**Likely cross-question:** Can support bypass MFA casually?  
**Response:** No, that creates an account-takeover path.

**Status:** Future design.


## Generator & UX

### Q42. Why use crypto.getRandomValues() instead of Math.random()?

**Hinglish answer:** Math.random security secrets banane ke liye suitable nahi hai. Web Crypto secure randomness provide karta hai. Reported generator rejection sampling se modulo bias avoid karta hai aur Fisher-Yates shuffle use karta hai.

**Short English:** The Web Crypto CSPRNG is appropriate for password generation; Math.random is not cryptographically secure.

**Example:** Generate 20-character password then copy.

**Likely cross-question:** What is modulo bias?  
**Response:** Unequal character selection probabilities caused by naive modulo when range does not divide evenly.

**Status:** Implemented; reported tests.

### Q43. How do you measure password strength?

**Hinglish answer:** Length, character variety aur randomness useful indicators hain, but meter ka score guaranteed security nahi hota. Random unique long password generally better. User ko simplistic 100% safe claim nahi denge.

**Short English:** Strength guidance is heuristic; security depends on randomness, length, uniqueness and resistance to known attacks.

**Example:** Short simple vs long generated password compare.

**Likely cross-question:** Is a complex eight-character password always strong?  
**Response:** No; length, predictability and reuse matter.

**Status:** Implemented; reported tests.

### Q44. How did you make the dashboard user-friendly?

**Hinglish answer:** Earlier main screen par salts, IV aur ciphertext dikh rahe the, normal user confuse hota. V2 mein My Passwords, Add, Search, Copy, Lock aur Security Center clear hain. Technical lab alag rakhi.

**Short English:** The redesign hides cryptographic details and emphasizes tasks users actually perform.

**Example:** User Add Password click karta hai rather than manually encrypting ciphertext.

**Likely cross-question:** What does a beginner need to understand?  
**Response:** Only login, master passphrase, saved credentials and lock/recovery warnings.

**Status:** Implemented; reported tests.

### Q45. Why exclude ambiguous characters?

**Hinglish answer:** 0/O aur 1/l/I visually confuse kar sakte hain jab password manually type ho. Option disable karne se users ke liye readability improve hoti hai. Isse randomness choices thodi change hoti hain, length and uniqueness important rahti hai.

**Short English:** Excluding visually similar characters reduces transcription mistakes when passwords are typed manually.

**Example:** Printed password reading or copying between devices.

**Likely cross-question:** Does excluding these make it safer?  
**Response:** Mostly usability, not necessarily a security gain.

**Status:** Implemented; reported tests.

### Q46. Why is password reuse dangerous?

**Hinglish answer:** Ek site breach ho to reused password se dusri sites par credential stuffing ho sakta hai. Manager unique passwords maintain karne mein help karta hai. Same master passphrase reuse bhi avoid karni chahiye.

**Short English:** A breach on one service can enable account takeover elsewhere if passwords are reused.

**Example:** Same password on shopping and email sites.

**Likely cross-question:** How does generator help?  
**Response:** It produces different high-entropy passwords without needing users to memorize each one.

**Status:** Implemented; reported tests.


## Engineering

### Q47. Why choose SecurePass instead of existing managers?

**Hinglish answer:** Ham existing commercial managers ko beat karne ka claim nahi kar rahe. Academic project ka goal real encrypted cloud vault aur incident-aware design implement karna hai. Simple UX plus tested security flows hamari learning achievement hai.

**Short English:** This academic prototype demonstrates end-to-end encrypted storage and practical session/recovery design; it is not proven superior to mature products.

**Example:** Show protected Firestore record and auto-lock live.

**Likely cross-question:** Does it have audited production security?  
**Response:** No; independent security review is future work.

**Status:** Implemented; reported tests.

### Q48. What did you contribute and how did you verify AI-generated work?

**Hinglish answer:** AI-assisted coding use hua, but humne architecture choose kiya, Firebase configure kiya aur practical tests kiye. Individual contribution ko actual Git history se match karna chahiye; kisi teammate ka code claim invent nahi karna. Main apna reviewed module confidently explain karunga.

**Short English:** We used AI-assisted tooling, then validated integration, encryption persistence, authorization and session behavior through tests.

**Example:** User reports nine real browser test passes.

**Likely cross-question:** Did you write every line yourself?  
**Response:** No; be transparent about AI assistance and explain what you understood and tested.

**Status:** Evidence-dependent per member.

### Q49. Is SecurePass production-ready?

**Hinglish answer:** Abhi academic prototype hai. TOTP pending, backend revoke missing, XSS/extension risks aur independent penetration testing baaki hain. Real personal passwords store karne ke liye production audit and operations chahiye.

**Short English:** No. It needs MFA, incident response, recovery hardening, independent security assessment and operational monitoring.

**Example:** Discuss live tests vs full audit difference.

**Likely cross-question:** Are 25 unit tests enough?  
**Response:** No; unit tests do not replace penetration testing and secure operations.

**Status:** Future hardening.

### Q50. How would you scale to 100,000 users?

**Hinglish answer:** Firestore scalable storage deta hai, but quotas, reads/writes cost, indexing, security rules, backup aur monitoring plan karna hoga. Client encryption preserve rakhenge. Rate limiting aur reliable incident response bhi add karenge.

**Short English:** We would plan Firestore query/index efficiency, costs, auth abuse controls, monitoring and key-management safety at scale.

**Example:** Search local decrypted records and keep encrypted sync efficient.

**Likely cross-question:** Does scalability automatically improve security?  
**Response:** No; security and reliability require separate engineering.

**Status:** Future architecture.

---

## Very important factual corrections

1. Master passphrase is **not true MFA**.
2. Google Sign-In is **not verified** in the evidence provided.
3. A stolen *unlocked* device can expose passwords.
4. Password-reset email cannot decrypt the encrypted vault.
5. Client `signOut()` does not revoke tokens already stolen on other devices.
6. An encrypted backup does not guarantee recovery unless a valid copy and correct secret survive.
7. Firestore Security Rules complement encryption; they do not replace it.
8. Passing automated tests does not make a system independently audited or unhackable.

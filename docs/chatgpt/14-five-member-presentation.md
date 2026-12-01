# 14 — Five-Member Presentation

**SecurePass V2 · Group G195 · GLA University, Mathura**  
**Prepared:** 1 December 2026 · **Project presentation:** 5 December 2026  
**Purpose:** Natural short speaking roles, handoffs and questions for each member

> **Evidence note:** This package is based on the AI development report supplied by the project team and the team's nine reported successful live tests. The author did not access the local source repository or independently reproduce the tests. Where code paths are named, they are taken from that report and should be checked against the actual working tree before final submission.

## Team speaking plan

These are **proposed presentation responsibilities**, not proof that each named member authored corresponding source files. Use actual Git history and honest explanations if asked about implementation ownership.

| Member | Role in presentation | Target duration |
|---|---|---|
| Anukalp | Problem, architecture, encryption | ~65 seconds |
| Nishant | Simple UI/UX and vault task flow | ~55 seconds |
| Dileep | Firebase Authentication, Firestore and sessions | ~65 seconds |
| Ayushmaan | Password generator and encrypted backup | ~55 seconds |
| Utpal | Testing, attacks, limitations and conclusion | ~65 seconds |

## 1. Anukalp — Opening + Architecture

> Good morning, ma'am. Our project is SecurePass, a web-based password manager designed to help users keep different website passwords in one encrypted vault. A user first signs in through Firebase Authentication, but that login alone does not unlock the vault. The user must enter a separate master passphrase. Inside the browser, that passphrase helps unwrap a randomly generated vault key, and the key encrypts credentials using AES-256-GCM before they reach Firestore. We selected this design so the database does not need plaintext website passwords. We also understand that encryption alone does not solve all risks, so we added session controls, access rules and encrypted backups. Now Nishant will show the simpler user experience.

**Hinglish cue:** Firebase account ka pehla lock, vault passphrase dusra lock; Firestore ko ciphertext milta hai.

**Cross-question prep:** What is DEK vs KEK? Why can't Firebase reset unlock the vault?

## 2. Nishant — User Experience

> Earlier our dashboard displayed technical details such as salt, nonce and ciphertext, which a normal user should not need to understand. We redesigned SecurePass with a clean light interface and simple actions: My Passwords, Add Password, Search, Copy, Password Generator, Lock Vault and Security Center. A user can save a website login, find it later and reveal it only after unlocking the vault. We also added clear empty states and confirmation steps for sensitive actions. Our goal is to make the security work in the background while the user focuses on managing passwords. Dileep will explain identity, the database and session handling.

**Hinglish cue:** Password manager chalane ke liye user ko cryptography padni nahi chahiye.

**Cross-question prep:** Why did you remove crypto details from dashboard? How does responsive layout help?

## 3. Dileep — Firebase + Sessions

> For identity management, we use Firebase Authentication. Each authenticated account receives a unique UID. We store each user's encrypted records in Cloud Firestore under that user's UID and apply Security Rules to restrict cross-account access. Firebase login and vault unlocking are two different steps. To reduce exposure when the user leaves the device, our application locks the vault after 60 seconds of inactivity and signs out from Firebase after 120 seconds. We also configure a 900-second maximum client session duration. These controls improve safety, although a trusted backend would be necessary for global token revocation. Ayushmaan will explain password generation and recovery.

**Hinglish cue:** Security Rules database protect karti hain; timeout browser-side exposure reduce karta hai.

**Cross-question prep:** What is request.auth.uid? Does signOut() kill a stolen token?

## 4. Ayushmaan — Generator + Backup

> Our password generator uses the Web Crypto API instead of Math.random, which is not suitable for generating security secrets. Users can choose length and character groups and copy a generated password. We also implemented encrypted backup export and restore. This feature addresses a different problem from encryption: if a record is accidentally lost, a valid earlier backup may allow recovery. The backup is encrypted JSON rather than plaintext, and a successful restore requires the proper secret and integrity validation. Backups need to be stored separately from the device, and they do not help if both the file and required secret are lost. Utpal will show our testing and limitations.

**Hinglish cue:** Generator strong passwords banata; encrypted backup loss ke baad restore ka option deta.

**Cross-question prep:** Why not Math.random? What if backup is stolen or corrupted?

## 5. Utpal — Testing + Practical Threats

> We tested practical failure cases rather than only checking that pages load. The team confirmed encrypted Firestore storage, refresh and re-unlock, wrong master-passphrase rejection, 60-second vault lock, 120-second logout, backup restoration and denial of cross-user Firestore access. Our earlier development report also lists 25 unit test passes and four Firestore emulator rules tests. These results show that important workflows function, but they do not mean the system is immune to every attack. We still need official TOTP MFA, stronger server-side incident response and an independent production security audit. Our main achievement is a usable encrypted vault with documented strengths and limitations. Thank you.

**Hinglish cue:** Tests evidence hain; security guarantee nahi. TOTP abhi pending hai.

**Cross-question prep:** Server hacked? Unlocked laptop stolen? Why is TOTP not present?

## Group coordination

- **Opening:** Member 1 introduces project; do not read slides word for word.
- **Live demo:** Pick one presenter to operate mouse/keyboard; others answer their sections.
- **If a member freezes:** Another member can explain the idea but should not invent implementation ownership.
- **If asked whether AI built code:** Confirm AI-assisted development and describe your own review, test and integration work honestly.
- **If asked about 2FA in project title:** Say the intended scope includes TOTP, but it is not implemented under current Firebase setup.

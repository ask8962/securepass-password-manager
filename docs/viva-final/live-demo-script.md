# SecurePass V2 — Complete 8-Minute Live Demonstration Script

**Goal:** Show the examiner a real, practical, zero-knowledge password manager running live on `http://localhost:3000` with Cloud Firestore (`pass-c6c3a`), proving ciphertext-only storage, real unlock/failure handling, configurable timeouts, Security Center, and honest MFA status.

---

## Pre-Demo 60-Second Checklist (Do Before Entering Viva Room)
1. Terminal open in `c:\Users\ganuk\Desktop\major project\securepass`: run `npm run dev`.
2. Open Browser Tab 1 at `http://localhost:3000` (must be `localhost`, NOT LAN IP, so `crypto.subtle` works).
3. Open Browser Tab 2 at **Firebase Console → Project `pass-c6c3a` → Firestore Database → Data** (so you can show live ciphertext in 1 click!).
4. Have a fresh test email ready (or existing test account) + a sample backup JSON path ready.
5. Keep `npm run test:unit` output or `docs/v2/testing-report.md` handy if asked for automated test proof.

---

## Minute-by-Minute Live Script (8 Minutes Total)

### 0:00 – 0:45 | Step 1: Homepage & Firebase Login (Dileep + Nishant)
- **Screen Action:** Show `/` homepage briefly (`Password Vault: Available`, `Two-Factor Authentication: Coming Soon`, `Password Generator: Available`). Click **Sign In** (`/login`), show **Forgot password?** link, and log in with test email + Firebase password.
- **What to Say:** *"Ma'am, yeh hamara minimal light-theme UI hai — clean aur distraction-free taaki nontechnical users bhi easily use kar sakein. Sabse pehle hum Firebase Auth se login kar rahe hain. Note karein ki login karne ke baad bhi user ke saved passwords abhi LOCKED hain."*

### 0:45 – 1:45 | Step 2: Unlock Vault (or First-Time Vault Setup) (Anukalp)
- **Screen Action:** On `/dashboard`, show the **`Unlock Your Vault`** (or **`Create Your Vault`**) gate. Point out the recovery warning if creating new. Enter the Master Passphrase and click **Unlock Vault**.
- **What to Say:** *"Ma'am, Firebase login password aur Vault Master Passphrase bilkul alag hain. Jab main Master Passphrase dalta hoon, browser ke andar `PBKDF2-SHA-256` (`600,000` iterations) aur user ke random salt se ek Key Encryption Key derive hoti hai, jo Firestore mein rakhi 256-bit AES-GCM Vault Key (DEK) ko browser RAM mein unwrap karti hai."*

### 1:45 – 3:00 | Step 3 & 4: Add Credential & Prove Ciphertext in Firestore (Anukalp + Utpal)
- **Screen Action:** Click **Add Password**. Enter Title (`GitHub Viva Demo`), URL (`https://github.com`), Username (`g195@gla.ac.in`), click **Generate strong password** inside the modal (generated via unbiased `crypto.getRandomValues`), add a short note, and click **Save Password**. Then switch to **Browser Tab 2 (Firebase Console → Firestore)** and refresh/expand `users/{uid}/vaultItems/{itemId}`.
- **What to Say:** *"Dekhiye Ma'am, humne modal ke andar hi unbiased CSPRNG generator se password banaya aur save kiya. Ab agar hum Firebase Console mein live database dekhein, toh `users/{uid}/vaultItems/{itemId}` mein sirf `version: 2`, `iv`, `ciphertext`, aur timestamps save hain — kahin bhi website name, username, ya password plaintext mein nahi hai. Agar database hack bhi ho jaye, toh attacker ko sirf encrypted ciphertext milega."*

### 3:00 – 4:15 | Step 5, 6, 7 & 8: Refresh Test, Wrong Passphrase Rejection & Retrieve Password (Utpal + Anukalp)
- **Screen Action:**
  1. Press **`F5` (Browser Refresh)** on `/dashboard/vault`. Show Firebase stays signed in, **Vault is immediately LOCKED**.
  2. Enter a **wrong** Master Passphrase (e.g. `WrongPass123!`) and click **Unlock Vault** → show `"Incorrect master passphrase or corrupted vault configuration."` error.
  3. Enter the **correct** Master Passphrase → show saved record decrypted; click **Show** eye icon and **Copy** button, test search box (`GitHub`).
- **What to Say:** *"Refresh karte hi React RAM clear ho jaati hai, isliye page reload par vault wapas LOCK ho gaya — koi bhi key `localStorage` mein persist nahi hoti. Galat passphrase dalne par AES-GCM authentication tag verification fail hota hai aur koi data leak nahi hota. Sahi passphrase dalne par saved credential wapas decrypt ho jaata hai."*

### 4:15 – 5:45 | Step 9: Demonstrate 60s Auto-Lock & 120s Automatic Logout (Dileep)
- **Screen Action:** Point to the live **Session Status** card on `/dashboard` (showing live `Idle Xs · Max Ys` and `Vault auto-lock in Zs`), or open `/dashboard/settings` showing `.env.local` configured values (`60s` / `120s` / `15s` warning / `900s` max). *(Wait 60s if live timer is near, OR explain and show `Lock Vault` manual trigger + mention `15s` warning modal before `120s` logout — during Q&A you can leave the screen idle for 60s so the examiner watches the live auto-lock happen on screen!)*
- **What to Say:** *"Ma'am, agar user laptop khula chhod kar chala jaye, toh `.env.local` configuration ke hisaab se `60` seconds inactivity par Vault automatically lock ho jaata hai aur `120` seconds par (`15` second warning countdown ke baad) Firebase automatically sign out kar deta hai. Hum `Date.now()` wall-clock timestamps use karte hain taaki laptop sleep ya background tab par bhi timer bypass na ho."*

### 5:45 – 7:15 | Step 10 & 11: Backup Export/Restore & Security Center (Ayushmaan + Utpal)
- **Screen Action:** Navigate to **Security Center** (`/dashboard/security`). Show:
  1. Vault Lock Status + working **Lock Vault** and **Logout This Device** buttons.
  2. **Encrypted Backup & Restore**: enter a backup passphrase, click **Download Encrypted JSON**, briefly open the downloaded `.json` in editor/notepad to show only `kdf`, `wrappedKey`, and `payload` ciphertext (zero plaintext). Mention duplicate-overwrite protection on restore.
  3. **Practical Security Guidance** section (stolen device, DB breach, network/data loss).
- **What to Say:** *"Security Center mein koi fake protection percentage ya fake 'Sign Out All Devices' button nahi hai. Server crash ya data loss se bachne ke liye user encrypted JSON backup export karke off-device rakh sakta hai — aur galat backup passphrase ya tampered file restore hone se pehle hi reject ho jaati hai."*

### 7:15 – 8:00 | Step 12: Honest Future TOTP MFA & Wrap-Up (Anukalp + All)
- **Screen Action:** Point to the **Two-Factor Authentication (TOTP)** card (`Prerequisite Pending`) in Security Center, and optionally flash `/dashboard/crypto-demo` (`Encryption Lab`) if examiner wants to inspect raw Salt/IV.
- **What to Say:** *"Last mein, TOTP 2FA ke liye humne frontend par nakli OTP nahi lagaya. Official Firebase TOTP MFA ke liye project ko Identity Platform par upgrade karna padta hai (jiske billing/quota prerequisites hain), isliye humne ise honestly Prerequisite Pending rakha hai. Humne `25` automated unit tests, `4` Firestore Security Rules tests, aur live Firestore verification complete ki hai. Thank you Ma'am, we are ready for your viva questions."*

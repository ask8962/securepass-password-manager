# 15 — 8-Minute Live Demonstration Guide (12 Steps)

**Target Environment:** `http://localhost:3000` (must use `localhost`, NOT LAN IP, so `crypto.subtle` is enabled)  
**Pre-Demo Prep (60s Before Viva):**
1. Run `npm run dev` (or `npm run start`) in `securepass/`.
2. Open Browser Tab 1 → `http://localhost:3000`.
3. Open Browser Tab 2 → **Firebase Console → `pass-c6c3a` → Firestore Database → Data** so stored ciphertext is visible immediately.
4. Prepare a clean test email account + optional sample backup JSON path (`securepass-backup-*.json`).

---

## Step-by-Step 8-Minute Script

| Time | Step | Exact Screen Actions | Key Speaking Point |
|---|---|---|---|
| **0:00–0:35** | **1. Open SecurePass** | Show `/` (`Password Vault: Available`, `Two-Factor Authentication: Coming Soon`, `Password Generator: Available`). Point out clean white theme & navigation. | Minimal, beginner-friendly UI without dark clutter or fake stats. |
| **0:35–1:15** | **2. Login (Email or Google)** | Go to `/login`. Show Email/Password form + `"Forgot password?"` link + `"or continue with"` / `"Continue with Google"`. Sign in cleanly. *(If Google provider is enabled on Console, optionally demo `Continue with Google` — otherwise sign in via Email/Password and explain Console step.)* | Auth establishes user `uid`; **vault stays locked** after login. |
| **1:15–2:00** | **3. Unlock Master Vault** | Show `Unlock Your Vault` (or `Create Your Vault` checkbox warning for new user). Enter Master Passphrase → click **Unlock Vault**. | Separate passphrase derives KEK (`PBKDF2-600k`) locally to unwrap the `256-bit` DEK into RAM only. |
| **2:00–2:45** | **4. Save Encrypted Credential** | Click **Add Password**. Fill `GitHub Viva Demo`, URL `https://github.com`, username, click **Generate strong password** inside modal → click **Save Password**. | Unbiased CSPRNG generates strong password; AES-256-GCM + AAD encrypts payload before leaving browser. |
| **2:45–3:25** | **5. Show Encrypted Firestore Record** | Switch to Browser Tab 2 (**Firebase Console → `users/{uid}/vaultItems/{itemId}`**). Show ONLY `version: 2`, `iv`, `ciphertext`, `createdAt`, `updatedAt`. | Database leak exposes zero website titles, usernames, or passwords. |
| **3:25–4:15** | **6. Refresh & Unlock Again** | Press **`F5`** on `/dashboard/vault`. Show Firebase stays signed in, **vault is LOCKED**. Test a **wrong** passphrase first (error shown), then enter the **correct** passphrase. | Keys live strictly in RAM (never `localStorage`); wrong passphrases fail 128-bit GCM auth tag immediately. |
| **4:15–4:50** | **7. Search, Reveal & Copy** | Type `GitHub` in search bar, toggle **Eye** icon to reveal password, click **Copy** button (`Copied`), toggle hide again. | Passwords stay masked by default; fast filtering runs in memory over decrypted items. |
| **4:50–5:35** | **8. Demonstrate Auto-Lock (`60s`)** | Show live **Session Status** card (`Vault auto-lock in Xs`). *(Wait for live 60s countdown or explain + trigger `Lock Vault` button while mentioning wall-clock `Date.now()` timer.)* | 60s inactivity purges RAM DEK & items while leaving user signed in for quick Master Passphrase unlock. |
| **5:35–6:20** | **9. Demonstrate Session Warning & Logout (`120s` / `900s`)** | Show countdown reaching `15s` warning (`SessionWarningModal`: `Stay Signed In` / `Logout Now`) or show Settings (`/dashboard/settings`) configured timeout values (`60s / 120s / 15s / 900s`) + demonstrate **Logout**. | `Stay Signed In` never extends the `900s` max cap; wall-clock checks defeat sleeping laptops / background tabs; client `signOut()` logs out this browser cleanly. |
| **6:20–7:00** | **10. Export Encrypted Backup** | Go to **Security Center → Export Encrypted Backup**. Enter backup passphrase (`>=10` chars) → **Download Encrypted JSON**. Open `.json` in editor briefly to prove zero plaintext. | Portable recovery file (`securepass-backup` v2) uses a fresh 256-bit backup DEK + PBKDF2-600k. |
| **7:00–7:35** | **11. Restore Encrypted Backup** | Select downloaded JSON in **Restore From Backup**, test wrong passphrase once (or directly restore), confirm `"added X, skipped duplicates preserved"`. | Proves non-destructive restore and tamper detection before writing to Firestore. |
| **7:35–8:00** | **12. Explain Pending TOTP MFA & Wrap-Up** | Highlight Security Center's **Two-Factor Authentication (TOTP): `Prerequisite Pending`** card (+ optional glance at `/dashboard/crypto-demo`). Summarize `27` unit tests & `4` rules tests. | Honest engineering: real Firebase TOTP requires Identity Platform upgrade on `pass-c6c3a`; zero fake frontend OTP. |

# SecurePass V2 — 1-Page Viva Revision Sheet (Key Facts & Numbers)

**Project:** SecurePass — Password Manager with Two-Factor Authentication  
**Group:** G195 · B.Tech CSE Final Year · GLA University, Mathura  
**Branch:** `feature/securepass-v2` · **Firebase Project:** `pass-c6c3a`  

---

## Key Numbers & Technical Specifications (Exam-Safe)

| Component | Exact Value / Standard | Source File |
|---|---|---|
| **Symmetric Encryption** | `AES-256-GCM` (Authenticated Encryption) | `src/lib/vaultCrypto.ts` |
| **KDF Algorithm & Work Factor** | `PBKDF2-HMAC-SHA256`, **`600,000` iterations** (measured ~`408–501 ms` in Node 22 Web Crypto) | `src/lib/vaultCrypto.ts` |
| **Vault Data Key (DEK)** | Random **256-bit** AES-GCM key (`extractable: false` in RAM after unwrap) | `src/lib/vaultCrypto.ts` |
| **Salt & Nonce (IV)** | **128-bit** (`16`-byte) per-user salt; fresh **96-bit** (`12`-byte) AES-GCM nonce per encryption | `src/lib/vaultCrypto.ts` |
| **GCM Authentication Tag** | **128-bit** (`16`-byte) integrity tag + AAD (`uid` / `itemId`) | `src/lib/vaultCrypto.ts` |
| **Master Passphrase Rule** | Minimum **`10` characters** (separate from Firebase login password) | `src/lib/vaultCrypto.ts` |
| **Authentication** | Firebase Auth Email/Password + `updateProfile(displayName)` + Email Verification + Password Reset | `src/context/AuthContext.tsx` |
| **Database Isolation** | Cloud Firestore + strict deny-by-default `firestore.rules` (`request.auth.uid == userId`, ciphertext-only schema) | `firestore.rules` |
| **Vault Auto-Lock** | **`60` seconds** inactivity (`NEXT_PUBLIC_VAULT_AUTOLOCK_SECONDS=60`) | `src/lib/sessionConfig.ts` |
| **Idle Auto-Logout** | **`120` seconds** inactivity with **`15` second** warning countdown (`NEXT_PUBLIC_IDLE_LOGOUT_SECONDS=120`, `NEXT_PUBLIC_SESSION_WARNING_SECONDS=15`) | `src/lib/sessionConfig.ts` |
| **Maximum Session Limit** | **`900` seconds** (15 mins) absolute cap from login (`NEXT_PUBLIC_MAX_SESSION_SECONDS=900`) | `src/lib/sessionConfig.ts` |
| **Password Generator** | `globalThis.crypto.getRandomValues()` + rejection sampling + Fisher-Yates shuffle (`8–128` chars, default `16`, excl. `0O1lI`) | `src/lib/passwordGenerator.ts` |
| **Encrypted Backup & Restore** | `securepass-backup` v2 JSON (`PBKDF2-600k` + wrapped 256-bit backup DEK + `AES-256-GCM`, 5 MB limit, no overwrite) | `src/lib/vaultBackup.ts` |
| **TOTP MFA Status** | **Blocked / Prerequisite Pending** — requires Identity Platform upgrade on `pass-c6c3a` (`Billing Enabled: No`); zero fake OTP | `docs/v2/otp-implementation-status.md` |

---

## 5 Golden Rules to Speak Confidently in Viva

1. **Zero-Knowledge Boundary:** *"Ma'am, Firebase login password sirf user identity verify karta hai; Vault Master Passphrase kabhi server par nahi jaata. Browser RAM mein hi DEK unwrap hota hai aur `F5` refresh ya `60s` inactivity par RAM clear ho jaati hai."*
2. **Defense-in-Depth:** *"Client-side route guard sirf UX ke liye hai; real protection `firestore.rules` se aati hai jo `request.auth.uid == userId` aur ciphertext-only fields server par enforce karti hai."*
3. **Never Claim Unhackable:** *"Koi bhi system 100% hack-proof nahi hota. Agar device pehle se malware-infected ho ya vault unlocked state mein chori ho jaye, toh RAM data expose ho sakta hai."*
4. **Honesty on MFA:** *"Humne fake frontend OTP nahi lagaya kyunki woh nakli security hoti. Official Firebase TOTP MFA Identity Platform upgrade ke bina allowed nahi hai, isliye woh honestly Prerequisite Pending dikhaya hai."*
5. **Verified Numbers Only:** `25/25` unit tests + `4/4` Firestore Security Rules tests pass + live Firebase/Firestore manual verification confirmed.

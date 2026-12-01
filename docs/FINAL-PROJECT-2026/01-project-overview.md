# 01 — Project Overview

**Project Title:** SecurePass — Secure Password Manager with Two-Factor Authentication (2FA)  
**Academic Context:** B.Tech CSE Final Year Major Project · **Group G195** · GLA University, Mathura  
**Repository:** [https://github.com/ask8962/securepass-password-manager](https://github.com/ask8962/securepass-password-manager)  
**Firebase Project ID:** `pass-c6c3a`  
**Target Presentation Date:** December 5, 2026  

---

## 1. Project Objectives

SecurePass was engineered to replace weak, reused passwords and insecure browser notes with a practical, beginner-accessible web password manager grounded in verifiable client-side cryptography and database isolation:

1. **Authenticate users through a trusted identity layer:** Support Firebase Email/Password login, Google Sign-In (`GoogleAuthProvider`), email verification, and password reset (`sendPasswordResetEmail`).
2. **Enforce true zero-knowledge cloud storage:** Encrypt credentials locally in the browser using `AES-256-GCM` and per-vault `256-bit` Data Encryption Keys (DEKs) wrapped via `PBKDF2-SHA-256` (`600,000` iterations) before writing to Cloud Firestore.
3. **Separate login access from vault decryption:** Ensure a separate Master Passphrase unlocks saved credentials, so compromising Firebase login or resetting the account password never exposes saved passwords.
4. **Minimize unattended device exposure:** Wipe keys/secrets from browser memory on page refresh (`F5`), manual lock, configurable `60s` vault auto-lock, `120s` idle logout (with `15s` countdown modal), and an unbypassable `900s` absolute session cap.
5. **Provide unbiased password generation and disaster recovery:** Generate cryptographic passwords via `globalThis.crypto.getRandomValues()` + rejection sampling + Fisher-Yates shuffle, and support encrypted portable JSON backup export/restore (`securepass-backup` v2).
6. **Maintain engineering honesty:** Never ship fake frontend OTPs, fabricated security scores, or silent offline plaintext caches.

---

## 2. Problem Statement

Normal internet users routinely reuse simple passwords across university portals, email, GitHub, and financial accounts. If a single low-security website leaks its database, automated **Credential Stuffing** attacks replay those exact email-password combinations everywhere else. Conversely, simple student CRUD password managers often store plaintext passwords in databases, embed shared hardcoded AES keys in source code, ignore cross-user server rules, or present confusing cryptography terminology (`salt`, `nonce`, `PBKDF2`) on everyday screens.

---

## 3. Target Users

- **Everyday non-technical students and users** needing a clean white interface without dark-theme complexity or confusing cryptography jargon on daily screens.
- **Software engineering and cybersecurity students / reviewers** inspecting transparent Web Crypto DEK/KEK design, tested `firestore.rules`, and the optional `/dashboard/crypto-demo` Encryption Lab.

---

## 4. Technologies Used

| Layer | Technologies |
|---|---|
| **Frontend Framework** | Next.js `16.4.6` (App Router), React `19.3.0`, TypeScript `^5` |
| **Styling & Icons** | Tailwind CSS `4.3.3` (minimal `#FAFAFA` / `#FFFFFF` + `#2563EB` theme), Lucide React `^1.78.0` |
| **Authentication** | Firebase Auth Modular SDK `^13.4.0` (Email/Password + Google OAuth Popup) |
| **Cloud Storage & Rules** | Cloud Firestore (`users/{uid}/vaultMetadata/config` + `vaultItems/{itemId}`), `firestore.rules` |
| **Client Cryptography** | Browser W3C Web Crypto API (`PBKDF2-HMAC-SHA256`, `AES-256-GCM`, `crypto.getRandomValues`) |
| **Testing & Tooling** | Node `node --experimental-strip-types --test`, Firestore Emulator (`v1.18.2`), `tsc`, ESLint `^9` |

---

## 5. Why SecurePass Was Developed

SecurePass evolved from an initial Week-1 academic prototype (in-memory local crypto demo + password generator) into **SecurePass V2** to answer real practical examiner questions:
- *What happens if Firestore is hacked?* → Ciphertext + `PBKDF2-600k` wrapped DEKs only.
- *What happens if someone steals a laptop?* → Zero disk secret persistence + `60s`/`120s`/`900s` RAM clear.
- *What happens if servers crash or records get deleted?* → Honest network failure errors + portable encrypted JSON backups.
- *Why aren't beginners overwhelmed?* → Cryptography sits cleanly behind `Create Your Vault` / `Unlock Your Vault`, while technical visualization moves to the optional `Encryption Lab`.

---

## 6. Comparison with Commercial Tools & Authenticators

| Aspect | SecurePass V2 | Google Password Manager | Bitwarden | Google / Microsoft Authenticator |
|---|---|---|---|---|
| **Primary Purpose** | Encrypted web password vault + generator (academic/practical) | OS/Chrome synced credential autofill | Commercial cross-platform password manager | 6-digit TOTP second-factor code generator |
| **Vault Model** | Separate Master Passphrase never sent to Firebase; optional backup JSON | Optional sync passphrase; tied tightly to Google account ecosystem | Zero-knowledge Bitwarden vault with DEK/KEK + Argon2/PBKDF2 | Stores 2FA seeds locally/cloud-synced; **not** a website password vault |
| **Browser Autofill Extension** | Planned (not yet built) | Native in Chrome/Android | Full extension, desktop, & mobile apps | N/A (code entry only) |
| **TOTP 2FA Protection** | Prerequisite Pending on `pass-c6c3a` (Identity Platform required) | Google Account 2-Step Verification | Built-in TOTP MFA + hardware security keys | Generates TOTP codes for other apps |
| **Third-Party Security Audit** | Self-audited (`27` unit tests, `4` emulator rules tests) | Google internal security engineering | Independent public security audits | Vendor security teams |

> **Honest positioning:** SecurePass does not claim to match Bitwarden's multi-year third-party audits or browser autofill ecosystem; it delivers a clean, transparent, auditable zero-knowledge password manager built with modern full-stack engineering practices.

---

## 7. Current Limitations Summary

1. **TOTP 2FA blocked externally:** Official Firebase TOTP MFA (`TotpMultiFactorGenerator`) requires upgrading `pass-c6c3a` to Firebase Authentication with Identity Platform (`Billing Enabled: No`). Security Center honestly shows `Prerequisite Pending`.
2. **Client-side logout only:** `Logout This Device` clears the active browser session and same-browser tabs; global server-side refresh-token revocation requires Firebase Admin SDK on a trusted backend.
3. **Device malware/extension threat:** Web applications cannot protect typed passphrases or unlocked React memory if the user's device runs keyloggers or malicious browser extensions.
4. **No automated breach checking or browser autofill extension yet:** Planned for future phases (`03-future-scope.md` & `16-future-implementation-roadmap.md`).

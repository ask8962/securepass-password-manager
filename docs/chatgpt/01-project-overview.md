# 01 — Project Overview

**SecurePass V2 · Group G195 · GLA University, Mathura**  
**Prepared:** 1 December 2026 · **Project presentation:** 5 December 2026  
**Purpose:** Explain what SecurePass is and what a normal user actually does

> **Evidence note:** This package is based on the AI development report supplied by the project team and the team's nine reported successful live tests. The author did not access the local source repository or independently reproduce the tests. Where code paths are named, they are taken from that report and should be checked against the actual working tree before final submission.

## Project profile

- **Title:** SecurePass — Secure Password Manager with Two-Factor Authentication (2FA)
- **Academic context:** B.Tech CSE major project, GLA University, Mathura; Group G195.
- **Current release designation:** SecurePass V2 (working academic prototype, not a production security certification).
- **Core target users:** Students and everyday internet users who manage multiple online accounts.
- **Problem:** People reuse passwords, save them in unsafe notes, forget them, and may lose access when devices or cloud systems fail.
- **Solution:** An understandable web vault that encrypts stored credentials in the browser, keeps them in Firestore as ciphertext, and lets the owner retrieve them after separate passphrase-based vault unlocking.

## What a normal user sees

1. Register or log in using Firebase Email/Password.
2. Create a master passphrase once (or enter it to unlock a returning vault).
3. Add a website, username and password.
4. Search, reveal, copy, edit or delete an entry while unlocked.
5. Use a secure password generator when creating credentials.
6. Let vault auto-lock after idle time; sign out automatically after longer inactivity.
7. Download a separately encrypted backup and restore it when needed.

A regular user **does not need to understand** salts, nonces, ciphertext, key wrapping or Firestore document paths. These are hidden behind a minimal light UI.

## Stack and why

| Layer | Technology | Reason |
|---|---|---|
| UI | Next.js 16, React 19, TypeScript | Component model, typed code and App Router |
| Styling | Tailwind CSS, Lucide React | Clean, responsive minimal UI |
| Account identity | Firebase Authentication | Managed signup, login, reset and auth state |
| Encrypted data storage | Cloud Firestore | Persistent document storage and access rules |
| Browser cryptography | Web Crypto API, AES-256-GCM | Local authenticated encryption |
| Master-passphrase KDF | PBKDF2-HMAC-SHA-256 | Passphrase-derived key for vault key wrapping |
| Testing | Unit tests, Firestore emulator, browser checks | Test positive and failure behavior |

## Key idea: two separate locks

**Firebase Account Password** = permission to authenticate and request the account's Firestore records.  
**Master Passphrase** = separate secret needed to unwrap the vault key and decrypt those encrypted records.

The second secret is **not** equivalent to a TOTP second authentication factor. It is an encryption boundary; official TOTP MFA remains pending.

## Why not claim to replace Bitwarden or Google Password Manager?

This is a **learning and integration project** showing client-side encryption, cloud storage controls and incident-aware design. Established password managers have mature browser integrations, audits, recovery ecosystems, abuse protections and operational teams. The academic goal is a tested end-to-end design, not an unsupported claim of superiority.

## Main completed work (reported)

Authenticated account flow; local key wrapping; encrypted Firestore vault; CRUD UI; generator; timed vault locking and sign-out; encrypted backup/restore; Security Center; Firestore ownership rules; tests and user-focused redesign.

## Main gaps

Official TOTP MFA, verified Google login, trusted global token revocation, secure recovery-key lifecycle, audited key handling, continuous operational monitoring, automated cloud disaster recovery, independent penetration testing and production deployment processes.

## Elevator pitch (30 seconds)

> "Ma'am, SecurePass is a web password manager. Firebase verifies the account, but a separate master passphrase protects the vault. Credentials are encrypted inside the browser with AES-256-GCM and only ciphertext is saved in Firestore. We tested unauthorized cross-user access, incorrect passphrases, vault auto-lock, session logout and encrypted backup restoration. Our current limitation is that official authenticator-based MFA and production-grade incident response are not yet implemented."

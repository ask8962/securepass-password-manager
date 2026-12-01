# SecurePass V2 — Final Project Documentation Index (`FINAL-PROJECT-2026`)

**Project:** SecurePass — Secure Password Manager with Two-Factor Authentication (2FA)  
**Institution:** GLA University, Mathura · B.Tech CSE Final Year (Group G195)  
**Repository:** https://github.com/ask8962/securepass-password-manager  
**Branch:** `feature/securepass-v2` · **Firebase Project:** `pass-c6c3a`  

This folder contains the complete, code-verified engineering, security, testing, presentation, and viva documentation for SecurePass V2.

---

## Document Directory

| # | Document | Purpose & Audience |
| :---: | :--- | :--- |
| **01** | [01-project-overview.md](./01-project-overview.md) | Problem statement, motivation, scope, tech stack, and group overview |
| **02** | [02-implemented-features.md](./02-implemented-features.md) | Accurate feature-by-feature table separating verified, pending, and blocked items |
| **03** | [03-future-scope.md](./03-future-scope.md) | Honest analysis of remaining features and non-claimed production capabilities |
| **04** | [04-system-architecture.md](./04-system-architecture.md) | Frontend, auth, crypto, Firestore layers, Mermaid diagrams, and trust boundaries |
| **05** | [05-security-and-hacking-scenarios.md](./05-security-and-hacking-scenarios.md) | Deep breakdown of 15 practical attack, theft, outage, and abuse scenarios |
| **06** | [06-firebase-and-database.md](./06-firebase-and-database.md) | Auth vs Firestore, ciphertext-only collections, Security Rules, and key hygiene |
| **07** | [07-encryption-and-key-management.md](./07-encryption-and-key-management.md) | DEK/KEK wrapping, PBKDF2-600k, AES-256-GCM, AAD binding, Salt vs IV vs Tag |
| **08** | [08-session-management.md](./08-session-management.md) | Auto-lock (60s), idle logout (120s/15s), hard cap (900s), wall-clock & tab sync |
| **09** | [09-google-login-and-mfa.md](./09-google-login-and-mfa.md) | Google Sign-In flow, Console setup, UID isolation, and honest TOTP MFA block status |
| **10** | [10-backup-and-recovery.md](./10-backup-and-recovery.md) | Exported v2 JSON encryption, validation, restore safety, and recovery truth |
| **11** | [11-testing-and-verification.md](./11-testing-and-verification.md) | Real CLI test counts, Firestore emulator rules results, HTTP checks & manual logs |
| **12** | [12-complete-viva-questions-answers.md](./12-complete-viva-questions-answers.md) | Full 53-question bilingual (Hinglish + English) master Q&A reference |
| **13** | [13-top-20-important-viva.md](./13-top-20-important-viva.md) | Rapid-fire Top 20 likely examiner questions and trap-avoidance answers |
| **14** | [14-five-member-presentation.md](./14-five-member-presentation.md) | Honest team role distribution, verified Git commits, and 5 member speeches |
| **15** | [15-live-demo-guide.md](./15-live-demo-guide.md) | Step-by-step ~8-minute live demo script, Firestore checks, and fallback plan |
| **16** | [16-future-implementation-roadmap.md](./16-future-implementation-roadmap.md) | Phased engineering roadmap covering TOTP MFA, Admin SDK, HIBP, and browser extension |

---

## Suggested Reading Paths

- **Viva Tomorrow (Fast Prep):** Read [`13-top-20-important-viva.md`](./13-top-20-important-viva.md) → [`15-live-demo-guide.md`](./15-live-demo-guide.md) → [`14-five-member-presentation.md`](./14-five-member-presentation.md).
- **Technical Deep Dive / Examiner Review:** Read [`04-system-architecture.md`](./04-system-architecture.md) → [`07-encryption-and-key-management.md`](./07-encryption-and-key-management.md) → [`05-security-and-hacking-scenarios.md`](./05-security-and-hacking-scenarios.md) → [`11-testing-and-verification.md`](./11-testing-and-verification.md).
- **Google Sign-In & Firebase Setup:** Read [`09-google-login-and-mfa.md`](./09-google-login-and-mfa.md) and [`06-firebase-and-database.md`](./06-firebase-and-database.md).

# FINAL-PROJECT-2026 — Documentation Index

**SecurePass V2 · Group G195 · GLA University, Mathura**  
**Prepared:** 1 December 2026 · **Project presentation:** 5 December 2026  
**Purpose:** Navigation and truth-in-documentation checklist

> **Evidence note:** This package is based on the AI development report supplied by the project team and the team's nine reported successful live tests. The author did not access the local source repository or independently reproduce the tests. Where code paths are named, they are taken from that report and should be checked against the actual working tree before final submission.

## Start here

This folder is the **documentation-only** submission pack. It does **not** change application code, Firebase Console settings, authentication providers, Git branches, or GitHub history.

### Files

| File | Contents |
|---|---|
| `01-project-overview.md` | Problem, solution, target user, scope and technology |
| `02-implemented-features.md` | What works, tests, evidence and remaining gaps |
| `03-future-scope.md` | Planned features and honest limitations |
| `04-system-architecture.md` | Architecture, data flow, trust boundaries, Mermaid diagrams |
| `05-security-and-hacking-scenarios.md` | 18 attack/failure scenarios and mitigations |
| `06-firebase-and-database.md` | Authentication, Firestore schema and authorization |
| `07-encryption-and-key-management.md` | AES-GCM, PBKDF2, DEK/KEK, key life cycle |
| `08-session-management.md` | Idle lock/logout, absolute lifetime, failure cases |
| `09-google-login-and-mfa.md` | Google Sign-In: not verified; TOTP: pending |
| `10-backup-and-recovery.md` | Encrypted export/import, restoration and limits |
| `11-testing-and-verification.md` | Reported automated tests and nine live checks |
| `12-complete-viva-questions-answers.md` | 50 examiner questions with Hinglish + English answers |
| `13-top-20-important-viva.md` | Fast-revision oral answers |
| `14-five-member-presentation.md` | All five speeches, handoffs and role ownership caveat |
| `15-live-demo-guide.md` | 8-minute demo, scripted failure checks and backup plan |
| `16-future-implementation-roadmap.md` | Implementation sequence, complexity, dependencies and tests |

## Current project truth table

| Area | State as of supplied evidence |
|---|---|
| Firebase Email/Password Authentication | Implemented; real signup/login tested by team |
| Client-side AES-GCM vault + passphrase unlock | Implemented; wrong-passphrase rejection tested |
| Encrypted Firestore vault | Implemented; team reports live save, reload, ciphertext check |
| CRUD | Implemented; full live CRUD test details not separately provided |
| Password generator | Implemented; algorithm unit tests reported |
| Vault auto-lock / idle sign-out | Implemented; team reports 60s and 120s browser tests |
| Encrypted backup + restore | Implemented; team reports end-to-end restore |
| Cross-account Firestore isolation | Emulator rules tests and team's live denial test reported |
| TOTP MFA | **Not implemented**, Identity Platform prerequisite pending |
| Google Sign-In | **Not verified** in the supplied development report; do not say it works |
| Backend-enforced global session revocation | Not implemented |
| Production penetration testing / audited security | Not done |

## How to add these to the local project

Extract the ZIP to your existing SecurePass repository as:

```text
securepass/
└── docs/
    └── FINAL-PROJECT-2026/
        ├── README.md
        ├── 01-project-overview.md
        └── ...
```

This is a **document package**, not an automatically committed GitHub folder. Verify the actual current app status before adopting the wording. Use synthetic credentials in demonstrations only.

## Fast viva preparation

1. Read `13-top-20-important-viva.md` aloud first.
2. Understand the two-lock concept in `07-encryption-and-key-management.md`.
3. Rehearse incident questions from `05-security-and-hacking-scenarios.md`.
4. Review the 50-question bank in `12-complete-viva-questions-answers.md`.
5. Practise the run of show in `15-live-demo-guide.md`.

## External technical references

- Firebase Firestore Security Rules: https://firebase.google.com/docs/firestore/security/rules-conditions
- Firebase Auth session revocation: https://firebase.google.com/docs/auth/admin/manage-sessions
- Firebase Web TOTP MFA: https://firebase.google.com/docs/auth/web/totp-mfa
- OWASP Password Storage Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html

**Presentation wording:** "We implemented and tested a working encrypted cloud vault; we do not claim the system is unhackable, independently audited, or fully equipped with TOTP MFA."

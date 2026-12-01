# 11 — Testing and Verification

**SecurePass V2 · Group G195 · GLA University, Mathura**  
**Prepared:** 1 December 2026 · **Project presentation:** 5 December 2026  
**Purpose:** Record what was observed, what was merely reported and what remains to test

> **Evidence note:** This package is based on the AI development report supplied by the project team and the team's nine reported successful live tests. The author did not access the local source repository or independently reproduce the tests. Where code paths are named, they are taken from that report and should be checked against the actual working tree before final submission.

## Evidence sources and levels

**Development report:** Antigravity/Cursor report provided by the team on 1 December 2026.  
**Manual nine-test checklist:** User explicitly reported all nine browser/security checks as PASS.  
**Not independently reproduced by this documentation author:** All developer/unit/browser claims below are based on those reports; this ZIP does not contain source code or test artifacts.

## Reported automated checks

| Test | Reported outcome | Evidence limitation |
|---|---|---|
| `npx tsc --noEmit` | PASS, 0 errors | Report only |
| `npm run lint` | PASS | Report only |
| `npm run build` | PASS, 10 routes compiled | Build does not prove runtime security |
| `npm run test:unit` | **25/25** subtests | Report only |
| Firestore emulator Security Rules | **4/4** tests | Report only, exact published rules not independently compared |
| Production HTTP route probes | **9/9** 200 OK | HTTP 200 does not prove working auth/CRUD |
| PBKDF2 benchmark | 600k iterations ~407.89 ms | One reported environment; performance varies |

## Nine browser tests — team confirmed PASS

| # | Test | Reported |
|---|---|---|
| 1 | Login and initialize passphrase-protected vault | PASS |
| 2 | Add synthetic Gmail credential and save | PASS |
| 3 | Confirm ciphertext instead of plaintext in Firestore | PASS |
| 4 | Refresh, unlock and retrieve | PASS |
| 5 | Wrong passphrase denied | PASS |
| 6 | 60-second vault idle auto-lock | PASS |
| 7 | 120-second idle Firebase sign-out | PASS |
| 8 | Encrypted backup export and successful restore | PASS |
| 9 | Second account denied access to first account's vault | PASS |

## Tests still valuable before presentation

- Live Forgot Password email delivery and Email Verification email delivery.
- Full Edit/Delete/Search and Copy flow with real Firestore persistence.
- 900-second absolute-session expiry and multiple-tab coordination.
- Browser console/network inspection for accidental plaintext secret logging.
- Backup import malformed JSON, oversized file, wrong secret and duplicate handling.
- Exact published Firestore rules compared to rules tested in emulator.
- Google OAuth only **if** code and Firebase provider are enabled (not verified here).
- Real TOTP **not available**; never simulate it.
- Accessibility and keyboard navigation with mobile viewport.

## Demo safety

Use test accounts and synthetic passwords only. Never reveal real personal credentials, auth tokens, `masterPassphrase`, admin credentials or `.env.local` contents. Capture screenshots with sensitive values masked.

## Suggested final regression command set (on actual repo)

```powershell
npx tsc --noEmit
npm run lint
npm run build
npm run test:unit
npm run test:rules
npm run dev
```

Don't assume a passing `npm run test:rules` unless Firebase Emulator/CLI dependencies are configured correctly. Browser-level checks must be performed separately.

## Status labels in viva

- "**We tested**" for the nine team-reported live scenarios.
- "**Unit tests passed in our development report**" for 25/25 and emulator 4/4.
- "**Planned**" for TOTP, backend revocation, recovery keys.
- "**Not verified yet**" for Google Sign-In.

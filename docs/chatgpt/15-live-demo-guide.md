# 15 — Live Demo Guide

**SecurePass V2 · Group G195 · GLA University, Mathura**  
**Prepared:** 1 December 2026 · **Project presentation:** 5 December 2026  
**Purpose:** Eight-minute user-focused demo with real security evidence

> **Evidence note:** This package is based on the AI development report supplied by the project team and the team's nine reported successful live tests. The author did not access the local source repository or independently reproduce the tests. Where code paths are named, they are taken from that report and should be checked against the actual working tree before final submission.

## Preparation (before opening presentation)

1. Start the local app on the machine where you have already run the tests.
2. Confirm Firestore rules are published and stable.
3. Use **synthetic credentials** and a test Firebase account; do not expose real secrets.
4. Have Firebase Console open on a separate tab showing test vault item ciphertext.
5. Keep a separate valid encrypted backup file for restore demonstration.
6. Keep network working and bring one screenshot of successful tests for fallback (only genuine screenshots).
7. Do not claim real TOTP or Google Sign-In without working verification.

## Eight-minute run of show

| Time | Action | What to say |
|---|---|---|
| 0:00–0:35 | Open homepage and login | "This is a clean password manager, not a cryptography calculator." |
| 0:35–1:15 | Enter master passphrase | "Firebase verifies identity; the separate passphrase unlocks encrypted data." |
| 1:15–2:15 | Add **test.example** synthetic login | "Only ciphertext should be uploaded; sensitive fields are encrypted locally." |
| 2:15–2:55 | Show Firestore document | "Notice the credential is not stored as readable username/password." |
| 2:55–3:40 | Refresh and unlock | "The encrypted record persists, but the vault relocks after refresh." |
| 3:40–4:25 | Search, reveal/copy and generator | "These are the everyday user tasks." |
| 4:25–5:10 | Wrong passphrase rejection | "GCM-authenticated key unwrap fails with the wrong secret." |
| 5:10–6:10 | Explain/perform 60-second auto-lock | "This reduces exposure on an unattended laptop." |
| 6:10–7:10 | Backup export and validated restore | "Recovery depends on a valid independently retained encrypted backup." |
| 7:10–8:00 | Security Center + future scope | "Cross-user access is denied. TOTP and global remote revocation are planned, not claimed complete." |

**Note on timing:** A real 120-second idle logout cannot fit naturally in this 8-minute flow if you also run every step. Demonstrate it in a separate short test, mention its previously verified result, or use a pre-recorded **genuine** timestamped test clip. Never edit a demonstration to imply a different run occurred.

## Live "what if" answers

**Hacked database:** Show ciphertext and explain KEK/DEK; highlight offline guess/client risk.

**Stolen laptop:** Show manual lock and 60s auto-lock; explain unlocked-device risk.

**Server crash:** Demonstrate encrypted backup and restore; explain off-device storage.

**Wrong passphrase:** Enter an incorrect value on a test vault; verify no unlock.

**Other user reads my vault:** Use a separate test account or a saved real test result (not a mock access denied UI).

## Backup if internet or Google/Firebase breaks during demo

- Explain architecture with `04-system-architecture.md` and real screenshots captured during successful testing.
- Show locally available generator functionality if it still runs.
- Do **not** substitute mocked ciphertext or fake security rules results.
- State explicitly that live cloud functionality is unavailable due to network/provider issue.

## Presenter checklist

- [ ] Test login works.
- [ ] Master passphrase known (test-only).
- [ ] Firestore ciphertext visible.
- [ ] Separate user exists for denial test.
- [ ] Valid encrypted backup stored separately.
- [ ] Unit/emulator test output available.
- [ ] 2FA described as pending.
- [ ] Browser tabs hide unrelated personal information.
- [ ] Team speaks calmly and answers limitations honestly.

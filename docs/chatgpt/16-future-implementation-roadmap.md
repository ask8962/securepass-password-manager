# 16 — Future Implementation Roadmap

**SecurePass V2 · Group G195 · GLA University, Mathura**  
**Prepared:** 1 December 2026 · **Project presentation:** 5 December 2026  
**Purpose:** Phased future features with dependencies, complexity and measurable acceptance checks

> **Evidence note:** This package is based on the AI development report supplied by the project team and the team's nine reported successful live tests. The author did not access the local source repository or independently reproduce the tests. Where code paths are named, they are taken from that report and should be checked against the actual working tree before final submission.

## Guiding principle

**Do not promise security just because a feature exists.** Each addition needs threat modeling, implementation, automated tests, adversarial cases and honest UI status. Milestone dates below are deliberately not invented.

| Phase | Feature | Why / approach | Dependency | Acceptance tests | Complexity |
|---|---|---|---|---|---|
| P0: Retest full live CRUD | Finish end-to-end evidence for Edit/Delete/Search/Copy, account switch and mobile UI | Existing CRUD and test accounts | Browser tests on fresh test users, Firestore read-after-write, error cases | Low |
| P0: Verify Google Login request | Improve login convenience only if actually enabled | Firebase Google provider and authorized domains | Popup sign-in, existing provider conflict, UID isolation, vault still locked | Low–Medium |
| P1: Real TOTP MFA | Reduce account takeover risk | Identity Platform enablement, billing approval and verified email | Enrollment, invalid/expired codes, reauthentication and lost-device recovery tests | High |
| P1: Trusted global session revocation | Respond to compromised token across devices | Server-side trusted backend with Admin SDK and revocation checking | Stolen-token simulation and enforcement test | High |
| P1: Recovery-key architecture | Recover DEK without master passphrase | Separately generated high-entropy recovery key and key-envelope design | Correct recovery, lost key, stolen recovery key, rotation and rollback tests | High |
| P1: Authenticated export improvements | Reduce backup corruption and overwrite accidents | Versioned encrypted backup schema and key management | Malformed, tampered, duplicate, large-file and rollback tests | Medium |
| P2: Disaster-recovery automation | Reduce permanent deletion/outage impact | Independent encrypted backups, cost plan and restore operations | Scheduled restore drills and restore point objective reporting | High |
| P2: Security abuse monitoring | Detect misuse without secret logging | Privacy-preserving events, throttling/alerts, App Check where suitable | Abuse simulations, alert false positives and privacy review | Medium–High |
| P2: Password health dashboard | Identify duplicate, reused or weak credentials locally | Local-only analysis of decrypted records | No plaintext telemetry, duplicates and false-positive tests | Medium |
| P3: Browser extension | Secure origin-aware autofill | Extension APIs, origin matching, permission controls and secure client bridge | Phishing origins, malicious DOM, permissions, secret exfiltration tests | High |
| P3: Independent audit | Validate deployment claims | Security reviewer, code inventory, threat model, disclosure policy | Independent pentest + remediation verification | High |
| P3: Mobile app | Make vault available on phones | Cross-platform key management, secure storage and session lifecycle | Cross-device encrypted sync, crash and device-theft testing | High |

## Detailed implementation sequence

### 1. Finish and freeze the demonstrated core

Confirm full live CRUD; rerun `tsc`, lint, build, unit and rules tests; compare deployed Firestore rules against source; document exact passing environment. Keep the user-facing UI minimal and do not re-add crypto details to normal screens.

### 2. Improve identity and incident response

Google Sign-In is convenience and must be independently verified before claims. Genuine TOTP needs official provider configuration and secure lost-factor recovery. Global session revocation requires a trusted server, verified token checks and account owner reauthentication for risky operations.

### 3. Improve recoverability

A recovery key must be independently generated, high entropy and wrapped into the vault key hierarchy. Restore must be tested in a clean environment. Maintain at least one separately stored encrypted backup and establish recovery point / recovery time targets for a real deployment.

### 4. Harden before real-world use

Audit dependencies and browser scripting attack surfaces, adopt restrictive CSP, add rate limiting, privacy-respecting incident logging, monitoring and security review. Seek independent testing before asking real users to rely on SecurePass for important credentials.

## What should be done *before presentation* vs later

- **Before presentation:** Verify and rehearse nine actual passes; prepare top 20 viva questions; don't risk large code changes.
- **After presentation:** Provider and UX polish, then true MFA, recovery key and trusted incident controls.

## Acceptance standard

Every feature has to be labeled: **working and verified**, **implemented but not tested**, **blocked**, or **planned**. Don't show a clickable but nonfunctional security control.

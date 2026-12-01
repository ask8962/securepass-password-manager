# 03 — Future Scope

**SecurePass V2 · Group G195 · GLA University, Mathura**  
**Prepared:** 1 December 2026 · **Project presentation:** 5 December 2026  
**Purpose:** Name what is missing and why it matters

> **Evidence note:** This package is based on the AI development report supplied by the project team and the team's nine reported successful live tests. The author did not access the local source repository or independently reproduce the tests. Where code paths are named, they are taken from that report and should be checked against the actual working tree before final submission.

## Planned enhancements, not current features

| Feature | User value | Technical direction | Important dependency |
|---|---|---|---|
| Official TOTP MFA | Reduce account takeover from password theft | Firebase Authentication with Identity Platform TOTP enrollment/challenge | Identity Platform configuration; potentially billing |
| Google Sign-In | Faster sign-in with trusted Google account | Official Firebase GoogleAuthProvider | Enable provider, test UID/account conflicts |
| Remote sign-out / revoke sessions | Respond to stolen account tokens | Trusted backend + Admin SDK refresh-token revocation + enforcement checks | Server-side authorization and deployment |
| Device and session list | See and terminate old sessions | Server-tracked sessions with strong device identifiers and privacy controls | Trusted backend, identity proof |
| Recovery key / secure account recovery | Recover vault access when master passphrase is lost | Separately generated recovery secret securely wrapping vault key | Design recovery threats and entropy |
| Scheduled durable cloud backup | Survive accidental deletion or regional outage | Versioned encrypted backups stored separately, tested restore | Storage controls, quotas, costs |
| Real breach checking | Identify known compromised credentials | Privacy-preserving breach lookup where feasible | Threat model, external service terms |
| Password health audit | Find duplicates/weak entries | Local-only analysis of decrypted records | Privacy-safe UX, no plaintext upload |
| Browser extension | Save and autofill credentials | Extension threat model, origin matching, permissions minimization | Extension security review |
| Mobile client | Cross-device access | Mobile app with secure key handling | Key management, platform storage |
| Passkeys / WebAuthn | Phishing-resistant account sign-in | Supported Firebase Auth or trusted provider integration | Provider support, recovery strategy |
| Independent security audit | Find deep implementation vulnerabilities | Threat modeling, code audit, penetration test | Experienced reviewer |
| Abuse protection / App Check | Limit automated misuse | Firebase App Check, rate controls, monitoring | App deployment and backend protections |
| Production observability | Understand outages without logging secrets | Privacy-safe metrics and alerts | Incident policy |

## Key product decision

**Do not add all features at once.** The critical product success condition is simple: an authorized user can securely store, retrieve and recover encrypted records, while other users cannot read or modify them.

## Suggested next phases

- **Phase A — Trust and completeness:** Full browser CRUD regression, Google Sign-In only after provider test, error-state polish and realistic dashboard labels.
- **Phase B — MFA and sessions:** Official TOTP, account recovery for lost authenticator, trusted revocation.
- **Phase C — Recovery and resilience:** Recovery-key architecture, regular independent encrypted backups, restore drills.
- **Phase D — Production hardening:** XSS/CSP review, audit, accessibility, monitoring and deployment controls.

## Security and usability trade-offs

- A short idle timeout protects unattended screens but interrupts users; make it configurable within a safe policy.
- A strong master passphrase improves security but increases recovery burden; plan independent recovery material.
- Search only after vault unlock protects metadata but limits cloud-side indexing.
- Browser-based encryption reduces exposure of server records, but malicious frontend JavaScript remains a powerful attacker.

## Presentation line

> "Our future scope is not just adding more buttons. It includes authenticator MFA, recovery-key management, tested disaster recovery, and server-enforced incident-response controls. We are explicit about which features still require backend infrastructure or administrative setup."

# 09 — Google Sign-In and Multi-Factor Authentication

**SecurePass V2 · Group G195 · GLA University, Mathura**  
**Prepared:** 1 December 2026 · **Project presentation:** 5 December 2026  
**Purpose:** Keep Google OAuth and authenticator TOTP distinct

> **Evidence note:** This package is based on the AI development report supplied by the project team and the team's nine reported successful live tests. The author did not access the local source repository or independently reproduce the tests. Where code paths are named, they are taken from that report and should be checked against the actual working tree before final submission.

## Current evidence

| Feature | Status |
|---|---|
| Firebase Email/Password | Implemented and browser-tested by team |
| Google OAuth "Continue with Google" | **Not verified** in the supplied V2 implementation report; previously requested as an addition |
| Official TOTP multi-factor authentication | **Not implemented**; Identity Platform prerequisite pending |
| Separate vault master passphrase | Implemented; **not** an authentication second factor |

The user requested Google Sign-In in a previous planning step, but **no new source code, commit, or successful browser Google OAuth sign-in has been provided**. Do not mark it completed until verified.

## Google Login vs Google Authenticator

- **Continue with Google:** Sign in with a Google identity through Firebase `GoogleAuthProvider`; still separately unlock master-passphrase vault.
- **Google Authenticator:** Generates time-based one-time codes used as an extra verification factor when the account provider actually enforces TOTP MFA.
- Google login **does not automatically enable** TOTP MFA.

## Plan for real Google Sign-In

1. Enable Google provider in Firebase Authentication Console and verify authorized domains.
2. Use the official Firebase modular SDK: `GoogleAuthProvider` and `signInWithPopup()` (with appropriate popup/error handling).
3. Keep email/password login available.
4. After Firebase login, check vault metadata under authenticated UID.
5. Never auto-unlock vault without its master passphrase.
6. Safely handle existing-account conflicts and account linking: **same email does not justify merging two vaults automatically**.
7. Test first-time, returning, popup cancellation, account switching and logout.
8. Only then update implemented features and README.

## Plan for true TOTP MFA

1. Evaluate Firebase Authentication with Identity Platform prerequisites and billing.
2. Verify user email and use official TOTP enrollment flow.
3. Generate enrollment secret/QR only via supported provider API.
4. Confirm a live TOTP code and enforce a second-factor challenge at sign-in.
5. Design recovery (lost authenticator device) *before* requiring MFA.
6. Test incorrect, expired and repeated codes as supported by the provider.
7. Never compare OTP using an untrusted frontend-only hardcoded secret.

## What to tell the examiner

> "Our project currently provides Firebase login and separate master-passphrase vault unlocking. The encryption passphrase is not a second authentication factor. We have not enabled real TOTP MFA because the official Firebase workflow needs Identity Platform setup. Google OAuth login is a separate planned enhancement."

## References

- https://firebase.google.com/docs/auth/web/google-signin
- https://firebase.google.com/docs/auth/web/totp-mfa
- https://docs.cloud.google.com/identity-platform/docs/admin/enabling-totp-mfa

# 08 — Session Management

**SecurePass V2 · Group G195 · GLA University, Mathura**  
**Prepared:** 1 December 2026 · **Project presentation:** 5 December 2026  
**Purpose:** Describe the reported timers, logic, warnings and security boundaries

> **Evidence note:** This package is based on the AI development report supplied by the project team and the team's nine reported successful live tests. The author did not access the local source repository or independently reproduce the tests. Where code paths are named, they are taken from that report and should be checked against the actual working tree before final submission.

## Reported environment configuration

```env
NEXT_PUBLIC_VAULT_AUTOLOCK_SECONDS=60
NEXT_PUBLIC_IDLE_LOGOUT_SECONDS=120
NEXT_PUBLIC_SESSION_WARNING_SECONDS=15
NEXT_PUBLIC_MAX_SESSION_SECONDS=900
```

These are **client-visible** Next.js values, not secrets. Changes in `.env.local` generally require restarting the Next.js development server (and rebuilding a deployed client bundle). The filename itself does not make session enforcement tamper-proof.

## What each timeout means

| Timer | Meaning | User impact |
|---|---|---|
| 60s vault auto-lock | No relevant user activity for 60 seconds | Vault becomes locked; require master passphrase again |
| 120s idle sign-out | No relevant user activity for 120 seconds | Clear unlocked state and call Firebase `signOut()` |
| 15s warning | Warn before 120s idle deadline | User can remain signed in if absolute max not reached |
| 900s absolute max | Client session reaches 15 minutes | Sign out even if active |

## State transitions

```mermaid
stateDiagram-v2
    [*] --> SignedOut
    SignedOut --> SignedInVaultLocked: Firebase sign-in
    SignedInVaultLocked --> SignedInVaultOpen: Correct master passphrase
    SignedInVaultOpen --> SignedInVaultLocked: Manual lock / idle 60s / refresh
    SignedInVaultLocked --> SignedOut: Idle 120s / max 900s / logout
    SignedInVaultOpen --> SignedOut: Idle 120s / max 900s / logout
```

## Technical approach reported

- Check actual elapsed time using `Date.now()`/wall-clock time, not only a single timer callback.
- Re-check on `visibilitychange` and tab resume.
- Coordinate tab/logout state where supported.
- Do not count background network or component rerenders as meaningful user activity.
- On account identity change, discard previous vault state.
- Re-lock after refresh even if Firebase identity persistence remains.

## Important security boundary

**Firebase `signOut()` on one client is not global token revocation.** A token previously stolen from another environment may require trusted server-side Admin SDK refresh-token revocation plus revocation-aware enforcement. The current project report does **not** claim that remote revoke-all-sessions feature is implemented.

## Viva-style answers

**Why auto-lock and sign-out?** "Auto-lock hides decrypted vault data and drops local keys; sign-out ends this browser's Firebase authentication session. The controls operate at different layers."

**What if laptop sleeps?** "We check wall-clock elapsed time when the browser becomes active, rather than assuming timer callbacks ran during sleep."

**What if user presses Stay Signed In?** "It can reset idle activity, but should not bypass the absolute maximum session lifetime."

## Test cases to demonstrate

1. Unlock vault; stay inactive 60 seconds → locked.
2. Re-login/unlock; stay inactive 105 seconds → warning for last 15 seconds.
3. Stay inactive 120 seconds → Firebase sign-out.
4. Keep active continuously; after absolute max → sign-out (reported code, not among nine manually supplied tests).
5. Open two tabs and check logout coordination (reported code, not separately confirmed).
6. Refresh while signed in → vault locked.

## References

- https://firebase.google.com/docs/auth/admin/manage-sessions
- https://firebase.google.com/docs/auth/web/auth-state-persistence

# 08 — Session Management, Auto-Lock & Auto-Logout

**Source Files:** `src/lib/sessionConfig.ts`, `src/context/SessionContext.tsx`, `src/components/SessionWarningModal.tsx`, `.env.example`

---

## 1. Configurable Environment Timeouts

Timeout limits are read via `getSessionConfig()` and validated safely with `parseSessionConfig()` in `src/lib/sessionConfig.ts`:

| Variable | Default / `.env.local` | Valid Bounds | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_VAULT_AUTOLOCK_SECONDS` | `60` | `10`–`86400` | Clears DEK & decrypted items from RAM while keeping user signed in |
| `NEXT_PUBLIC_IDLE_LOGOUT_SECONDS` | `120` | `20`–`86400` | Calls `signOut()` and redirects to `/login?reason=idle` |
| `NEXT_PUBLIC_SESSION_WARNING_SECONDS` | `15` | `5`–`3600` (must be `< idleLogoutSeconds`) | Opens countdown warning modal (`Stay Signed In` / `Logout Now`) |
| `NEXT_PUBLIC_MAX_SESSION_SECONDS` | `900` | `60`–`604800` | Hard lifetime cap (`15` mins) since sign-in; triggers `/login?reason=max-session` |

Invalid, negative, or non-integer values safely fall back to defaults without breaking runtime timers (`tests/sessionConfig.test.ts` #2).

---

## 2. Two-Tier Timeout Model: Auto-Lock vs Auto-Logout

1. **Tier 1 — Vault Auto-Lock (`60s` inactivity):**
   - Calls `lockVault()` (`vaultKeyRef.current = null; setItems([])`).
   - User remains signed into Firebase Auth so they can resume quickly with just their Master Passphrase.
2. **Tier 2 — Pre-Logout Warning (`15s` before idle timeout, i.e., `105s`):**
   - `SessionWarningModal.tsx` opens showing remaining countdown (`warningRemainingSeconds`) and remaining max session cap (`maxSessionRemainingSeconds`).
   - Clicking **`Stay Signed In`** calls `staySignedIn()`, which updates `lastActivityTs = Date.now()` **only** — it **never** modifies `sessionStartTs`, so the `900s` absolute cap stays enforced (`tests/sessionConfig.test.ts` #6).
3. **Tier 3 — Forced Logout (`120s` idle OR `900s` absolute max session):**
   - Locks the vault, clears session storage keys for the UID, broadcasts logout across open tabs, calls `logout()`, and routes to `/login?reason=idle` or `/login?reason=max-session`.

---

## 3. Resistance to Background Tabs & Device Sleep

Browsers throttle `setTimeout` / `setInterval` callbacks inside background tabs and pause timers completely when a laptop sleeps. To prevent timer bypass:
- `SessionContext.tsx` records numeric Unix epoch timestamps (`Date.now()`) in `sessionStartRef` / `lastActivityRef` and non-secret `localStorage` keys (`securepass:session:start:{uid}`, `securepass:session:activity:{uid}`). **Zero passwords, passphrases, or keys ever touch `localStorage`.**
- `evaluateSessionClock()` calculates real elapsed wall-clock deltas (`now - lastActivityTs`, `now - sessionStartTs`).
- Evaluation triggers on:
  - 1-second interval tick (`window.setInterval`)
  - `document.visibilitychange` (tab switched back)
  - `window.focus` (laptop wake / window refocus)
  - Page load/mount `preCheck` (even if tab closed past expiry and reopened)

---

## 4. Multi-Tab Sync & Honest Revocation Limitation

- **Same-Browser Tab Sync:** `SessionContext` listens for `window.addEventListener("storage", ...)`. Writing `securepass:session:logout` on sign-out causes sibling open tabs in the same browser to lock RAM and redirect to `/login?reason=signed-out` automatically. Activity timestamps also synchronize across tabs.
- **Limitation (Documented in Security Center):** Client-side `signOut()` ends the session on **this browser only** (`"Logout This Device"`). Globally revoking already-minted refresh tokens across other stolen laptops/phones requires **Firebase Admin SDK** (`admin.auth().revokeRefreshTokens(uid)`) on a trusted backend server.

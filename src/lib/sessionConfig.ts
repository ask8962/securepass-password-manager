/**
 * SecurePass V2 — Configurable Session & Auto-Lock Settings
 *
 * Reads NEXT_PUBLIC_* timeout values, validates bounds, and evaluates
 * wall-clock timestamps so backgrounded or suspended tabs cannot bypass limits.
 * Note: Client-side timers sign out Firebase Auth in the browser; server-side
 * refresh-token revocation requires trusted backend functionality.
 */

export interface SessionTimeoutConfig {
  vaultAutoLockSeconds: number;
  idleLogoutSeconds: number;
  maxSessionSeconds: number;
  warningSeconds: number;
}

export const DEFAULT_SESSION_CONFIG: SessionTimeoutConfig = {
  vaultAutoLockSeconds: 60,
  idleLogoutSeconds: 120,
  maxSessionSeconds: 900,
  warningSeconds: 15,
};

function parsePositiveInt(
  raw: string | undefined,
  fallback: number,
  min: number,
  max: number
): number {
  if (!raw || !raw.trim()) return fallback;
  const trimmed = raw.trim();
  if (!/^\d+$/.test(trimmed)) return fallback;
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    return fallback;
  }
  return parsed;
}

export function parseSessionConfig(env: {
  NEXT_PUBLIC_VAULT_AUTOLOCK_SECONDS?: string;
  NEXT_PUBLIC_IDLE_LOGOUT_SECONDS?: string;
  NEXT_PUBLIC_MAX_SESSION_SECONDS?: string;
  NEXT_PUBLIC_SESSION_WARNING_SECONDS?: string;
}): SessionTimeoutConfig {
  const vaultAutoLockSeconds = parsePositiveInt(
    env.NEXT_PUBLIC_VAULT_AUTOLOCK_SECONDS,
    DEFAULT_SESSION_CONFIG.vaultAutoLockSeconds,
    10,
    86400
  );
  const idleLogoutSeconds = parsePositiveInt(
    env.NEXT_PUBLIC_IDLE_LOGOUT_SECONDS,
    DEFAULT_SESSION_CONFIG.idleLogoutSeconds,
    20,
    86400
  );
  const maxSessionSeconds = parsePositiveInt(
    env.NEXT_PUBLIC_MAX_SESSION_SECONDS,
    DEFAULT_SESSION_CONFIG.maxSessionSeconds,
    60,
    604800
  );

  let warningSeconds = parsePositiveInt(
    env.NEXT_PUBLIC_SESSION_WARNING_SECONDS,
    DEFAULT_SESSION_CONFIG.warningSeconds,
    5,
    3600
  );

  if (warningSeconds >= idleLogoutSeconds) {
    warningSeconds = Math.max(5, Math.floor(idleLogoutSeconds / 4));
  }

  return {
    vaultAutoLockSeconds,
    idleLogoutSeconds,
    maxSessionSeconds,
    warningSeconds,
  };
}

export function getSessionConfig(): SessionTimeoutConfig {
  return parseSessionConfig({
    NEXT_PUBLIC_VAULT_AUTOLOCK_SECONDS:
      process.env.NEXT_PUBLIC_VAULT_AUTOLOCK_SECONDS,
    NEXT_PUBLIC_IDLE_LOGOUT_SECONDS:
      process.env.NEXT_PUBLIC_IDLE_LOGOUT_SECONDS,
    NEXT_PUBLIC_MAX_SESSION_SECONDS:
      process.env.NEXT_PUBLIC_MAX_SESSION_SECONDS,
    NEXT_PUBLIC_SESSION_WARNING_SECONDS:
      process.env.NEXT_PUBLIC_SESSION_WARNING_SECONDS,
  });
}

export interface SessionClockInput {
  now: number;
  sessionStartTs: number;
  lastActivityTs: number;
  vaultLastActivityTs: number;
  vaultUnlocked: boolean;
  config: SessionTimeoutConfig;
}

export interface SessionClockEvaluation {
  shouldForceLogout: boolean;
  logoutReason: "idle" | "max-session" | null;
  shouldLockVault: boolean;
  showWarning: boolean;
  warningRemainingSeconds: number;
  idleRemainingSeconds: number;
  maxSessionRemainingSeconds: number;
  vaultRemainingSeconds: number;
}

export function evaluateSessionClock(
  input: SessionClockInput
): SessionClockEvaluation {
  const idleElapsedMs = Math.max(0, input.now - input.lastActivityTs);
  const maxElapsedMs = Math.max(0, input.now - input.sessionStartTs);
  const vaultElapsedMs = Math.max(0, input.now - input.vaultLastActivityTs);

  const idleLogoutMs = input.config.idleLogoutSeconds * 1000;
  const maxSessionMs = input.config.maxSessionSeconds * 1000;
  const vaultAutoLockMs = input.config.vaultAutoLockSeconds * 1000;
  const warningMs = input.config.warningSeconds * 1000;

  const maxSessionRemainingSeconds = Math.max(
    0,
    Math.ceil((maxSessionMs - maxElapsedMs) / 1000)
  );
  const idleRemainingSeconds = Math.max(
    0,
    Math.ceil((idleLogoutMs - idleElapsedMs) / 1000)
  );
  const vaultRemainingSeconds = input.vaultUnlocked
    ? Math.max(0, Math.ceil((vaultAutoLockMs - vaultElapsedMs) / 1000))
    : 0;

  if (maxElapsedMs >= maxSessionMs) {
    return {
      shouldForceLogout: true,
      logoutReason: "max-session",
      shouldLockVault: input.vaultUnlocked,
      showWarning: false,
      warningRemainingSeconds: 0,
      idleRemainingSeconds,
      maxSessionRemainingSeconds: 0,
      vaultRemainingSeconds: 0,
    };
  }

  if (idleElapsedMs >= idleLogoutMs) {
    return {
      shouldForceLogout: true,
      logoutReason: "idle",
      shouldLockVault: input.vaultUnlocked,
      showWarning: false,
      warningRemainingSeconds: 0,
      idleRemainingSeconds: 0,
      maxSessionRemainingSeconds,
      vaultRemainingSeconds: 0,
    };
  }

  const shouldLockVault =
    input.vaultUnlocked && vaultElapsedMs >= vaultAutoLockMs;

  const idleRemainingMs = idleLogoutMs - idleElapsedMs;
  const showWarning = idleRemainingMs <= warningMs;
  const warningRemainingSeconds = showWarning
    ? Math.min(idleRemainingSeconds, maxSessionRemainingSeconds)
    : 0;

  return {
    shouldForceLogout: false,
    logoutReason: null,
    shouldLockVault,
    showWarning,
    warningRemainingSeconds,
    idleRemainingSeconds,
    maxSessionRemainingSeconds,
    vaultRemainingSeconds: shouldLockVault ? 0 : vaultRemainingSeconds,
  };
}

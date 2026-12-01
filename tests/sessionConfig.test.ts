import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_SESSION_CONFIG,
  evaluateSessionClock,
  parseSessionConfig,
} from "../src/lib/sessionConfig.ts";

test("parseSessionConfig reads valid environment variables", () => {
  const cfg = parseSessionConfig({
    NEXT_PUBLIC_VAULT_AUTOLOCK_SECONDS: "60",
    NEXT_PUBLIC_IDLE_LOGOUT_SECONDS: "120",
    NEXT_PUBLIC_MAX_SESSION_SECONDS: "900",
    NEXT_PUBLIC_SESSION_WARNING_SECONDS: "15",
  });

  assert.deepEqual(cfg, {
    vaultAutoLockSeconds: 60,
    idleLogoutSeconds: 120,
    maxSessionSeconds: 900,
    warningSeconds: 15,
  });
});

test("parseSessionConfig falls back safely on invalid or negative values", () => {
  const cfg = parseSessionConfig({
    NEXT_PUBLIC_VAULT_AUTOLOCK_SECONDS: "-5",
    NEXT_PUBLIC_IDLE_LOGOUT_SECONDS: "abc",
    NEXT_PUBLIC_MAX_SESSION_SECONDS: "0",
    NEXT_PUBLIC_SESSION_WARNING_SECONDS: "999",
  });

  assert.equal(cfg.vaultAutoLockSeconds, DEFAULT_SESSION_CONFIG.vaultAutoLockSeconds);
  assert.equal(cfg.idleLogoutSeconds, DEFAULT_SESSION_CONFIG.idleLogoutSeconds);
  assert.equal(cfg.maxSessionSeconds, DEFAULT_SESSION_CONFIG.maxSessionSeconds);
  assert.ok(cfg.warningSeconds < cfg.idleLogoutSeconds);
});

test("evaluateSessionClock auto-locks vault at 60s inactivity without logging out", () => {
  const start = 1_000_000;
  const result = evaluateSessionClock({
    now: start + 61_000,
    sessionStartTs: start,
    lastActivityTs: start + 61_000 - 61_000,
    vaultLastActivityTs: start,
    vaultUnlocked: true,
    config: DEFAULT_SESSION_CONFIG,
  });

  assert.equal(result.shouldLockVault, true);
  assert.equal(result.shouldForceLogout, false);
  assert.equal(result.showWarning, false);
});

test("evaluateSessionClock shows 15s countdown warning before idle logout", () => {
  const start = 1_000_000;
  const result = evaluateSessionClock({
    now: start + 108_000,
    sessionStartTs: start,
    lastActivityTs: start,
    vaultLastActivityTs: start,
    vaultUnlocked: false,
    config: DEFAULT_SESSION_CONFIG,
  });

  assert.equal(result.shouldForceLogout, false);
  assert.equal(result.showWarning, true);
  assert.equal(result.warningRemainingSeconds, 12);
});

test("evaluateSessionClock forces idle logout at 120s inactivity (wall-clock resume)", () => {
  const start = 1_000_000;
  const result = evaluateSessionClock({
    now: start + 125_000,
    sessionStartTs: start,
    lastActivityTs: start,
    vaultLastActivityTs: start,
    vaultUnlocked: true,
    config: DEFAULT_SESSION_CONFIG,
  });

  assert.equal(result.shouldForceLogout, true);
  assert.equal(result.logoutReason, "idle");
  assert.equal(result.shouldLockVault, true);
});

test("evaluateSessionClock enforces absolute max session even when user stays active", () => {
  const start = 1_000_000;
  // User interacted 5 seconds ago, but total session age is 901 seconds
  const now = start + 901_000;
  const result = evaluateSessionClock({
    now,
    sessionStartTs: start,
    lastActivityTs: now - 5_000,
    vaultLastActivityTs: now - 5_000,
    vaultUnlocked: true,
    config: DEFAULT_SESSION_CONFIG,
  });

  assert.equal(result.shouldForceLogout, true);
  assert.equal(result.logoutReason, "max-session");
  assert.equal(result.shouldLockVault, true);
});

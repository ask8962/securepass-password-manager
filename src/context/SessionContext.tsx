"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useVault } from "@/context/VaultContext";
import {
  SessionTimeoutConfig,
  evaluateSessionClock,
  getSessionConfig,
} from "@/lib/sessionConfig";

interface SessionContextType {
  config: SessionTimeoutConfig;
  idleRemainingSeconds: number;
  maxSessionRemainingSeconds: number;
  vaultRemainingSeconds: number;
  showWarning: boolean;
  warningRemainingSeconds: number;
  staySignedIn: () => void;
  logoutNow: () => Promise<void>;
}

const SessionContext = createContext<SessionContextType>({
  config: getSessionConfig(),
  idleRemainingSeconds: 120,
  maxSessionRemainingSeconds: 900,
  vaultRemainingSeconds: 0,
  showWarning: false,
  warningRemainingSeconds: 0,
  staySignedIn: () => {},
  logoutNow: async () => {},
});

const START_KEY_PREFIX = "securepass:session:start:";
const ACTIVITY_KEY_PREFIX = "securepass:session:activity:";
const LOGOUT_BROADCAST_KEY = "securepass:session:logout";

function readTimestamp(key: string): number | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  } catch {
    return null;
  }
}

function writeTimestamp(key: string, ts: number) {
  try {
    window.localStorage.setItem(key, String(ts));
  } catch {
    // Ignore storage quota or private browsing errors
  }
}

function removeTimestamp(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, logout, registerAccountCleanup } = useAuth();
  const { status: vaultStatus, lockVault } = useVault();

  const config = useMemo(() => getSessionConfig(), []);
  const [idleRemainingSeconds, setIdleRemainingSeconds] = useState(
    config.idleLogoutSeconds
  );
  const [maxSessionRemainingSeconds, setMaxSessionRemainingSeconds] = useState(
    config.maxSessionSeconds
  );
  const [vaultRemainingSeconds, setVaultRemainingSeconds] = useState(0);
  const [showWarning, setShowWarning] = useState(false);
  const [warningRemainingSeconds, setWarningRemainingSeconds] = useState(0);

  const sessionStartRef = useRef<number>(0);
  const lastActivityRef = useRef<number>(0);
  const vaultActivityRef = useRef<number>(0);
  const lastActivityWriteRef = useRef<number>(0);
  const loggingOutRef = useRef<boolean>(false);
  const showWarningRef = useRef<boolean>(false);

  const clearSessionStorageForUid = useCallback((uid: string) => {
    removeTimestamp(`${START_KEY_PREFIX}${uid}`);
    removeTimestamp(`${ACTIVITY_KEY_PREFIX}${uid}`);
  }, []);

  const performForcedLogout = useCallback(
    async (reason: "idle" | "max-session" | "signed-out") => {
      if (loggingOutRef.current) return;
      loggingOutRef.current = true;
      showWarningRef.current = false;
      setShowWarning(false);

      const currentUid = user?.uid;
      lockVault();
      if (currentUid) {
        clearSessionStorageForUid(currentUid);
        writeTimestamp(LOGOUT_BROADCAST_KEY, Date.now());
      }

      try {
        await logout();
      } finally {
        loggingOutRef.current = false;
        router.replace(`/login?reason=${reason}`);
      }
    },
    [user?.uid, lockVault, clearSessionStorageForUid, logout, router]
  );

  // Sync vault activity timestamp whenever vault unlocks
  useEffect(() => {
    if (vaultStatus === "unlocked") {
      vaultActivityRef.current = Date.now();
    }
  }, [vaultStatus]);

  // Clear timers when account signs out or switches
  useEffect(() => {
    return registerAccountCleanup(() => {
      showWarningRef.current = false;
      setShowWarning(false);
      setVaultRemainingSeconds(0);
      sessionStartRef.current = 0;
      lastActivityRef.current = 0;
      vaultActivityRef.current = 0;
    });
  }, [registerAccountCleanup]);

  // Initialize and enforce wall-clock timers for authenticated user
  useEffect(() => {
    if (!user) {
      showWarningRef.current = false;
      return;
    }

    const uid = user.uid;
    const startKey = `${START_KEY_PREFIX}${uid}`;
    const activityKey = `${ACTIVITY_KEY_PREFIX}${uid}`;
    const now = Date.now();

    const storedStart = readTimestamp(startKey);
    const storedActivity = readTimestamp(activityKey);

    // Check if an existing persisted browser session already expired while tab was closed
    if (storedStart && storedActivity) {
      const preCheck = evaluateSessionClock({
        now,
        sessionStartTs: storedStart,
        lastActivityTs: storedActivity,
        vaultLastActivityTs: now,
        vaultUnlocked: false,
        config,
      });

      // Only enforce if user previously logged in and Firebase session stayed open past expiry
      // Note: if Firebase signInTime is newer than storedStart, treat as a fresh login!
      const lastSignInMs = user.metadata.lastSignInTime
        ? Date.parse(user.metadata.lastSignInTime)
        : 0;
      const isFreshLogin = Number.isFinite(lastSignInMs) && lastSignInMs > storedStart + 2000;

      if (!isFreshLogin && preCheck.shouldForceLogout && preCheck.logoutReason) {
        void performForcedLogout(preCheck.logoutReason);
        return;
      }

      if (isFreshLogin) {
        sessionStartRef.current = now;
        lastActivityRef.current = now;
        writeTimestamp(startKey, now);
        writeTimestamp(activityKey, now);
      } else {
        sessionStartRef.current = storedStart;
        lastActivityRef.current = storedActivity;
      }
    } else {
      sessionStartRef.current = now;
      lastActivityRef.current = now;
      writeTimestamp(startKey, now);
      writeTimestamp(activityKey, now);
    }

    vaultActivityRef.current = now;

    function evaluateNow() {
      const currentNow = Date.now();
      const syncedActivity = readTimestamp(activityKey);
      if (syncedActivity && syncedActivity > lastActivityRef.current) {
        lastActivityRef.current = syncedActivity;
        vaultActivityRef.current = Math.max(
          vaultActivityRef.current,
          syncedActivity
        );
      }

      const evaluation = evaluateSessionClock({
        now: currentNow,
        sessionStartTs: sessionStartRef.current,
        lastActivityTs: lastActivityRef.current,
        vaultLastActivityTs: vaultActivityRef.current,
        vaultUnlocked: vaultStatus === "unlocked",
        config,
      });

      if (evaluation.shouldForceLogout && evaluation.logoutReason) {
        void performForcedLogout(evaluation.logoutReason);
        return;
      }

      if (evaluation.shouldLockVault) {
        lockVault();
      }

      showWarningRef.current = evaluation.showWarning;
      setShowWarning(evaluation.showWarning);
      setWarningRemainingSeconds(evaluation.warningRemainingSeconds);
      setIdleRemainingSeconds(evaluation.idleRemainingSeconds);
      setMaxSessionRemainingSeconds(evaluation.maxSessionRemainingSeconds);
      setVaultRemainingSeconds(evaluation.vaultRemainingSeconds);
    }

    function recordActivity() {
      // Once warning modal is open, require explicit "Stay Signed In" click
      if (showWarningRef.current) return;

      const currentNow = Date.now();
      if (currentNow - lastActivityWriteRef.current < 1000) {
        return;
      }

      lastActivityWriteRef.current = currentNow;
      lastActivityRef.current = currentNow;
      vaultActivityRef.current = currentNow;
      writeTimestamp(activityKey, currentNow);
    }

    function handleVisibilityOrFocus() {
      if (document.visibilityState === "visible") {
        evaluateNow();
      }
    }

    function handleStorageEvent(event: StorageEvent) {
      if (event.key === LOGOUT_BROADCAST_KEY && event.newValue) {
        lockVault();
        void logout().then(() => {
          router.replace("/login?reason=signed-out");
        });
        return;
      }
      if (event.key === activityKey && event.newValue) {
        const parsed = Number.parseInt(event.newValue, 10);
        if (Number.isFinite(parsed) && parsed > lastActivityRef.current) {
          lastActivityRef.current = parsed;
          vaultActivityRef.current = parsed;
          showWarningRef.current = false;
          setShowWarning(false);
        }
      }
    }

    evaluateNow();

    const intervalId = window.setInterval(evaluateNow, 1000);
    const events: Array<keyof WindowEventMap> = [
      "pointerdown",
      "keydown",
      "mousemove",
      "scroll",
      "touchstart",
    ];
    events.forEach((evt) =>
      window.addEventListener(evt, recordActivity, { passive: true })
    );
    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("focus", handleVisibilityOrFocus);
    window.addEventListener("storage", handleStorageEvent);

    return () => {
      window.clearInterval(intervalId);
      events.forEach((evt) => window.removeEventListener(evt, recordActivity));
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("focus", handleVisibilityOrFocus);
      window.removeEventListener("storage", handleStorageEvent);
    };
  }, [user, vaultStatus, config, lockVault, logout, performForcedLogout, router]);

  const staySignedIn = useCallback(() => {
    if (!user) return;
    const now = Date.now();
    // Reset idle inactivity only; never modify sessionStartRef (absolute limit stays enforced)
    lastActivityRef.current = now;
    vaultActivityRef.current = now;
    lastActivityWriteRef.current = now;
    showWarningRef.current = false;
    setShowWarning(false);
    writeTimestamp(`${ACTIVITY_KEY_PREFIX}${user.uid}`, now);
  }, [user]);

  const logoutNow = useCallback(async () => {
    await performForcedLogout("signed-out");
  }, [performForcedLogout]);

  const effectiveShowWarning = Boolean(user) && showWarning;
  const effectiveVaultRemaining =
    user && vaultStatus === "unlocked" ? vaultRemainingSeconds : 0;

  return (
    <SessionContext.Provider
      value={{
        config,
        idleRemainingSeconds,
        maxSessionRemainingSeconds,
        vaultRemainingSeconds: effectiveVaultRemaining,
        showWarning: effectiveShowWarning,
        warningRemainingSeconds,
        staySignedIn,
        logoutNow,
      }}
    >
      {children}
    </SessionContext.Provider>
  );
}

export function useSession() {
  return useContext(SessionContext);
}

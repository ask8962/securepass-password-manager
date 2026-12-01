"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  GoogleAuthProvider,
  User,
  linkWithPopup,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithPopup,
  signOut as fbSignOut,
} from "firebase/auth";
import { auth, isFirebaseConfigured } from "@/lib/firebase";
import { FIREBASE_NOT_CONFIGURED_MESSAGE } from "@/lib/authValidation";

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isConfigured: boolean;
  signInWithGoogle: () => Promise<void>;
  linkGoogleAccount: () => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  sendVerificationEmail: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  registerAccountCleanup: (listener: () => void) => () => void;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  isConfigured: false,
  signInWithGoogle: async () => {},
  linkGoogleAccount: async () => {},
  logout: async () => {},
  refreshUser: async () => {},
  sendVerificationEmail: async () => {},
  sendPasswordReset: async () => {},
  registerAccountCleanup: () => () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [configured] = useState<boolean>(() => isFirebaseConfigured());
  const [loading, setLoading] = useState<boolean>(() => isFirebaseConfigured());
  const [, setProfileVersion] = useState(0);

  const previousUidRef = useRef<string | null>(null);
  const cleanupListenersRef = useRef<Set<() => void>>(new Set());

  const runCleanupListeners = useCallback(() => {
    cleanupListenersRef.current.forEach((listener) => {
      try {
        listener();
      } catch (err) {
        console.error("Account cleanup listener error:", err);
      }
    });
  }, []);

  const registerAccountCleanup = useCallback((listener: () => void) => {
    cleanupListenersRef.current.add(listener);
    return () => {
      cleanupListenersRef.current.delete(listener);
    };
  }, []);

  useEffect(() => {
    if (!auth) {
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      const nextUid = currentUser?.uid ?? null;
      if (previousUidRef.current !== null && previousUidRef.current !== nextUid) {
        runCleanupListeners();
      }
      previousUidRef.current = nextUid;
      setUser(currentUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [runCleanupListeners]);

  const signInWithGoogle = useCallback(async () => {
    if (!isFirebaseConfigured() || !auth) {
      throw new Error(FIREBASE_NOT_CONFIGURED_MESSAGE);
    }
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    await signInWithPopup(auth, provider);
  }, []);

  const linkGoogleAccount = useCallback(async () => {
    if (!auth?.currentUser) {
      throw new Error("You must be signed in before linking a Google account.");
    }
    if (!auth.currentUser.emailVerified) {
      throw new Error(
        "Verify your email address first before linking Google Sign-In to this account."
      );
    }
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: "select_account" });
    await linkWithPopup(auth.currentUser, provider);
    await auth.currentUser.reload();
    setUser(auth.currentUser);
    setProfileVersion((v) => v + 1);
  }, []);

  const logout = useCallback(async () => {
    runCleanupListeners();
    if (auth) {
      await fbSignOut(auth);
      previousUidRef.current = null;
      setUser(null);
    }
  }, [runCleanupListeners]);

  const refreshUser = useCallback(async () => {
    if (auth?.currentUser) {
      await auth.currentUser.reload();
      setUser(auth.currentUser);
      setProfileVersion((v) => v + 1);
    }
  }, []);

  const sendVerificationEmail = useCallback(async () => {
    if (!auth?.currentUser) {
      throw new Error("You must be signed in to send a verification email.");
    }
    await sendEmailVerification(auth.currentUser);
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    if (!auth) {
      throw new Error("Firebase Authentication is not configured.");
    }
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isConfigured: configured,
        signInWithGoogle,
        linkGoogleAccount,
        logout,
        refreshUser,
        sendVerificationEmail,
        sendPasswordReset,
        registerAccountCleanup,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

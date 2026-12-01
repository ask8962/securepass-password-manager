"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ElementType, ReactNode } from "react";
import {
  ShieldCheck,
  LayoutDashboard,
  Lock,
  Unlock,
  KeyRound,
  Shield,
  Settings,
  FlaskConical,
  LogOut,
  Menu,
  X,
  AlertCircle,
  Mail,
  RefreshCw,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useVault } from "@/context/VaultContext";
import { useSession } from "@/context/SessionContext";
import { getFirebaseAuthErrorMessage } from "@/lib/authValidation";

interface NavItem {
  href: string;
  label: string;
  icon: ElementType;
  exact?: boolean;
}

const PRIMARY_NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/vault", label: "My Passwords", icon: Lock },
  { href: "/generator", label: "Password Generator", icon: KeyRound },
  { href: "/dashboard/security", label: "Security Center", icon: Shield },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

const SECONDARY_NAV_ITEMS: NavItem[] = [
  { href: "/dashboard/crypto-demo", label: "Encryption Lab", icon: FlaskConical },
];

interface DashboardShellProps {
  title: string;
  subtitle?: string;
  headerActions?: ReactNode;
  children: ReactNode;
}

/**
 * Shared minimal shell for authenticated SecurePass dashboard pages.
 * Handles route protection, responsive sidebar drawer, and consistent layout.
 */
export default function DashboardShell({
  title,
  subtitle,
  headerActions,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, isConfigured, refreshUser, sendVerificationEmail } =
    useAuth();
  const { status: vaultStatus, lockVault } = useVault();
  const { logoutNow } = useSession();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [verifyNotice, setVerifyNotice] = useState<string | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [isSendingVerify, setIsSendingVerify] = useState(false);
  const [isRefreshingVerify, setIsRefreshingVerify] = useState(false);

  useEffect(() => {
    if (!loading && isConfigured && !user) {
      router.replace("/login");
    }
  }, [user, loading, isConfigured, router]);

  useEffect(() => {
    if (!sidebarOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setSidebarOpen(false);
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [sidebarOpen]);

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logoutNow();
    } finally {
      setIsLoggingOut(false);
    }
  }

  async function handleSendVerification() {
    setVerifyNotice(null);
    setVerifyError(null);
    setIsSendingVerify(true);
    try {
      await sendVerificationEmail();
      setVerifyNotice(
        "Verification email sent. Check your inbox and click Refresh status once verified."
      );
    } catch (err: unknown) {
      setVerifyError(
        getFirebaseAuthErrorMessage(
          err,
          "Unable to send verification email right now."
        )
      );
    } finally {
      setIsSendingVerify(false);
    }
  }

  async function handleRefreshVerification() {
    setVerifyNotice(null);
    setVerifyError(null);
    setIsRefreshingVerify(true);
    try {
      await refreshUser();
    } catch (err: unknown) {
      setVerifyError(
        getFirebaseAuthErrorMessage(
          err,
          "Unable to refresh verification status."
        )
      );
    } finally {
      setIsRefreshingVerify(false);
    }
  }

  function isRouteActive(item: NavItem): boolean {
    if (item.exact) {
      return pathname === item.href;
    }
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted">
        Loading session...
      </div>
    );
  }

  if (isConfigured && !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted">
        Redirecting to sign in...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-neutral-900/30 md:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        aria-label="Dashboard navigation"
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-card-border bg-card-bg transition-transform duration-150 md:static md:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand */}
        <div className="flex h-16 items-center justify-between border-b border-card-border px-5">
          <Link
            href="/"
            className="flex items-center gap-2 font-semibold text-foreground"
          >
            <ShieldCheck className="h-5 w-5 text-accent" />
            <span className="text-sm tracking-tight">SecurePass</span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-md p-1 text-muted hover:text-foreground md:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-6 overflow-y-auto p-3">
          <div className="space-y-1">
            {PRIMARY_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = isRouteActive(item);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSidebarOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                    active
                      ? "bg-muted-light text-foreground"
                      : "text-muted hover:bg-muted-light hover:text-foreground"
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${active ? "text-accent" : "text-muted"}`}
                  />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="border-t border-card-border pt-3">
            <p className="px-3 pb-1.5 text-[10px] font-medium uppercase tracking-wider text-muted">
              Learning Tools
            </p>
            <div className="space-y-1">
              {SECONDARY_NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isRouteActive(item);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setSidebarOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
                      active
                        ? "bg-muted-light text-foreground"
                        : "text-muted hover:bg-muted-light hover:text-foreground"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 ${active ? "text-accent" : "text-muted"}`}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        </nav>

        {/* Session Footer */}
        <div className="border-t border-card-border p-3">
          <div className="mb-2 px-3 py-1">
            <p className="text-[10px] font-medium uppercase tracking-wider text-muted">
              Signed in as
            </p>
            <p className="truncate text-xs font-medium text-foreground">
              {user?.displayName || user?.email || "Not signed in"}
            </p>
            {user?.displayName && user?.email && (
              <p className="truncate text-[11px] text-muted">{user.email}</p>
            )}
          </div>

          {user ? (
            <button
              type="button"
              onClick={handleLogout}
              disabled={isLoggingOut}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>{isLoggingOut ? "Signing out..." : "Sign out"}</span>
            </button>
          ) : (
            <Link
              href="/login"
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-accent transition-colors hover:bg-muted-light"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Sign in with Firebase</span>
            </Link>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-4 border-b border-card-border bg-card-bg px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-md p-1.5 text-muted hover:text-foreground md:hidden"
              aria-label="Open navigation menu"
              aria-expanded={sidebarOpen}
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-semibold text-foreground">
                {title}
              </h1>
              {subtitle && (
                <p className="truncate text-xs text-muted">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            {headerActions}
            {vaultStatus === "unlocked" && (
              <button
                type="button"
                onClick={lockVault}
                className="inline-flex items-center gap-1.5 rounded-lg border border-card-border bg-white px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted-light"
                title="Lock Vault"
              >
                <Unlock className="h-3.5 w-3.5 text-emerald-600" />
                <span className="hidden sm:inline">Lock Vault</span>
              </button>
            )}
            <Link
              href="/generator"
              className="inline-flex items-center gap-1.5 rounded-lg border border-card-border bg-white px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted-light"
            >
              <KeyRound className="h-3.5 w-3.5 text-accent" />
              <span className="hidden sm:inline">Generator</span>
            </Link>
            {user && (
              <button
                type="button"
                onClick={handleLogout}
                disabled={isLoggingOut}
                className="inline-flex items-center gap-1.5 rounded-lg border border-card-border bg-white px-3 py-1.5 text-xs font-medium text-red-600 transition-colors hover:bg-red-50 disabled:opacity-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {isLoggingOut ? "Signing out..." : "Logout"}
                </span>
              </button>
            )}
          </div>
        </header>

        <main id="main-content" className="flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="mx-auto max-w-5xl space-y-6">
            {!isConfigured && (
              <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div className="space-y-1">
                  <strong className="block">
                    Firebase credentials are not configured yet.
                  </strong>
                  <p className="leading-relaxed text-amber-800">
                    Add your Firebase Web SDK keys to{" "}
                    <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
                      .env.local
                    </code>{" "}
                    using{" "}
                    <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
                      docs/FINAL-PROJECT-2026/06-firebase-and-database.md
                    </code>{" "}
                    to enable real user accounts and cloud vault storage.
                  </p>
                </div>
              </div>
            )}

            {user && !user.emailVerified && (
              <div className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-2.5">
                  <Mail className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                  <div>
                    <p className="font-medium">
                      Verify your email address ({user.email})
                    </p>
                    <p className="mt-0.5 text-amber-800">
                      Confirm your email so you can recover your login and meet MFA prerequisites.
                    </p>
                    {verifyNotice && (
                      <p className="mt-1 font-medium text-emerald-800">
                        {verifyNotice}
                      </p>
                    )}
                    {verifyError && (
                      <p className="mt-1 font-medium text-red-700">
                        {verifyError}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleSendVerification}
                    disabled={isSendingVerify}
                    className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 transition-colors hover:bg-amber-100 disabled:opacity-50"
                  >
                    {isSendingVerify ? "Sending..." : "Send verification email"}
                  </button>
                  <button
                    type="button"
                    onClick={handleRefreshVerification}
                    disabled={isRefreshingVerify}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 transition-colors hover:bg-amber-100 disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3 w-3 ${isRefreshingVerify ? "animate-spin" : ""}`}
                    />
                    <span>Refresh status</span>
                  </button>
                </div>
              </div>
            )}

            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

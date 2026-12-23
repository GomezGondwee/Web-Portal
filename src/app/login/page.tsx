"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type User,
} from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db, isFirebaseConfigured } from "@/lib/firebase";

async function verifyAdminAccess(user: User): Promise<boolean> {
  const tokenResult = await user.getIdTokenResult();
  if (tokenResult.claims.role === "admin") {
    return true;
  }

  if (db) {
    const profileSnap = await getDoc(doc(db, "users", user.uid));
    if (profileSnap.exists() && profileSnap.data()?.role === "admin") {
      return true;
    }
  }

  return false;
}

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [checkingSession, setCheckingSession] = useState(
    Boolean(auth && isFirebaseConfigured)
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!auth || !isFirebaseConfigured) {
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setCheckingSession(false);
        return;
      }

      try {
        const isAdmin = await verifyAdminAccess(user);
        if (isAdmin) {
          router.replace("/");
          return;
        }
        await signOut(auth);
        setError(
          "Access denied: this portal is restricted to administrators. Warehouse managers should use the Android mobile app."
        );
      } catch {
        // Ignore transient check errors and allow manual login
      } finally {
        setCheckingSession(false);
      }
    });

    return () => unsubscribe();
  }, [router]);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!isFirebaseConfigured || !auth) {
      setError("Firebase is not configured. Check .env.local and restart the server.");
      return;
    }

    setSubmitting(true);
    try {
      const credential = await signInWithEmailAndPassword(
        auth,
        email.trim().toLowerCase(),
        password
      );

      const isAdmin = await verifyAdminAccess(credential.user);
      if (!isAdmin) {
        await signOut(auth);
        setError(
          "Access denied: only administrator accounts can sign into the web portal."
        );
        return;
      }

      router.replace("/");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to sign in.";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fff8f8]">
        <div className="flex items-center gap-3 rounded-xl border border-red-100 bg-white px-5 py-3.5 text-sm text-zinc-600 shadow-2xs">
          <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-600" />
          Checking administrator session...
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#fff8f8] px-4 py-12 font-sans">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-red-100 bg-white shadow-sm">
        <div className="bg-red-600 px-6 py-6 text-white">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-sm font-bold text-red-600 shadow-xs">
              SP
            </span>
            <div>
              <h1 className="text-lg font-semibold tracking-tight">
                StockPulse Admin Portal
              </h1>
              <p className="text-xs text-red-100">
                Coca-Cola Warehouse &amp; Inventory Management
              </p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <h2 className="text-base font-semibold text-zinc-900">
              Administrator Sign In
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Sign in with your administrator email and password to manage warehouses, inventory, and mobile users.
            </p>
          </div>

          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-medium text-zinc-700"
            >
              Admin Email
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@stockpulse.io"
              className="mt-1 w-full rounded-lg border border-red-100 bg-red-50/30 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-red-400"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-medium text-zinc-700"
            >
              Password
            </label>
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="mt-1 w-full rounded-lg border border-red-100 bg-red-50/30 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-red-400"
            />
          </div>

          <div className="flex items-center justify-between">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-600">
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
                className="rounded border-red-200 text-red-600 focus:ring-red-500"
              />
              Show password
            </label>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}

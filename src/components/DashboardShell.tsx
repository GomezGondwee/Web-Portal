"use client";

import { Suspense, useState, type ReactNode } from "react";
import {
  PortalDataProvider,
  usePortalData,
  type FirestoreConnectionState,
} from "@/components/PortalDataProvider";
import { Sidebar } from "@/components/Sidebar";

function SidebarFallback() {
  return (
    <aside
      aria-hidden="true"
      className="hidden w-64 shrink-0 border-r border-red-100 bg-white lg:block"
    />
  );
}

const STATUS_BADGE: Record<
  FirestoreConnectionState,
  { label: string; dotClass: string; pillClass: string }
> = {
  live: {
    label: "Live Firestore",
    dotClass: "bg-emerald-500",
    pillClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  connecting: {
    label: "Connecting Firestore...",
    dotClass: "bg-orange-500",
    pillClass: "border-orange-200 bg-orange-50 text-orange-700",
  },
  empty: {
    label: "Sample Data (Firestore empty)",
    dotClass: "bg-orange-500",
    pillClass: "border-orange-200 bg-orange-50 text-orange-700",
  },
  unconfigured: {
    label: "Sample Data (.env.local needed)",
    dotClass: "bg-orange-500",
    pillClass: "border-orange-200 bg-orange-50 text-orange-700",
  },
  error: {
    label: "Firestore Error (Sample Fallback)",
    dotClass: "bg-red-600",
    pillClass: "border-red-200 bg-red-50 text-red-700",
  },
};

function DashboardLayoutFrame({ children }: { children: ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { connectionState, errorMessage } = usePortalData();
  const badge = STATUS_BADGE[connectionState];

  return (
    <div className="flex min-h-screen bg-[#fff8f8] font-sans text-zinc-900">
      <Suspense fallback={<SidebarFallback />}>
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      </Suspense>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-red-100 bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-lg border border-red-200 bg-white p-2 text-red-700 hover:bg-red-50 lg:hidden"
              aria-label="Open navigation menu"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth={2}
                className="h-5 w-5"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
                />
              </svg>
            </button>
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-red-600" aria-hidden="true" />
              <span className="text-sm font-medium text-zinc-700">
                Beverage Warehouse &amp; Inventory Analytics
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              title={errorMessage ?? badge.label}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${badge.pillClass}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${badge.dotClass}`} />
              {badge.label}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

/**
 * Shared dashboard shell providing live Firestore context, left-sided navigation, and main content frame.
 */
export function DashboardShell({ children }: { children: ReactNode }) {
  return (
    <PortalDataProvider>
      <DashboardLayoutFrame>{children}</DashboardLayoutFrame>
    </PortalDataProvider>
  );
}

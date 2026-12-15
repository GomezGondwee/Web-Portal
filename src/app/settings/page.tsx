"use client";

import { usePortalData } from "@/components/PortalDataProvider";
import { firebaseProjectId, isFirebaseConfigured } from "@/lib/firebase";

export default function SettingsPage() {
  const { connectionState, dataSource, errorMessage, warehouses, inventory, orders } =
    usePortalData();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Portal Settings
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Firebase subcollection sync status, inventory level thresholds, and Malawi Kwacha pricing tiers.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-red-100 bg-white p-6 shadow-2xs">
          <h2 className="text-base font-semibold text-zinc-900">
            Firestore Subcollection Sync
          </h2>
          <dl className="mt-3 space-y-2 text-sm text-zinc-600">
            <div className="flex justify-between gap-2">
              <dt>Config Loaded:</dt>
              <dd className="font-mono font-medium text-zinc-900">
                {isFirebaseConfigured ? "Yes" : "No (.env.local missing)"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Project ID:</dt>
              <dd className="font-mono text-xs text-zinc-800">
                {firebaseProjectId ?? "Not set"}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Active Source:</dt>
              <dd className="font-mono font-medium text-red-700">
                {dataSource === "firestore" ? "Live Firestore" : `Sample (${connectionState})`}
              </dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt>Loaded Records:</dt>
              <dd className="font-mono text-xs text-zinc-800">
                {warehouses.length} wh · {inventory.length} skus · {orders.length} orders
              </dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-zinc-500">
            Listening to <code className="font-mono text-red-700">warehouses</code> and{" "}
            <code className="font-mono text-red-700">collectionGroup</code> queries for{" "}
            <code className="font-mono text-red-700">inventory</code> &amp;{" "}
            <code className="font-mono text-red-700">orders</code>.
          </p>
          {errorMessage && (
            <p className="mt-2 rounded-lg border border-red-200 bg-red-50 p-2 text-xs text-red-700">
              {errorMessage}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-red-100 bg-white p-6 shadow-2xs">
          <h2 className="text-base font-semibold text-zinc-900">
            Inventory Level Indicators
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-zinc-600">
            <li className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              <span>
                <strong className="text-emerald-700">Green (Healthy):</strong> Above 100% of SKU reorder point.
              </span>
            </li>
            <li className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />
              <span>
                <strong className="text-orange-700">Orange (Low Stock):</strong> At or below reorder point.
              </span>
            </li>
            <li className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-red-600" />
              <span>
                <strong className="text-red-700">Red (Critical):</strong> At or below 60% of reorder point.
              </span>
            </li>
          </ul>
        </div>

        <div className="rounded-xl border border-red-100 bg-white p-6 shadow-2xs">
          <h2 className="text-base font-semibold text-zinc-900">
            Standard Pricing (MWK)
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-zinc-600">
            <li>
              <strong className="text-zinc-900">Coke, Fantas &amp; Sprite:</strong>{" "}
              <span className="font-mono text-red-700">K19,350</span> (Glass) ·{" "}
              <span className="font-mono text-red-700">K13,600</span> (Plastic)
            </li>
            <li>
              <strong className="text-zinc-900">Cocopina, Cherryplum &amp; Ginger:</strong>{" "}
              <span className="font-mono text-red-700">K17,250</span> (Glass) ·{" "}
              <span className="font-mono text-red-700">K11,600</span> (Plastic)
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}

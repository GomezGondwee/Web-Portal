"use client";

import Link from "next/link";
import { usePortalData } from "@/components/PortalDataProvider";
import { formatCurrency, getWarehouseInventoryTotals } from "@/lib/inventory-data";

export default function WarehousesPage() {
  const { warehouses, inventory, summary } = usePortalData();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Warehouses
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            {summary.activeWarehouses} of {summary.totalWarehouses} warehouses active · Each stocks Coca-Cola products in Glass &amp; Plastic casing ({summary.utilizationPercent}% network capacity used).
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {warehouses.map((wh) => {
          const totals = getWarehouseInventoryTotals(wh.id, inventory);
          const fillPct =
            wh.capacityCases > 0
              ? Math.min(100, Math.round((totals.totalCases / wh.capacityCases) * 100))
              : 0;
          const barColor =
            totals.criticalSkus > 0
              ? "bg-red-600"
              : totals.alertSkus > 0
                ? "bg-orange-500"
                : "bg-emerald-500";

          return (
            <div
              key={wh.id}
              className="rounded-xl border border-red-100 bg-white p-6 shadow-2xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-xs font-semibold text-red-600">
                    {wh.code}
                  </span>
                  <h2 className="text-lg font-semibold text-zinc-900">{wh.name}</h2>
                  <p className="text-xs text-zinc-500">{wh.region}</p>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                    wh.status === "Active"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-orange-200 bg-orange-50 text-orange-700"
                  }`}
                >
                  {wh.status}
                </span>
              </div>

              <div className="mt-5 space-y-2">
                <div className="flex justify-between text-xs text-zinc-500">
                  <span>Inventory Level</span>
                  <span className="font-mono text-zinc-900">
                    {totals.totalCases.toLocaleString("en-US")} /{" "}
                    {wh.capacityCases.toLocaleString("en-US")} cases ({fillPct}%)
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-red-50">
                  <div
                    className={`h-full rounded-full ${barColor}`}
                    style={{ width: `${fillPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>Glass: {totals.glassCases.toLocaleString("en-US")} cases</span>
                  <span>Plastic: {totals.plasticCases.toLocaleString("en-US")} cases</span>
                </div>
              </div>

              <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-red-100 pt-4 text-xs">
                <div>
                  <dt className="text-zinc-500">Product Lines</dt>
                  <dd className="mt-0.5 font-mono text-sm font-semibold text-zinc-900">
                    {totals.skuCount} SKUs
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Monthly Orders</dt>
                  <dd className="mt-0.5 font-mono text-sm font-semibold text-zinc-900">
                    {wh.monthlyOrders.toLocaleString("en-US")}
                  </dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Revenue</dt>
                  <dd className="mt-0.5 font-mono text-sm font-semibold text-red-700">
                    {formatCurrency(wh.monthlyRevenue)}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex items-center justify-between border-t border-red-100 pt-3 text-xs">
                <span
                  className={`inline-flex items-center gap-1.5 font-medium ${
                    totals.criticalSkus > 0
                      ? "text-red-700"
                      : totals.alertSkus > 0
                        ? "text-orange-700"
                        : "text-emerald-700"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      totals.criticalSkus > 0
                        ? "bg-red-600"
                        : totals.alertSkus > 0
                          ? "bg-orange-500"
                          : "bg-emerald-500"
                    }`}
                  />
                  {totals.alertSkus > 0
                    ? `${totals.alertSkus} inventory alert${totals.alertSkus > 1 ? "s" : ""}`
                    : "All stock levels healthy"}
                </span>
                <Link
                  href="/inventory"
                  className="font-semibold text-red-600 hover:underline"
                >
                  View stock →
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

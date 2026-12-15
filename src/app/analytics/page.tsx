"use client";

import { usePortalData } from "@/components/PortalDataProvider";
import { formatCurrency } from "@/lib/inventory-data";

export default function AnalyticsPage() {
  const { warehouses, inventory, summary } = usePortalData();
  const maxRevenue = Math.max(1, ...warehouses.map((w) => w.monthlyRevenue));

  const glassSold = inventory
    .filter((i) => i.casing === "Glass")
    .reduce((sum, i) => sum + i.casesSold30d, 0);
  const plasticSold = inventory
    .filter((i) => i.casing === "Plastic")
    .reduce((sum, i) => sum + i.casesSold30d, 0);
  const totalSold = glassSold + plasticSold;
  const glassShare = totalSold > 0 ? Math.round((glassSold / totalSold) * 100) : 0;
  const plasticShare = totalSold > 0 ? 100 - glassShare : 0;
  const avgOrder =
    summary.totalOrders > 0
      ? Math.round(summary.totalRevenue / summary.totalOrders)
      : 0;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
          Beverage &amp; Warehouse Analytics
        </h1>
        <p className="mt-1 text-sm text-zinc-600">
          Revenue, order throughput, Glass vs Plastic casing demand, and quick-moving Coca-Cola SKUs.
        </p>
      </div>

      <section aria-label="Analytics summary" className="grid gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-red-100 bg-white p-5 shadow-2xs">
          <p className="text-xs font-medium uppercase text-zinc-500">
            Total Revenue (MWK)
          </p>
          <p className="mt-2 text-2xl font-semibold text-red-600">
            {formatCurrency(summary.totalRevenue)}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            Avg {formatCurrency(avgOrder)} per order
          </p>
        </div>

        <div className="rounded-xl border border-red-100 bg-white p-5 shadow-2xs">
          <p className="text-xs font-medium uppercase text-zinc-500">
            Active Warehouses
          </p>
          <p className="mt-2 text-2xl font-semibold text-emerald-700">
            {summary.activeWarehouses} / {summary.totalWarehouses}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {summary.utilizationPercent}% case capacity utilized
          </p>
        </div>

        <div className="rounded-xl border border-red-100 bg-white p-5 shadow-2xs">
          <p className="text-xs font-medium uppercase text-zinc-500">
            Glass Casing (30d)
          </p>
          <p className="mt-2 text-2xl font-semibold text-zinc-900">
            {glassSold.toLocaleString("en-US")} cases
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {glassShare}% of total case volume
          </p>
        </div>

        <div className="rounded-xl border border-red-100 bg-white p-5 shadow-2xs">
          <p className="text-xs font-medium uppercase text-zinc-500">
            Plastic Casing (30d)
          </p>
          <p className="mt-2 text-2xl font-semibold text-zinc-900">
            {plasticSold.toLocaleString("en-US")} cases
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {plasticShare}% of total case volume
          </p>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-red-100 bg-white p-6 shadow-2xs">
          <h2 className="text-base font-semibold text-zinc-900">
            Revenue &amp; Orders by Warehouse
          </h2>
          <ul className="mt-5 space-y-4">
            {warehouses.map((wh) => {
              const barPct = Math.round((wh.monthlyRevenue / maxRevenue) * 100);
              return (
                <li key={wh.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-zinc-900">{wh.name}</span>
                    <span className="font-mono text-xs text-zinc-600">
                      <span className="font-semibold text-red-600">
                        {formatCurrency(wh.monthlyRevenue)}
                      </span>{" "}
                      · {wh.monthlyOrders.toLocaleString("en-US")} orders
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-red-50">
                    <div
                      className="h-full rounded-full bg-red-600"
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="rounded-xl border border-red-100 bg-white p-6 shadow-2xs">
          <h2 className="text-base font-semibold text-zinc-900">
            Top Moving Product &amp; Casing Lines (30d)
          </h2>
          <ul className="mt-5 divide-y divide-red-50">
            {summary.aggregatedProducts.slice(0, 8).map((item) => (
              <li
                key={`${item.productName}-${item.casing}`}
                className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-medium text-zinc-900">
                      {item.productName}
                    </p>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                        item.casing === "Glass"
                          ? "border-red-200 bg-red-50 text-red-700"
                          : "border-zinc-200 bg-zinc-50 text-zinc-700"
                      }`}
                    >
                      {item.casing}
                    </span>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                        item.lowStockWarehouses > 0
                          ? "border-orange-200 bg-orange-50 text-orange-700"
                          : "border-emerald-200 bg-emerald-50 text-emerald-700"
                      }`}
                    >
                      {item.lowStockWarehouses > 0
                        ? `${item.lowStockWarehouses} wh low`
                        : "Healthy"}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500">
                    {formatCurrency(item.casePrice)}/case ·{" "}
                    {item.totalCasesOnHand.toLocaleString("en-US")} cases in network ·{" "}
                    {item.velocity} mover
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="font-mono text-sm font-semibold text-zinc-900">
                    {item.totalSold30d.toLocaleString("en-US")} cases
                  </p>
                  <p className="font-mono text-xs text-red-600">
                    {formatCurrency(item.estimatedRevenue30d)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}

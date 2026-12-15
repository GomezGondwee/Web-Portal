"use client";

import Link from "next/link";
import { usePortalData } from "@/components/PortalDataProvider";
import {
  formatCurrency,
  getWarehouseById,
  getWarehouseInventoryTotals,
} from "@/lib/inventory-data";

export default function OverviewPage() {
  const { warehouses, inventory, orders, summary } = usePortalData();
  const topQuickMovers = summary.quickMovingProducts.slice(0, 6);

  const kpis = [
    {
      label: "Total Active Warehouses",
      value: `${summary.activeWarehouses} / ${summary.totalWarehouses}`,
      detail: `${summary.totalCasesOnHand.toLocaleString("en-US")} cases (${summary.utilizationPercent}% capacity)`,
      accent: "green" as const,
    },
    {
      label: "Total Orders",
      value: summary.totalOrders.toLocaleString("en-US"),
      detail: "Monthly Coca-Cola beverage dispatches",
      accent: "red" as const,
    },
    {
      label: "Total Revenue",
      value: formatCurrency(summary.totalRevenue),
      detail: "30-day Glass & Plastic sales (MWK)",
      accent: "red" as const,
    },
    {
      label: "Quick-Moving Products",
      value: `${summary.quickMovingProducts.length} SKUs`,
      detail: `${summary.lowStockCount} stock lines below reorder level`,
      accent: summary.lowStockCount > 0 ? ("orange" as const) : ("green" as const),
    },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Coca-Cola Warehouse Overview
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Tracking 8 Coca-Cola beverage lines in Glass and Plastic casings across all warehouses.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-red-100 bg-white px-3 py-1.5 text-xs text-zinc-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Healthy
            </span>
            <span className="text-zinc-300">·</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-orange-500" />
              Low Stock
            </span>
            <span className="text-zinc-300">·</span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-red-600" />
              Critical
            </span>
          </div>

          <Link
            href="/inventory"
            className="inline-flex items-center rounded-lg bg-red-600 px-3.5 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-red-700"
          >
            Inspect Inventory
          </Link>
        </div>
      </div>

      <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-red-100 bg-white p-5 shadow-2xs"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-zinc-500">{kpi.label}</p>
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  kpi.accent === "green"
                    ? "bg-emerald-500"
                    : kpi.accent === "orange"
                      ? "bg-orange-500"
                      : "bg-red-600"
                }`}
                aria-hidden="true"
              />
            </div>
            <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900">
              {kpi.value}
            </p>
            <p className="mt-1 text-xs text-zinc-500">{kpi.detail}</p>
          </div>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-label="Warehouse inventory levels"
          className="rounded-xl border border-red-100 bg-white shadow-2xs"
        >
          <div className="flex items-center justify-between border-b border-red-100 px-6 py-4">
            <h2 className="text-base font-semibold text-zinc-900">
              Warehouse Inventory Levels
            </h2>
            <Link
              href="/warehouses"
              className="text-xs font-semibold text-red-600 hover:text-red-700"
            >
              View all
            </Link>
          </div>

          <ul className="divide-y divide-red-50">
            {warehouses.map((wh) => {
              const totals = getWarehouseInventoryTotals(wh.id, inventory);
              const fillPct =
                wh.capacityCases > 0
                  ? Math.min(100, Math.round((totals.totalCases / wh.capacityCases) * 100))
                  : 0;
              const hasAlerts = totals.alertSkus > 0;
              const barColor =
                totals.criticalSkus > 0
                  ? "bg-red-600"
                  : hasAlerts
                    ? "bg-orange-500"
                    : "bg-emerald-500";

              return (
                <li key={wh.id} className="space-y-2 px-6 py-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-zinc-900">
                        {wh.name}{" "}
                        <span className="font-mono text-xs text-zinc-400">
                          ({wh.code})
                        </span>
                      </p>
                      <p className="text-xs text-zinc-500">
                        Glass: {totals.glassCases.toLocaleString("en-US")} cases · Plastic:{" "}
                        {totals.plasticCases.toLocaleString("en-US")} cases
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          totals.criticalSkus > 0
                            ? "border-red-200 bg-red-50 text-red-700"
                            : hasAlerts
                              ? "border-orange-200 bg-orange-50 text-orange-700"
                              : "border-emerald-200 bg-emerald-50 text-emerald-700"
                        }`}
                      >
                        {hasAlerts ? `${totals.alertSkus} low` : "Optimal"}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          wh.status === "Active"
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-orange-50 text-orange-700"
                        }`}
                      >
                        {wh.status}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-red-50">
                      <div
                        className={`h-full rounded-full ${barColor}`}
                        style={{ width: `${fillPct}%` }}
                      />
                    </div>
                    <span className="w-28 text-right font-mono text-xs text-zinc-600">
                      {totals.totalCases.toLocaleString("en-US")} ({fillPct}%)
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <section
          aria-label="Quick-moving products"
          className="rounded-xl border border-red-100 bg-white shadow-2xs"
        >
          <div className="flex items-center justify-between border-b border-red-100 px-6 py-4">
            <h2 className="text-base font-semibold text-zinc-900">
              Quick-Moving Products (30d)
            </h2>
            <Link
              href="/inventory"
              className="text-xs font-semibold text-red-600 hover:text-red-700"
            >
              Manage stock
            </Link>
          </div>

          <ul className="divide-y divide-red-50">
            {topQuickMovers.map((item) => {
              const stockTone =
                item.lowStockWarehouses > 0
                  ? "border-orange-200 bg-orange-50 text-orange-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700";

              return (
                <li
                  key={`${item.productName}-${item.casing}`}
                  className="flex items-center justify-between gap-4 px-6 py-3.5"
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
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${stockTone}`}
                      >
                        {item.lowStockWarehouses > 0
                          ? `${item.lowStockWarehouses} wh low`
                          : "In Stock"}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-500">
                      <span className="font-mono">{item.sku}</span> ·{" "}
                      {formatCurrency(item.casePrice)}/case ·{" "}
                      {item.totalCasesOnHand.toLocaleString("en-US")} cases on hand
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="font-mono text-sm font-semibold text-zinc-900">
                      {item.totalSold30d.toLocaleString("en-US")} sold
                    </p>
                    <p className="font-mono text-xs text-red-600">
                      {formatCurrency(item.estimatedRevenue30d)}
                    </p>
                  </div>
                </li>
              );
            })}

            {topQuickMovers.length === 0 && (
              <li className="px-6 py-8 text-center text-sm text-zinc-500">
                No quick-moving products recorded yet.
              </li>
            )}
          </ul>
        </section>
      </div>

      <section
        aria-label="Recent orders"
        className="rounded-xl border border-red-100 bg-white shadow-2xs"
      >
        <div className="flex items-center justify-between border-b border-red-100 px-6 py-4">
          <h2 className="text-base font-semibold text-zinc-900">
            Recent Warehouse Orders
          </h2>
          <Link
            href="/orders"
            className="text-xs font-semibold text-red-600 hover:text-red-700"
          >
            All orders
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-red-100 bg-red-50/40 text-xs uppercase text-zinc-500">
              <tr>
                <th className="px-6 py-3 font-medium">Order</th>
                <th className="px-6 py-3 font-medium">Customer</th>
                <th className="px-6 py-3 font-medium">Products</th>
                <th className="px-6 py-3 font-medium">Casing</th>
                <th className="px-6 py-3 font-medium">Warehouse</th>
                <th className="px-6 py-3 font-medium">Amount</th>
                <th className="px-6 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-red-50">
              {orders.slice(0, 4).map((order) => {
                const warehouse = getWarehouseById(order.warehouseId, warehouses);
                return (
                  <tr key={`${order.warehouseId}-${order.id}`}>
                    <td className="px-6 py-3.5 font-mono text-xs font-semibold text-red-700">
                      {order.id}
                    </td>
                    <td className="px-6 py-3.5 text-zinc-800">{order.customer}</td>
                    <td className="px-6 py-3.5 text-xs text-zinc-600">
                      {order.productSummary}
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="rounded-full border border-red-200 bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">
                        {order.casing}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-zinc-600">
                      {warehouse?.name ?? order.warehouseId}
                    </td>
                    <td className="px-6 py-3.5 font-mono font-medium text-zinc-900">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          order.status === "Fulfilled"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : order.status === "Shipped"
                              ? "border-red-200 bg-red-50 text-red-700"
                              : "border-orange-200 bg-orange-50 text-orange-700"
                        }`}
                      >
                        {order.status}
                      </span>
                    </td>
                  </tr>
                );
              })}

              {orders.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-6 py-8 text-center text-sm text-zinc-500"
                  >
                    No warehouse orders recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

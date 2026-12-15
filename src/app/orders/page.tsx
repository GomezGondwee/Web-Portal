"use client";

import { usePortalData } from "@/components/PortalDataProvider";
import { formatCurrency, getWarehouseById } from "@/lib/inventory-data";

export default function OrdersPage() {
  const { warehouses, orders, summary } = usePortalData();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Orders
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            {summary.totalOrders.toLocaleString("en-US")} monthly beverage orders generating{" "}
            <span className="font-semibold text-red-600">
              {formatCurrency(summary.totalRevenue)}
            </span>{" "}
            in total revenue.
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-red-100 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-red-100 bg-red-50/40 text-xs uppercase text-zinc-500">
              <tr>
                <th className="px-6 py-3.5 font-medium">Order ID</th>
                <th className="px-6 py-3.5 font-medium">Customer</th>
                <th className="px-6 py-3.5 font-medium">Products</th>
                <th className="px-6 py-3.5 font-medium">Casing</th>
                <th className="px-6 py-3.5 font-medium">Warehouse</th>
                <th className="px-6 py-3.5 font-medium">Cases</th>
                <th className="px-6 py-3.5 font-medium">Total</th>
                <th className="px-6 py-3.5 font-medium">Status</th>
                <th className="px-6 py-3.5 font-medium">Placed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-red-50">
              {orders.map((order) => {
                const warehouse = getWarehouseById(order.warehouseId, warehouses);
                return (
                  <tr
                    key={`${order.warehouseId}-${order.id}`}
                    className="hover:bg-red-50/25"
                  >
                    <td className="px-6 py-4 font-mono text-xs font-semibold text-red-700">
                      {order.id}
                    </td>
                    <td className="px-6 py-4 font-medium text-zinc-900">
                      {order.customer}
                    </td>
                    <td className="px-6 py-4 text-xs text-zinc-600">
                      {order.productSummary}
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          order.casing === "Glass"
                            ? "border-red-200 bg-red-50 text-red-700"
                            : "border-zinc-200 bg-zinc-50 text-zinc-700"
                        }`}
                      >
                        {order.casing}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-zinc-700">
                      {warehouse?.name ?? order.warehouseId}
                    </td>
                    <td className="px-6 py-4 font-mono text-zinc-700">
                      {order.casesCount}
                    </td>
                    <td className="px-6 py-4 font-mono font-medium text-zinc-900">
                      {formatCurrency(order.totalAmount)}
                    </td>
                    <td className="px-6 py-4">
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
                    <td className="px-6 py-4 text-xs text-zinc-500">
                      {order.createdAt}
                    </td>
                  </tr>
                );
              })}

              {orders.length === 0 && (
                <tr>
                  <td
                    colSpan={9}
                    className="px-6 py-10 text-center text-sm text-zinc-500"
                  >
                    No warehouse orders found yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

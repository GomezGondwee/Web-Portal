"use client";

import { useMemo, useState } from "react";
import { usePortalData } from "@/components/PortalDataProvider";
import {
  PRODUCT_CATALOG,
  formatCurrency,
  getStockHealth,
  getWarehouseById,
} from "@/lib/inventory-data";

export default function InventoryPage() {
  const { warehouses, inventory } = usePortalData();
  const [selectedWarehouse, setSelectedWarehouse] = useState<string>("all");
  const [selectedProduct, setSelectedProduct] = useState<string>("all");
  const [selectedCasing, setSelectedCasing] = useState<string>("all");
  const [velocityFilter, setVelocityFilter] = useState<string>("all");
  const [query, setQuery] = useState<string>("");

  const productOptions = useMemo(() => {
    const names = new Set<string>(PRODUCT_CATALOG.map((p) => p.name));
    for (const item of inventory) {
      names.add(item.productName);
    }
    return Array.from(names);
  }, [inventory]);

  const filteredItems = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return inventory.filter((item) => {
      if (selectedWarehouse !== "all" && item.warehouseId !== selectedWarehouse) {
        return false;
      }
      if (selectedProduct !== "all" && item.productName !== selectedProduct) {
        return false;
      }
      if (selectedCasing !== "all" && item.casing !== selectedCasing) {
        return false;
      }
      if (velocityFilter !== "all" && item.velocity !== velocityFilter) {
        return false;
      }
      if (
        normalized &&
        !item.productName.toLowerCase().includes(normalized) &&
        !item.sku.toLowerCase().includes(normalized)
      ) {
        return false;
      }
      return true;
    });
  }, [inventory, selectedWarehouse, selectedProduct, selectedCasing, velocityFilter, query]);

  const totalFilteredCases = useMemo(
    () => filteredItems.reduce((sum, item) => sum + item.casesOnHand, 0),
    [filteredItems]
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Inventory Levels
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            All Coca-Cola products in Glass &amp; Plastic casings across each registered warehouse.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Healthy
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 font-medium text-orange-700">
            <span className="h-2 w-2 rounded-full bg-orange-500" />
            Low Stock
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-2.5 py-1 font-medium text-red-700">
            <span className="h-2 w-2 rounded-full bg-red-600" />
            Critical
          </span>
          <span className="font-mono text-zinc-600">
            {filteredItems.length} lines · {totalFilteredCases.toLocaleString("en-US")} cases
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-red-100 bg-white p-4 shadow-2xs">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search product or SKU..."
          aria-label="Search inventory"
          className="min-w-[200px] flex-1 rounded-lg border border-red-100 bg-red-50/30 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-red-400"
        />

        <select
          value={selectedWarehouse}
          onChange={(e) => setSelectedWarehouse(e.target.value)}
          aria-label="Filter by warehouse"
          className="rounded-lg border border-red-100 bg-red-50/30 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-red-400"
        >
          <option value="all">All Warehouses</option>
          {warehouses.map((wh) => (
            <option key={wh.id} value={wh.id}>
              {wh.name}
            </option>
          ))}
        </select>

        <select
          value={selectedProduct}
          onChange={(e) => setSelectedProduct(e.target.value)}
          aria-label="Filter by product"
          className="rounded-lg border border-red-100 bg-red-50/30 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-red-400"
        >
          <option value="all">All Products</option>
          {productOptions.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>

        <select
          value={selectedCasing}
          onChange={(e) => setSelectedCasing(e.target.value)}
          aria-label="Filter by casing"
          className="rounded-lg border border-red-100 bg-red-50/30 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-red-400"
        >
          <option value="all">Glass &amp; Plastic</option>
          <option value="Glass">Glass Casing</option>
          <option value="Plastic">Plastic Casing</option>
        </select>

        <select
          value={velocityFilter}
          onChange={(e) => setVelocityFilter(e.target.value)}
          aria-label="Filter by product velocity"
          className="rounded-lg border border-red-100 bg-red-50/30 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-red-400"
        >
          <option value="all">All Velocities</option>
          <option value="Fast">Quick-Moving (Fast)</option>
          <option value="Moderate">Moderate</option>
          <option value="Slow">Slow</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-red-100 bg-white shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-red-100 bg-red-50/40 text-xs uppercase text-zinc-500">
              <tr>
                <th className="px-6 py-3.5 font-medium">Product / SKU</th>
                <th className="px-6 py-3.5 font-medium">Casing</th>
                <th className="px-6 py-3.5 font-medium">Warehouse</th>
                <th className="px-6 py-3.5 font-medium">Cases On Hand</th>
                <th className="px-6 py-3.5 font-medium">30d Sold</th>
                <th className="px-6 py-3.5 font-medium">Case Price</th>
                <th className="px-6 py-3.5 font-medium">Velocity</th>
                <th className="px-6 py-3.5 font-medium">Inventory Level</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-red-50">
              {filteredItems.map((item) => {
                const warehouse = getWarehouseById(item.warehouseId, warehouses);
                const health = getStockHealth(item);
                const ratioPct =
                  item.reorderPoint > 0
                    ? Math.min(
                        100,
                        Math.round((item.casesOnHand / (item.reorderPoint * 2)) * 100)
                      )
                    : 100;

                return (
                  <tr key={item.id} className="hover:bg-red-50/25">
                    <td className="px-6 py-3.5">
                      <p className="font-medium text-zinc-900">{item.productName}</p>
                      <p className="font-mono text-xs text-zinc-400">{item.sku}</p>
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          item.casing === "Glass"
                            ? "border-red-200 bg-red-50 text-red-700"
                            : "border-zinc-200 bg-zinc-50 text-zinc-700"
                        }`}
                      >
                        {item.casing}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-zinc-700">
                      {warehouse?.name ?? item.warehouseId}
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono font-medium text-zinc-900">
                          {item.casesOnHand.toLocaleString("en-US")}
                        </span>
                        <div className="h-1.5 w-16 overflow-hidden rounded-full bg-zinc-100">
                          <div
                            className={`h-full rounded-full ${
                              health === "Healthy"
                                ? "bg-emerald-500"
                                : health === "Low Stock"
                                  ? "bg-orange-500"
                                  : "bg-red-600"
                            }`}
                            style={{ width: `${ratioPct}%` }}
                          />
                        </div>
                      </div>
                      <p className="text-[11px] text-zinc-400">
                        Reorder at {item.reorderPoint}
                      </p>
                    </td>
                    <td className="px-6 py-3.5 font-mono text-zinc-700">
                      {item.casesSold30d.toLocaleString("en-US")}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-zinc-700">
                      {formatCurrency(item.casePrice)}
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          item.velocity === "Fast"
                            ? "bg-red-600 text-white"
                            : "bg-zinc-100 text-zinc-700"
                        }`}
                      >
                        {item.velocity}
                      </span>
                    </td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          health === "Healthy"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : health === "Low Stock"
                              ? "border-orange-200 bg-orange-50 text-orange-700"
                              : "border-red-200 bg-red-50 text-red-700"
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            health === "Healthy"
                              ? "bg-emerald-500"
                              : health === "Low Stock"
                                ? "bg-orange-500"
                                : "bg-red-600"
                          }`}
                        />
                        {health}
                      </span>
                    </td>
                  </tr>
                );
              })}

              {filteredItems.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="px-6 py-10 text-center text-sm text-zinc-500"
                  >
                    No inventory items match the selected filters.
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

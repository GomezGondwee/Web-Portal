import type { DocumentData, QueryDocumentSnapshot, Timestamp } from "firebase/firestore";
import {
  PRODUCT_CATALOG,
  type BeverageProductName,
  type CasingType,
  type InventoryItem,
  type OrderRecord,
  type OrderStatus,
  type StockVelocity,
  type PortalUser,
  type UserRole,
  type Warehouse,
  type WarehouseStatus,
} from "@/lib/inventory-data";

function readString(value: unknown, fallback = ""): string {
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : fallback;
}

function readNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string") {
    const parsed = Number(value.replace(/,/g, "").trim());
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return fallback;
}

function normalizeProductName(raw: unknown): BeverageProductName | string {
  const value = readString(raw, "Coke");
  const match = PRODUCT_CATALOG.find(
    (p) => p.name.toLowerCase() === value.toLowerCase()
  );
  return match ? match.name : value;
}

function normalizeCasing(raw: unknown): CasingType {
  const value = readString(raw, "Plastic").toLowerCase();
  return value.includes("glass") ? "Glass" : "Plastic";
}

function normalizeOrderCasing(raw: unknown): CasingType | "Mixed" {
  const value = readString(raw, "Mixed").toLowerCase();
  if (value.includes("glass") && value.includes("plastic")) return "Mixed";
  if (value.includes("glass")) return "Glass";
  if (value.includes("plastic")) return "Plastic";
  return "Mixed";
}

function normalizeWarehouseStatus(raw: unknown): WarehouseStatus {
  const value = readString(raw, "Active").toLowerCase();
  return value.includes("maint") || value.includes("inactive")
    ? "Maintenance"
    : "Active";
}

function normalizeOrderStatus(raw: unknown): OrderStatus {
  const value = readString(raw, "Pending").toLowerCase();
  if (value.includes("fulfill") || value.includes("complet") || value.includes("deliver")) {
    return "Fulfilled";
  }
  if (value.includes("ship") || value.includes("transit")) {
    return "Shipped";
  }
  if (value.includes("process")) {
    return "Processing";
  }
  return "Pending";
}

function normalizeVelocity(raw: unknown, casesSold30d: number, catalogVelocity?: StockVelocity): StockVelocity {
  const value = readString(raw, "").toLowerCase();
  if (value === "fast") return "Fast";
  if (value === "moderate") return "Moderate";
  if (value === "slow") return "Slow";
  if (catalogVelocity) return catalogVelocity;
  if (casesSold30d >= 400) return "Fast";
  if (casesSold30d >= 150) return "Moderate";
  return "Slow";
}

function formatOrderTime(raw: unknown): { label: string; sortMs: number } {
  if (raw && typeof raw === "object" && "toDate" in raw) {
    const date = (raw as Timestamp).toDate();
    return { label: date.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" }), sortMs: date.getTime() };
  }
  if (typeof raw === "number" && Number.isFinite(raw)) {
    const date = new Date(raw);
    return { label: date.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" }), sortMs: raw };
  }
  if (typeof raw === "string" && raw.trim().length > 0) {
    const parsed = Date.parse(raw);
    return {
      label: Number.isNaN(parsed)
        ? raw
        : new Date(parsed).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" }),
      sortMs: Number.isNaN(parsed) ? 0 : parsed,
    };
  }
  return { label: "Recent", sortMs: 0 };
}

/**
 * Maps a `warehouses/{warehouseId}` Firestore document into the portal's Warehouse model.
 */
export function mapWarehouseDoc(
  docSnap: QueryDocumentSnapshot<DocumentData>
): Warehouse {
  const data = docSnap.data();
  return {
    id: docSnap.id,
    name: readString(data.name, docSnap.id),
    code: readString(data.code, docSnap.id.toUpperCase()),
    region: readString(data.region ?? data.location, "Unassigned Region"),
    status: normalizeWarehouseStatus(data.status),
    capacityCases: readNumber(data.capacityCases ?? data.capacity, 12000),
    monthlyOrders: readNumber(data.monthlyOrders, 0),
    monthlyRevenue: readNumber(data.monthlyRevenue, 0),
  };
}

/**
 * Maps a `warehouses/{warehouseId}/inventory/{itemId}` collectionGroup document
 * into the portal's InventoryItem model, applying Malawi Kwacha pricing defaults.
 */
export function mapInventoryDoc(
  docSnap: QueryDocumentSnapshot<DocumentData>
): InventoryItem {
  const data = docSnap.data();
  const warehouseId =
    docSnap.ref.parent.parent?.id ?? readString(data.warehouseId, "unknown");
  const productName = normalizeProductName(
    data.productName ?? data.product ?? data.name
  );
  const casing = normalizeCasing(data.casing ?? data.packaging);
  const catalogEntry = PRODUCT_CATALOG.find(
    (entry) => entry.name.toLowerCase() === productName.toLowerCase()
  );

  const defaultPrice = catalogEntry
    ? casing === "Glass"
      ? catalogEntry.glassPrice
      : catalogEntry.plasticPrice
    : casing === "Glass"
      ? 19350
      : 13600;

  const casesSold30d = readNumber(
    data.casesSold30d ?? data.sold30d ?? data.unitsSold,
    0
  );

  return {
    id: `${warehouseId}-${docSnap.id}`,
    sku: readString(
      data.sku,
      catalogEntry
        ? `${catalogEntry.skuPrefix}-${casing === "Glass" ? "GLS" : "PLS"}`
        : docSnap.id
    ),
    productName,
    casing,
    warehouseId,
    casesOnHand: readNumber(
      data.casesOnHand ?? data.quantity ?? data.stock ?? data.cases,
      0
    ),
    reorderPoint: readNumber(
      data.reorderPoint ?? data.minStock,
      catalogEntry?.reorderPoint ?? 150
    ),
    casePrice: readNumber(data.casePrice ?? data.price, defaultPrice),
    casesSold30d,
    velocity: normalizeVelocity(data.velocity, casesSold30d, catalogEntry?.velocity),
  };
}

export interface MappedOrderWithSort {
  order: OrderRecord;
  sortMs: number;
}

function normalizeUserRole(raw: unknown): UserRole {
  const value = readString(raw, "warehouse_manager").toLowerCase();
  return value === "admin" ? "admin" : "warehouse_manager";
}

/**
 * Maps a `users/{uid}` Firestore document into the portal's PortalUser model.
 */
export function mapUserDoc(
  docSnap: QueryDocumentSnapshot<DocumentData>
): { user: PortalUser; sortMs: number } {
  const data = docSnap.data();
  const { label, sortMs } = formatOrderTime(data.createdAt);
  const warehouseId = readString(data.warehouseId, "");
  const assignedWarehouseIds = Array.isArray(data.assignedWarehouseIds)
    ? data.assignedWarehouseIds
        .map((id) => readString(id, ""))
        .filter((id) => id.length > 0)
    : warehouseId
      ? [warehouseId]
      : [];

  return {
    user: {
      uid: docSnap.id,
      name: readString(data.name, "Unnamed User"),
      email: readString(data.email, ""),
      phone: readString(data.phone, "—"),
      role: normalizeUserRole(data.role),
      warehouseId: warehouseId || assignedWarehouseIds[0] || "",
      assignedWarehouseIds,
      warehouseName: readString(data.warehouseName, ""),
      location: readString(data.location, "Unassigned"),
      active: typeof data.active === "boolean" ? data.active : true,
      createdAt: label,
    },
    sortMs,
  };
}

/**
 * Maps a `warehouses/{warehouseId}/orders/{orderId}` collectionGroup document
 * into the portal's OrderRecord model.
 */
export function mapOrderDoc(
  docSnap: QueryDocumentSnapshot<DocumentData>
): MappedOrderWithSort {
  const data = docSnap.data();
  const warehouseId =
    docSnap.ref.parent.parent?.id ?? readString(data.warehouseId, "unknown");

  let productSummary = readString(data.productSummary ?? data.summary, "");
  if (!productSummary && Array.isArray(data.items)) {
    const names = data.items
      .map((entry) =>
        entry && typeof entry === "object"
          ? readString((entry as Record<string, unknown>).productName ?? (entry as Record<string, unknown>).name)
          : ""
      )
      .filter(Boolean);
    productSummary = names.length > 0 ? names.join(", ") : "Beverage Order";
  }

  const { label, sortMs } = formatOrderTime(data.createdAt ?? data.timestamp);

  return {
    order: {
      id: docSnap.id,
      customer: readString(
        data.customer ?? data.customerName ?? data.client,
        "Retail Customer"
      ),
      warehouseId,
      productSummary: productSummary || "Coca-Cola Products",
      casing: normalizeOrderCasing(data.casing),
      casesCount: readNumber(
        data.casesCount ?? data.totalCases ?? data.quantity,
        0
      ),
      totalAmount: readNumber(data.totalAmount ?? data.total ?? data.amount, 0),
      status: normalizeOrderStatus(data.status),
      createdAt: label,
    },
    sortMs,
  };
}

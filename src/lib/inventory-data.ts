export type WarehouseStatus = "Active" | "Maintenance";

export type BeverageProductName =
  | "Coke"
  | "Fanta Passion"
  | "Fanta Orange"
  | "Fanta Pineapple"
  | "Sprite"
  | "Cherryplum"
  | "Ginger"
  | "Cocopina";

export type CasingType = "Glass" | "Plastic";
export type StockVelocity = "Fast" | "Moderate" | "Slow";
export type StockHealth = "Healthy" | "Low Stock" | "Critical";
export type OrderStatus = "Fulfilled" | "Processing" | "Shipped" | "Pending";
export type UserRole = "warehouse_manager" | "admin";

export interface PortalUser {
  uid: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  warehouseId: string;
  assignedWarehouseIds: string[];
  warehouseName: string;
  location: string;
  active: boolean;
  createdAt: string;
}

export interface ProductCatalogEntry {
  skuPrefix: string;
  name: BeverageProductName;
  glassPrice: number;
  plasticPrice: number;
  reorderPoint: number;
  velocity: StockVelocity;
}

export interface Warehouse {
  id: string;
  name: string;
  code: string;
  region: string;
  status: WarehouseStatus;
  capacityCases: number;
  monthlyOrders: number;
  monthlyRevenue: number;
}

export interface InventoryItem {
  id: string;
  sku: string;
  productName: BeverageProductName | string;
  casing: CasingType;
  warehouseId: string;
  casesOnHand: number;
  reorderPoint: number;
  casePrice: number;
  casesSold30d: number;
  velocity: StockVelocity;
}

export interface OrderRecord {
  id: string;
  customer: string;
  warehouseId: string;
  productSummary: string;
  casing: CasingType | "Mixed";
  casesCount: number;
  totalAmount: number;
  status: OrderStatus;
  createdAt: string;
}

/**
 * Product pricing in Malawi Kwacha (MWK):
 * - Coke, all Fantas, Sprite: K19,350 (Glass) / K13,600 (Plastic)
 * - Cocopina, Cherryplum, Ginger: K17,250 (Glass) / K11,600 (Plastic)
 */
export const PRODUCT_CATALOG: ProductCatalogEntry[] = [
  {
    skuPrefix: "COK",
    name: "Coke",
    glassPrice: 19350,
    plasticPrice: 13600,
    reorderPoint: 300,
    velocity: "Fast",
  },
  {
    skuPrefix: "FPO",
    name: "Fanta Orange",
    glassPrice: 19350,
    plasticPrice: 13600,
    reorderPoint: 240,
    velocity: "Fast",
  },
  {
    skuPrefix: "SPR",
    name: "Sprite",
    glassPrice: 19350,
    plasticPrice: 13600,
    reorderPoint: 240,
    velocity: "Fast",
  },
  {
    skuPrefix: "FPA",
    name: "Fanta Passion",
    glassPrice: 19350,
    plasticPrice: 13600,
    reorderPoint: 180,
    velocity: "Fast",
  },
  {
    skuPrefix: "FPI",
    name: "Fanta Pineapple",
    glassPrice: 19350,
    plasticPrice: 13600,
    reorderPoint: 180,
    velocity: "Moderate",
  },
  {
    skuPrefix: "CPL",
    name: "Cherryplum",
    glassPrice: 17250,
    plasticPrice: 11600,
    reorderPoint: 140,
    velocity: "Moderate",
  },
  {
    skuPrefix: "GNG",
    name: "Ginger",
    glassPrice: 17250,
    plasticPrice: 11600,
    reorderPoint: 140,
    velocity: "Moderate",
  },
  {
    skuPrefix: "CCP",
    name: "Cocopina",
    glassPrice: 17250,
    plasticPrice: 11600,
    reorderPoint: 120,
    velocity: "Slow",
  },
];

interface WarehouseBase {
  id: string;
  name: string;
  code: string;
  region: string;
  status: WarehouseStatus;
  capacityCases: number;
  monthlyOrders: number;
}

const WAREHOUSE_BASES: WarehouseBase[] = [
  {
    id: "wh-central",
    name: "Central Bottling Hub",
    code: "WH-C01",
    region: "Industrial Area",
    status: "Active",
    capacityCases: 18000,
    monthlyOrders: 1480,
  },
  {
    id: "wh-east",
    name: "Eastside Depot",
    code: "WH-E02",
    region: "Eastern Corridor",
    status: "Active",
    capacityCases: 14000,
    monthlyOrders: 1120,
  },
  {
    id: "wh-west",
    name: "Westgate Distribution",
    code: "WH-W03",
    region: "West Logistics Park",
    status: "Active",
    capacityCases: 15000,
    monthlyOrders: 1265,
  },
  {
    id: "wh-north",
    name: "Northern Wholesale Hub",
    code: "WH-N04",
    region: "North Express",
    status: "Active",
    capacityCases: 12000,
    monthlyOrders: 890,
  },
  {
    id: "wh-south",
    name: "Southern Bay Annex",
    code: "WH-S05",
    region: "Port District",
    status: "Maintenance",
    capacityCases: 9000,
    monthlyOrders: 310,
  },
];

// Deterministic stock & 30d sales matrix per warehouse and product so every
// warehouse carries all 8 Coca-Cola lines in both Glass and Plastic casing.
const WAREHOUSE_STOCK_MATRIX: Record<
  string,
  Record<
    BeverageProductName,
    { glassOnHand: number; plasticOnHand: number; glassSold: number; plasticSold: number }
  >
> = {
  "wh-central": {
    Coke: { glassOnHand: 920, plasticOnHand: 1340, glassSold: 740, plasticSold: 1180 },
    "Fanta Orange": { glassOnHand: 640, plasticOnHand: 980, glassSold: 490, plasticSold: 820 },
    Sprite: { glassOnHand: 610, plasticOnHand: 920, glassSold: 460, plasticSold: 790 },
    "Fanta Passion": { glassOnHand: 430, plasticOnHand: 690, glassSold: 340, plasticSold: 580 },
    "Fanta Pineapple": { glassOnHand: 360, plasticOnHand: 540, glassSold: 210, plasticSold: 370 },
    Cherryplum: { glassOnHand: 280, plasticOnHand: 410, glassSold: 165, plasticSold: 260 },
    Ginger: { glassOnHand: 250, plasticOnHand: 390, glassSold: 150, plasticSold: 245 },
    Cocopina: { glassOnHand: 190, plasticOnHand: 260, glassSold: 85, plasticSold: 140 },
  },
  "wh-east": {
    Coke: { glassOnHand: 680, plasticOnHand: 1050, glassSold: 560, plasticSold: 910 },
    "Fanta Orange": { glassOnHand: 210, plasticOnHand: 720, glassSold: 390, plasticSold: 640 },
    Sprite: { glassOnHand: 520, plasticOnHand: 760, glassSold: 375, plasticSold: 615 },
    "Fanta Passion": { glassOnHand: 160, plasticOnHand: 510, glassSold: 295, plasticSold: 460 },
    "Fanta Pineapple": { glassOnHand: 290, plasticOnHand: 440, glassSold: 175, plasticSold: 290 },
    Cherryplum: { glassOnHand: 210, plasticOnHand: 310, glassSold: 120, plasticSold: 195 },
    Ginger: { glassOnHand: 195, plasticOnHand: 290, glassSold: 115, plasticSold: 185 },
    Cocopina: { glassOnHand: 145, plasticOnHand: 210, glassSold: 65, plasticSold: 110 },
  },
  "wh-west": {
    Coke: { glassOnHand: 760, plasticOnHand: 1120, glassSold: 620, plasticSold: 960 },
    "Fanta Orange": { glassOnHand: 540, plasticOnHand: 810, glassSold: 410, plasticSold: 690 },
    Sprite: { glassOnHand: 225, plasticOnHand: 840, glassSold: 430, plasticSold: 710 },
    "Fanta Passion": { glassOnHand: 380, plasticOnHand: 590, glassSold: 280, plasticSold: 495 },
    "Fanta Pineapple": { glassOnHand: 310, plasticOnHand: 480, glassSold: 190, plasticSold: 315 },
    Cherryplum: { glassOnHand: 120, plasticOnHand: 330, glassSold: 145, plasticSold: 220 },
    Ginger: { glassOnHand: 220, plasticOnHand: 340, glassSold: 135, plasticSold: 210 },
    Cocopina: { glassOnHand: 160, plasticOnHand: 230, glassSold: 72, plasticSold: 118 },
  },
  "wh-north": {
    Coke: { glassOnHand: 540, plasticOnHand: 860, glassSold: 430, plasticSold: 710 },
    "Fanta Orange": { glassOnHand: 410, plasticOnHand: 620, glassSold: 315, plasticSold: 520 },
    Sprite: { glassOnHand: 390, plasticOnHand: 580, glassSold: 295, plasticSold: 480 },
    "Fanta Passion": { glassOnHand: 295, plasticOnHand: 440, glassSold: 215, plasticSold: 355 },
    "Fanta Pineapple": { glassOnHand: 240, plasticOnHand: 360, glassSold: 140, plasticSold: 230 },
    Cherryplum: { glassOnHand: 175, plasticOnHand: 260, glassSold: 98, plasticSold: 160 },
    Ginger: { glassOnHand: 95, plasticOnHand: 245, glassSold: 105, plasticSold: 155 },
    Cocopina: { glassOnHand: 130, plasticOnHand: 185, glassSold: 54, plasticSold: 92 },
  },
  "wh-south": {
    Coke: { glassOnHand: 170, plasticOnHand: 380, glassSold: 140, plasticSold: 250 },
    "Fanta Orange": { glassOnHand: 260, plasticOnHand: 340, glassSold: 115, plasticSold: 195 },
    Sprite: { glassOnHand: 245, plasticOnHand: 320, glassSold: 110, plasticSold: 180 },
    "Fanta Passion": { glassOnHand: 190, plasticOnHand: 260, glassSold: 85, plasticSold: 145 },
    "Fanta Pineapple": { glassOnHand: 150, plasticOnHand: 220, glassSold: 62, plasticSold: 105 },
    Cherryplum: { glassOnHand: 135, plasticOnHand: 170, glassSold: 48, plasticSold: 76 },
    Ginger: { glassOnHand: 125, plasticOnHand: 165, glassSold: 44, plasticSold: 72 },
    Cocopina: { glassOnHand: 65, plasticOnHand: 115, glassSold: 26, plasticSold: 45 },
  },
};

export const INVENTORY_ITEMS: InventoryItem[] = WAREHOUSE_BASES.flatMap((wh) =>
  PRODUCT_CATALOG.flatMap((product) => {
    const stats = WAREHOUSE_STOCK_MATRIX[wh.id][product.name];
    return [
      {
        id: `${wh.id}-${product.skuPrefix}-GLS`,
        sku: `${product.skuPrefix}-GLS`,
        productName: product.name,
        casing: "Glass" as const,
        warehouseId: wh.id,
        casesOnHand: stats.glassOnHand,
        reorderPoint: product.reorderPoint,
        casePrice: product.glassPrice,
        casesSold30d: stats.glassSold,
        velocity: product.velocity,
      },
      {
        id: `${wh.id}-${product.skuPrefix}-PLS`,
        sku: `${product.skuPrefix}-PLS`,
        productName: product.name,
        casing: "Plastic" as const,
        warehouseId: wh.id,
        casesOnHand: stats.plasticOnHand,
        reorderPoint: product.reorderPoint,
        casePrice: product.plasticPrice,
        casesSold30d: stats.plasticSold,
        velocity: product.velocity,
      },
    ];
  })
);

export const WAREHOUSES: Warehouse[] = WAREHOUSE_BASES.map((wh) => {
  const monthlyRevenue = INVENTORY_ITEMS.filter(
    (item) => item.warehouseId === wh.id
  ).reduce((sum, item) => sum + item.casesSold30d * item.casePrice, 0);

  return {
    ...wh,
    monthlyRevenue,
  };
});

export const RECENT_ORDERS: OrderRecord[] = [
  {
    id: "ORD-9482",
    customer: "Metro Mart Supermarkets",
    warehouseId: "wh-central",
    productSummary: "Coke, Fanta Orange, Sprite",
    casing: "Plastic",
    casesCount: 180,
    totalAmount: 2448000,
    status: "Shipped",
    createdAt: "15 mins ago",
  },
  {
    id: "ORD-9481",
    customer: "Savanna Hospitality Group",
    warehouseId: "wh-east",
    productSummary: "Coke, Ginger, Cherryplum",
    casing: "Glass",
    casesCount: 140,
    totalAmount: 2583000,
    status: "Processing",
    createdAt: "42 mins ago",
  },
  {
    id: "ORD-9480",
    customer: "Westgate Beverage Wholesale",
    warehouseId: "wh-west",
    productSummary: "Fanta Passion, Fanta Pineapple, Cocopina",
    casing: "Mixed",
    casesCount: 210,
    totalAmount: 3081000,
    status: "Fulfilled",
    createdAt: "2 hours ago",
  },
  {
    id: "ORD-9479",
    customer: "Highland Retail Stores",
    warehouseId: "wh-north",
    productSummary: "Coke, Sprite",
    casing: "Plastic",
    casesCount: 125,
    totalAmount: 1700000,
    status: "Fulfilled",
    createdAt: "4 hours ago",
  },
  {
    id: "ORD-9478",
    customer: "Harbor Lounge & Dining",
    warehouseId: "wh-south",
    productSummary: "Coke, Ginger, Fanta Passion",
    casing: "Glass",
    casesCount: 65,
    totalAmount: 1215750,
    status: "Pending",
    createdAt: "6 hours ago",
  },
  {
    id: "ORD-9477",
    customer: "Citywide Grocers Co.",
    warehouseId: "wh-central",
    productSummary: "All 8 Beverage Lines",
    casing: "Mixed",
    casesCount: 320,
    totalAmount: 4968000,
    status: "Fulfilled",
    createdAt: "Yesterday",
  },
];

export function getWarehouseById(
  id: string,
  warehouses: Warehouse[] = WAREHOUSES
): Warehouse | undefined {
  return warehouses.find((w) => w.id === id);
}

export function getStockHealth(item: InventoryItem): StockHealth {
  if (item.casesOnHand <= item.reorderPoint * 0.6) {
    return "Critical";
  }
  if (item.casesOnHand <= item.reorderPoint) {
    return "Low Stock";
  }
  return "Healthy";
}

export function getWarehouseInventoryTotals(
  warehouseId: string,
  inventory: InventoryItem[] = INVENTORY_ITEMS
) {
  const rows = inventory.filter((item) => item.warehouseId === warehouseId);
  const glassCases = rows
    .filter((r) => r.casing === "Glass")
    .reduce((sum, r) => sum + r.casesOnHand, 0);
  const plasticCases = rows
    .filter((r) => r.casing === "Plastic")
    .reduce((sum, r) => sum + r.casesOnHand, 0);
  const totalCases = glassCases + plasticCases;
  const lowStockSkus = rows.filter((r) => getStockHealth(r) === "Low Stock").length;
  const criticalSkus = rows.filter((r) => getStockHealth(r) === "Critical").length;

  return {
    totalCases,
    glassCases,
    plasticCases,
    skuCount: rows.length,
    lowStockSkus,
    criticalSkus,
    alertSkus: lowStockSkus + criticalSkus,
  };
}

export interface AggregatedProductPerformance {
  productName: BeverageProductName | string;
  casing: CasingType;
  sku: string;
  casePrice: number;
  totalCasesOnHand: number;
  totalSold30d: number;
  estimatedRevenue30d: number;
  velocity: StockVelocity;
  lowStockWarehouses: number;
}

export function getAggregatedProductLines(
  inventory: InventoryItem[] = INVENTORY_ITEMS
): AggregatedProductPerformance[] {
  const grouped = new Map<string, InventoryItem[]>();

  for (const item of inventory) {
    const key = `${item.productName}::${item.casing}`;
    const existing = grouped.get(key);
    if (existing) {
      existing.push(item);
    } else {
      grouped.set(key, [item]);
    }
  }

  return Array.from(grouped.values())
    .map((matching) => {
      const sample = matching[0];
      const totalCasesOnHand = matching.reduce((s, r) => s + r.casesOnHand, 0);
      const totalSold30d = matching.reduce((s, r) => s + r.casesSold30d, 0);
      const estimatedRevenue30d = matching.reduce(
        (s, r) => s + r.casesSold30d * r.casePrice,
        0
      );
      const lowStockWarehouses = matching.filter(
        (r) => getStockHealth(r) !== "Healthy"
      ).length;

      return {
        productName: sample.productName,
        casing: sample.casing,
        sku: sample.sku,
        casePrice: sample.casePrice,
        totalCasesOnHand,
        totalSold30d,
        estimatedRevenue30d,
        velocity: sample.velocity,
        lowStockWarehouses,
      };
    })
    .sort((a, b) => b.totalSold30d - a.totalSold30d);
}

/**
 * Formats amounts in Malawi Kwacha (e.g., K19,350).
 */
export function formatCurrency(amount: number): string {
  return `K${Math.round(amount).toLocaleString("en-US")}`;
}

export function getPortalSummary(
  warehouses: Warehouse[] = WAREHOUSES,
  inventory: InventoryItem[] = INVENTORY_ITEMS
) {
  const activeWarehouses = warehouses.filter((w) => w.status === "Active").length;
  const totalWarehouses = warehouses.length;
  const totalOrders = warehouses.reduce((sum, w) => sum + w.monthlyOrders, 0);
  const totalRevenue = warehouses.reduce((sum, w) => sum + w.monthlyRevenue, 0);
  const aggregatedProducts = getAggregatedProductLines(inventory);
  const quickMovingProducts = aggregatedProducts.filter((p) => p.velocity === "Fast");
  const lowStockCount = inventory.filter(
    (item) => getStockHealth(item) !== "Healthy"
  ).length;
  const totalCapacity = warehouses.reduce((sum, w) => sum + w.capacityCases, 0);
  const totalOccupied = inventory.reduce((sum, r) => sum + r.casesOnHand, 0);

  return {
    activeWarehouses,
    totalWarehouses,
    totalOrders,
    totalRevenue,
    quickMovingProducts,
    aggregatedProducts,
    lowStockCount,
    totalCasesOnHand: totalOccupied,
    utilizationPercent:
      totalCapacity > 0 ? Math.round((totalOccupied / totalCapacity) * 100) : 0,
  };
}

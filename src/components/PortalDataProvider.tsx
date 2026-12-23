"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { collection, collectionGroup, onSnapshot } from "firebase/firestore";
import { db, isFirebaseConfigured } from "@/lib/firebase";
import {
  mapInventoryDoc,
  mapOrderDoc,
  mapUserDoc,
  mapWarehouseDoc,
  type MappedOrderWithSort,
} from "@/lib/firestore-mappers";
import {
  INVENTORY_ITEMS,
  RECENT_ORDERS,
  WAREHOUSES,
  getPortalSummary,
  type InventoryItem,
  type OrderRecord,
  type PortalUser,
  type Warehouse,
} from "@/lib/inventory-data";

export type FirestoreConnectionState =
  | "connecting"
  | "live"
  | "empty"
  | "unconfigured"
  | "error";

export interface PortalDataContextValue {
  warehouses: Warehouse[];
  inventory: InventoryItem[];
  orders: OrderRecord[];
  users: PortalUser[];
  summary: ReturnType<typeof getPortalSummary>;
  dataSource: "firestore" | "sample";
  connectionState: FirestoreConnectionState;
  errorMessage: string | null;
}

const PortalDataContext = createContext<PortalDataContextValue | null>(null);

/**
 * Enriches warehouse documents with computed monthlyOrders and monthlyRevenue
 * from their subcollection records when not explicitly stored on the parent doc.
 */
function enrichWarehouses(
  warehouses: Warehouse[],
  inventory: InventoryItem[],
  orders: OrderRecord[]
): Warehouse[] {
  return warehouses.map((wh) => {
    const whInventory = inventory.filter((i) => i.warehouseId === wh.id);
    const whOrders = orders.filter((o) => o.warehouseId === wh.id);

    const inventoryRevenue = whInventory.reduce(
      (sum, item) => sum + item.casesSold30d * item.casePrice,
      0
    );
    const ordersRevenue = whOrders.reduce((sum, o) => sum + o.totalAmount, 0);

    return {
      ...wh,
      monthlyOrders: wh.monthlyOrders > 0 ? wh.monthlyOrders : whOrders.length,
      monthlyRevenue:
        wh.monthlyRevenue > 0
          ? wh.monthlyRevenue
          : inventoryRevenue > 0
            ? inventoryRevenue
            : ordersRevenue,
    };
  });
}

/**
 * Subscribes in real time to `warehouses`, `collectionGroup("inventory")`, and
 * `collectionGroup("orders")` from Firestore, falling back cleanly to sample data
 * when Firebase is unconfigured or the database has no warehouse documents yet.
 */
export function PortalDataProvider({ children }: { children: ReactNode }) {
  const [liveWarehouses, setLiveWarehouses] = useState<Warehouse[] | null>(null);
  const [liveInventory, setLiveInventory] = useState<InventoryItem[]>([]);
  const [liveOrders, setLiveOrders] = useState<MappedOrderWithSort[]>([]);
  const [liveUsers, setLiveUsers] = useState<PortalUser[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured || !db) {
      return;
    }

    const unsubWarehouses = onSnapshot(
      collection(db, "warehouses"),
      (snapshot) => {
        setLiveWarehouses(snapshot.docs.map(mapWarehouseDoc));
        setErrorMessage(null);
      },
      (err) => {
        setErrorMessage(err.message);
      }
    );

    const unsubInventory = onSnapshot(
      collectionGroup(db, "inventory"),
      (snapshot) => {
        setLiveInventory(snapshot.docs.map(mapInventoryDoc));
      },
      (err) => {
        setErrorMessage((prev) => prev ?? err.message);
      }
    );

    const unsubOrders = onSnapshot(
      collectionGroup(db, "orders"),
      (snapshot) => {
        const mapped = snapshot.docs
          .map(mapOrderDoc)
          .sort((a, b) => b.sortMs - a.sortMs);
        setLiveOrders(mapped);
      },
      (err) => {
        setErrorMessage((prev) => prev ?? err.message);
      }
    );

    const unsubUsers = onSnapshot(
      collection(db, "users"),
      (snapshot) => {
        const mapped = snapshot.docs
          .map(mapUserDoc)
          .sort((a, b) => b.sortMs - a.sortMs)
          .map((entry) => entry.user);
        setLiveUsers(mapped);
      },
      (err) => {
        setErrorMessage((prev) => prev ?? err.message);
      }
    );

    return () => {
      unsubWarehouses();
      unsubInventory();
      unsubOrders();
      unsubUsers();
    };
  }, []);

  const value = useMemo<PortalDataContextValue>(() => {
    let connectionState: FirestoreConnectionState;

    if (!isFirebaseConfigured || !db) {
      connectionState = "unconfigured";
    } else if (errorMessage) {
      connectionState = "error";
    } else if (liveWarehouses === null) {
      connectionState = "connecting";
    } else if (liveWarehouses.length === 0) {
      connectionState = "empty";
    } else {
      connectionState = "live";
    }

    const useLiveData = connectionState === "live" && liveWarehouses !== null;
    const rawOrders = useLiveData ? liveOrders.map((o) => o.order) : RECENT_ORDERS;
    const inventory = useLiveData ? liveInventory : INVENTORY_ITEMS;
    const warehouses = useLiveData
      ? enrichWarehouses(liveWarehouses, inventory, rawOrders)
      : WAREHOUSES;

    return {
      warehouses,
      inventory,
      orders: rawOrders,
      users: liveUsers,
      summary: getPortalSummary(warehouses, inventory),
      dataSource: useLiveData ? "firestore" : "sample",
      connectionState,
      errorMessage,
    };
  }, [liveWarehouses, liveInventory, liveOrders, liveUsers, errorMessage]);

  return (
    <PortalDataContext.Provider value={value}>
      {children}
    </PortalDataContext.Provider>
  );
}

export function usePortalData(): PortalDataContextValue {
  const ctx = useContext(PortalDataContext);
  if (!ctx) {
    throw new Error("usePortalData must be used within a PortalDataProvider");
  }
  return ctx;
}

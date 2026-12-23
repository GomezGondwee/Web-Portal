import { NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { getFirebaseAdmin } from "@/lib/firebase-admin";

type AllowedRole = "warehouse_manager" | "admin";

interface ProvisionUserBody {
  name?: string;
  email?: string;
  password?: string;
  phone?: string;
  role?: string;
  warehouseId?: string;
  assignedWarehouseIds?: string[];
  warehouseName?: string;
  warehouseCode?: string;
  location?: string;
}

interface UpdateUserBody {
  uid?: string;
  active?: boolean;
  role?: string;
  assignedWarehouseIds?: string[];
}

function normalizeRole(raw?: string): AllowedRole {
  return raw === "admin" ? "admin" : "warehouse_manager";
}

function normalizeWarehouseIds(
  assignedWarehouseIds?: unknown,
  warehouseId?: unknown
): string[] {
  const list: string[] = [];
  if (Array.isArray(assignedWarehouseIds)) {
    for (const entry of assignedWarehouseIds) {
      if (typeof entry === "string" && entry.trim().length > 0) {
        list.push(entry.trim());
      }
    }
  }
  if (typeof warehouseId === "string" && warehouseId.trim().length > 0) {
    list.push(warehouseId.trim());
  }
  return Array.from(new Set(list));
}

async function requireAdminCaller(request: Request) {
  const authHeader = request.headers.get("authorization") ?? "";
  if (!authHeader.startsWith("Bearer ")) {
    return {
      error: NextResponse.json(
        { error: "Missing Authorization Bearer token. Sign in as an admin first." },
        { status: 401 }
      ),
    };
  }

  const idToken = authHeader.slice("Bearer ".length).trim();
  const { auth, db } = getFirebaseAdmin();

  const decoded = await auth.verifyIdToken(idToken);
  if (decoded.role === "admin") {
    return { auth, db, adminUid: decoded.uid };
  }

  // Fallback check against Firestore users/{uid} in case the bootstrap admin
  // has not had custom claims minted yet.
  const callerDoc = await db.collection("users").doc(decoded.uid).get();
  if (callerDoc.exists && callerDoc.data()?.role === "admin") {
    return { auth, db, adminUid: decoded.uid };
  }

  return {
    error: NextResponse.json(
      { error: "Forbidden: administrator privileges are required." },
      { status: 403 }
    ),
  };
}

/**
 * POST /api/users
 * Server-side user provisioning:
 * 1. Verifies the caller is an authenticated administrator.
 * 2. Creates the Firebase Auth user account.
 * 3. Mirrors `role` and `assignedWarehouseIds` into Firebase Auth custom claims.
 * 4. Writes the user profile document in Firestore `users/{uid}`.
 */
export async function POST(request: Request) {
  try {
    const authResult = await requireAdminCaller(request);
    if ("error" in authResult) {
      return authResult.error;
    }
    const { auth, db, adminUid } = authResult;

    const body = (await request.json()) as ProvisionUserBody;
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const email =
      typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";
    const phone =
      typeof body.phone === "string" && body.phone.trim().length > 0
        ? body.phone.trim()
        : "—";
    const role = normalizeRole(body.role);
    const assignedWarehouseIds = normalizeWarehouseIds(
      body.assignedWarehouseIds,
      body.warehouseId
    );
    const location =
      typeof body.location === "string" ? body.location.trim() : "";

    if (!name || !email || !location) {
      return NextResponse.json(
        { error: "Name, email, and location are required." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters." },
        { status: 400 }
      );
    }

    if (assignedWarehouseIds.length === 0) {
      return NextResponse.json(
        { error: "At least one assigned warehouse ID is required." },
        { status: 400 }
      );
    }

    const userRecord = await auth.createUser({
      email,
      password,
      displayName: name,
    });

    try {
      await auth.setCustomUserClaims(userRecord.uid, {
        role,
        assignedWarehouseIds,
      });

      const primaryWarehouseId = assignedWarehouseIds[0];
      await db
        .collection("users")
        .doc(userRecord.uid)
        .set({
          uid: userRecord.uid,
          name,
          email,
          phone,
          role,
          warehouseId: primaryWarehouseId,
          assignedWarehouseIds,
          warehouseName:
            typeof body.warehouseName === "string" && body.warehouseName.trim()
              ? body.warehouseName.trim()
              : primaryWarehouseId,
          warehouseCode:
            typeof body.warehouseCode === "string" && body.warehouseCode.trim()
              ? body.warehouseCode.trim()
              : primaryWarehouseId.toUpperCase(),
          location,
          active: true,
          createdBy: adminUid,
          createdAt: FieldValue.serverTimestamp(),
        });
    } catch (innerErr) {
      await auth.deleteUser(userRecord.uid).catch(() => undefined);
      throw innerErr;
    }

    return NextResponse.json(
      {
        uid: userRecord.uid,
        email,
        role,
        assignedWarehouseIds,
      },
      { status: 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to provision user.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * PATCH /api/users
 * Updates a user's `active` status, `role`, or `assignedWarehouseIds` in both
 * Firestore `users/{uid}` and Firebase Auth (disabled flag + custom claims).
 */
export async function PATCH(request: Request) {
  try {
    const authResult = await requireAdminCaller(request);
    if ("error" in authResult) {
      return authResult.error;
    }
    const { auth, db } = authResult;

    const body = (await request.json()) as UpdateUserBody;
    const uid = typeof body.uid === "string" ? body.uid.trim() : "";
    if (!uid) {
      return NextResponse.json({ error: "uid is required." }, { status: 400 });
    }

    const userRecord = await auth.getUser(uid);
    const existingClaims = (userRecord.customClaims ?? {}) as {
      role?: AllowedRole;
      assignedWarehouseIds?: string[];
    };

    const nextRole =
      body.role !== undefined ? normalizeRole(body.role) : existingClaims.role ?? "warehouse_manager";
    const nextWarehouseIds =
      body.assignedWarehouseIds !== undefined
        ? normalizeWarehouseIds(body.assignedWarehouseIds)
        : existingClaims.assignedWarehouseIds ?? [];

    const firestoreUpdates: Record<string, unknown> = {};

    if (typeof body.active === "boolean") {
      await auth.updateUser(uid, { disabled: !body.active });
      firestoreUpdates.active = body.active;
    }

    if (body.role !== undefined || body.assignedWarehouseIds !== undefined) {
      await auth.setCustomUserClaims(uid, {
        role: nextRole,
        assignedWarehouseIds: nextWarehouseIds,
      });
      firestoreUpdates.role = nextRole;
      firestoreUpdates.assignedWarehouseIds = nextWarehouseIds;
      if (nextWarehouseIds.length > 0) {
        firestoreUpdates.warehouseId = nextWarehouseIds[0];
      }
    }

    if (Object.keys(firestoreUpdates).length > 0) {
      await db.collection("users").doc(uid).set(firestoreUpdates, { merge: true });
    }

    return NextResponse.json({
      uid,
      role: nextRole,
      assignedWarehouseIds: nextWarehouseIds,
      active: typeof body.active === "boolean" ? body.active : !userRecord.disabled,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to update user.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { onAuthStateChanged, type User as FirebaseUser } from "firebase/auth";
import { usePortalData } from "@/components/PortalDataProvider";
import { auth, isFirebaseConfigured } from "@/lib/firebase";
import {
  getWarehouseById,
  type PortalUser,
  type UserRole,
} from "@/lib/inventory-data";

export default function UsersPage() {
  const { warehouses, users } = usePortalData();

  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState<UserRole>("warehouse_manager");
  const [warehouseId, setWarehouseId] = useState(warehouses[0]?.id ?? "");
  const [location, setLocation] = useState(warehouses[0]?.region ?? "");

  const [submitting, setSubmitting] = useState(false);
  const [togglingUid, setTogglingUid] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [warehouseFilter, setWarehouseFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    if (!auth) return;
    return onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
    });
  }, []);

  const effectiveWarehouseId = warehouseId || warehouses[0]?.id || "";
  const selectedWarehouse = getWarehouseById(effectiveWarehouseId, warehouses);

  const handleWarehouseChange = (nextId: string) => {
    setWarehouseId(nextId);
    const matched = getWarehouseById(nextId, warehouses);
    if (matched) {
      setLocation(matched.region);
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedLocation = (location || selectedWarehouse?.region || "").trim();

    if (!trimmedName || !trimmedEmail || !trimmedLocation) {
      setFormError("Please fill in full name, login email, and location.");
      return;
    }

    if (password.length < 6) {
      setFormError("Password must be at least 6 characters for Firebase Auth.");
      return;
    }

    if (password !== confirmPassword) {
      setFormError("Passwords do not match.");
      return;
    }

    if (!effectiveWarehouseId) {
      setFormError("Please select a warehouse to assign this user.");
      return;
    }

    if (!isFirebaseConfigured || !auth?.currentUser) {
      setFormError("Sign in as an administrator above before provisioning users.");
      return;
    }

    setSubmitting(true);
    try {
      const idToken = await auth.currentUser.getIdToken();
      const response = await fetch("/api/users", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          name: trimmedName,
          email: trimmedEmail,
          password,
          phone: phone.trim() || "—",
          role,
          warehouseId: effectiveWarehouseId,
          assignedWarehouseIds: [effectiveWarehouseId],
          warehouseName: selectedWarehouse?.name ?? effectiveWarehouseId,
          warehouseCode:
            selectedWarehouse?.code ?? effectiveWarehouseId.toUpperCase(),
          location: trimmedLocation,
        }),
      });

      const payload = (await response.json()) as {
        error?: string;
        uid?: string;
        email?: string;
        role?: string;
        assignedWarehouseIds?: string[];
      };

      if (!response.ok) {
        throw new Error(payload.error ?? "Failed to provision user.");
      }

      setFormSuccess(
        `Provisioned ${trimmedName} (${payload.email}) with claims role="${payload.role}" and assignedWarehouseIds=[${(payload.assignedWarehouseIds ?? []).join(", ")}].`
      );
      setName("");
      setEmail("");
      setPhone("");
      setPassword("");
      setConfirmPassword("");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Failed to register user.";
      setFormError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (user: PortalUser) => {
    if (!auth?.currentUser) {
      setFormError("Sign in as an administrator above to modify user access.");
      return;
    }
    setTogglingUid(user.uid);
    setFormError(null);
    try {
      const idToken = await auth.currentUser.getIdToken();
      const response = await fetch("/api/users", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          uid: user.uid,
          active: !user.active,
        }),
      });

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(payload.error ?? "Failed to update user status.");
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to update user status."
      );
    } finally {
      setTogglingUid(null);
    }
  };

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (
        warehouseFilter !== "all" &&
        u.warehouseId !== warehouseFilter &&
        !u.assignedWarehouseIds.includes(warehouseFilter)
      ) {
        return false;
      }
      if (statusFilter === "active" && !u.active) return false;
      if (statusFilter === "disabled" && u.active) return false;
      if (
        q &&
        !u.name.toLowerCase().includes(q) &&
        !u.email.toLowerCase().includes(q) &&
        !u.location.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [users, searchQuery, warehouseFilter, statusFilter]);

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">
            Users &amp; Warehouse Access
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Server-side provisioning mirrors <code className="font-mono text-red-700">role</code> and{" "}
            <code className="font-mono text-red-700">assignedWarehouseIds</code> into Firebase Auth custom claims for the Android inventory app.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {users.filter((u) => u.active).length} Active
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 font-medium text-orange-700">
            <span className="h-2 w-2 rounded-full bg-orange-500" />
            {users.filter((u) => !u.active).length} Disabled
          </span>
        </div>
      </div>

      {!currentUser && (
        <section
          aria-label="Administrator session required"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-200 bg-orange-50 px-5 py-3.5 text-sm text-orange-800"
        >
          <span>Sign in as an administrator to provision or update users.</span>
          <Link
            href="/login"
            className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-red-700"
          >
            Go to Admin Login
          </Link>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        <section
          aria-label="Register warehouse user"
          className="rounded-xl border border-red-100 bg-white p-6 shadow-2xs lg:col-span-5"
        >
          <div className="border-b border-red-100 pb-4">
            <h2 className="text-base font-semibold text-zinc-900">
              Register New User
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Calls <code className="font-mono text-red-700">POST /api/users</code> to create Auth user, set custom claims, and save{" "}
              <code className="font-mono text-red-700">users/&#123;uid&#125;</code>.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="user-name"
                className="block text-xs font-medium text-zinc-700"
              >
                Full Name (Mobile Display Name)
              </label>
              <input
                id="user-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Chimwemwe Banda"
                className="mt-1 w-full rounded-lg border border-red-100 bg-red-50/30 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-red-400"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="user-email"
                  className="block text-xs font-medium text-zinc-700"
                >
                  Login Email (Mobile App)
                </label>
                <input
                  id="user-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="manager@warehouse.mw"
                  className="mt-1 w-full rounded-lg border border-red-100 bg-red-50/30 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-red-400"
                />
              </div>

              <div>
                <label
                  htmlFor="user-phone"
                  className="block text-xs font-medium text-zinc-700"
                >
                  Phone Number
                </label>
                <input
                  id="user-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+265 999 000 000"
                  className="mt-1 w-full rounded-lg border border-red-100 bg-red-50/30 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-red-400"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="user-warehouse"
                  className="block text-xs font-medium text-zinc-700"
                >
                  Assigned Warehouse
                </label>
                <select
                  id="user-warehouse"
                  value={effectiveWarehouseId}
                  onChange={(e) => handleWarehouseChange(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-red-100 bg-red-50/30 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-red-400"
                >
                  {warehouses.map((wh) => (
                    <option key={wh.id} value={wh.id}>
                      {wh.name} ({wh.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="user-role"
                  className="block text-xs font-medium text-zinc-700"
                >
                  Role (Auth Claim)
                </label>
                <select
                  id="user-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="mt-1 w-full rounded-lg border border-red-100 bg-red-50/30 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-red-400"
                >
                  <option value="warehouse_manager">Warehouse Manager</option>
                  <option value="admin">Administrator</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="user-location"
                className="block text-xs font-medium text-zinc-700"
              >
                Warehouse / Duty Location
              </label>
              <input
                id="user-location"
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Lilongwe Industrial Area"
                className="mt-1 w-full rounded-lg border border-red-100 bg-red-50/30 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-red-400"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="user-password"
                  className="block text-xs font-medium text-zinc-700"
                >
                  Mobile Login Password
                </label>
                <input
                  id="user-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="mt-1 w-full rounded-lg border border-red-100 bg-red-50/30 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-red-400"
                />
              </div>

              <div>
                <label
                  htmlFor="user-confirm-password"
                  className="block text-xs font-medium text-zinc-700"
                >
                  Confirm Password
                </label>
                <input
                  id="user-confirm-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="mt-1 w-full rounded-lg border border-red-100 bg-red-50/30 px-3 py-2 text-sm text-zinc-900 outline-none focus:border-red-400"
                />
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-zinc-600">
                <input
                  type="checkbox"
                  checked={showPassword}
                  onChange={(e) => setShowPassword(e.target.checked)}
                  className="rounded border-red-200 text-red-600 focus:ring-red-500"
                />
                Show password
              </label>
              <span className="text-[11px] text-zinc-400">
                Mirrors claims to Firebase Auth
              </span>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
              >
                {formError}
              </div>
            )}

            {formSuccess && (
              <div
                role="status"
                className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700"
              >
                {formSuccess}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Provisioning User..." : "Register Warehouse User"}
            </button>
          </form>
        </section>

        <section
          aria-label="Registered users"
          className="flex flex-col rounded-xl border border-red-100 bg-white shadow-2xs lg:col-span-7"
        >
          <div className="border-b border-red-100 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-zinc-900">
                  Registered Users ({filteredUsers.length})
                </h2>
                <p className="text-xs text-zinc-500">
                  Synced in real time from Firestore{" "}
                  <code className="font-mono text-red-700">users</code> collection.
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-2.5">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, email, or location..."
                aria-label="Search registered users"
                className="min-w-[180px] flex-1 rounded-lg border border-red-100 bg-red-50/30 px-3 py-1.5 text-sm text-zinc-900 outline-none focus:border-red-400"
              />

              <select
                value={warehouseFilter}
                onChange={(e) => setWarehouseFilter(e.target.value)}
                aria-label="Filter users by warehouse"
                className="rounded-lg border border-red-100 bg-red-50/30 px-3 py-1.5 text-sm text-zinc-900 outline-none focus:border-red-400"
              >
                <option value="all">All Warehouses</option>
                {warehouses.map((wh) => (
                  <option key={wh.id} value={wh.id}>
                    {wh.name}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter users by status"
                className="rounded-lg border border-red-100 bg-red-50/30 px-3 py-1.5 text-sm text-zinc-900 outline-none focus:border-red-400"
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="disabled">Disabled</option>
              </select>
            </div>
          </div>

          <div className="flex-1 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-red-100 bg-red-50/40 text-xs uppercase text-zinc-500">
                <tr>
                  <th className="px-5 py-3 font-medium">User</th>
                  <th className="px-5 py-3 font-medium">Warehouse &amp; Location</th>
                  <th className="px-5 py-3 font-medium">Role</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-red-50">
                {filteredUsers.map((u) => {
                  const wh = getWarehouseById(u.warehouseId, warehouses);
                  return (
                    <tr key={u.uid} className="hover:bg-red-50/25">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-zinc-900">{u.name}</p>
                        <p className="text-xs text-zinc-500">{u.email}</p>
                        {u.phone !== "—" && (
                          <p className="font-mono text-[11px] text-zinc-400">
                            {u.phone}
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-zinc-800">
                          {wh?.name ?? (u.warehouseName || u.warehouseId)}
                        </p>
                        <p className="text-xs text-zinc-500">{u.location}</p>
                        {u.assignedWarehouseIds.length > 0 && (
                          <p className="font-mono text-[11px] text-zinc-400">
                            claims: [{u.assignedWarehouseIds.join(", ")}]
                          </p>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            u.role === "admin"
                              ? "border-red-200 bg-red-50 text-red-700"
                              : "border-zinc-200 bg-zinc-50 text-zinc-700"
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            u.active
                              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                              : "border-orange-200 bg-orange-50 text-orange-700"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              u.active ? "bg-emerald-500" : "bg-orange-500"
                            }`}
                          />
                          {u.active ? "Active" : "Disabled"}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          disabled={togglingUid === u.uid}
                          onClick={() => handleToggleActive(u)}
                          className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
                        >
                          {togglingUid === u.uid
                            ? "Saving..."
                            : u.active
                              ? "Disable"
                              : "Activate"}
                        </button>
                      </td>
                    </tr>
                  );
                })}

                {filteredUsers.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-10 text-center text-sm text-zinc-500"
                    >
                      {users.length === 0
                        ? "No users registered in Firestore yet. Use the form to register your first warehouse manager."
                        : "No users match the current search or filters."}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}

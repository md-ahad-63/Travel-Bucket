"use client";

import React, { useState, useEffect } from "react";
import {
  Users,
  BarChart3,
  Shield,
  Ban,
  CheckCircle2,
  Plus,
  Trash2,
  UserCheck,
  UserX,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiRequest } from "@/lib/api";
import { useRouter } from "next/navigation";

export default function AdminPanelPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [tab, setTab] = useState<"users" | "stats">("users");
  const [users, setUsers] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  
  // Create user dialog
  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    role: "user",
  });
  const [createLoading, setCreateLoading] = useState(false);
  const [createError, setCreateError] = useState("");

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      setUser(userData);

      // Check if user is admin
      if (userData.role === "admin") {
        setIsAdmin(true);
        fetchAdminData(userData.id);
      } else {
        setIsAdmin(false);
        setLoading(false);
      }
    }
  }, []);

  const fetchAdminData = async (adminId: number) => {
    setLoading(true);
    try {
      // Fetch users
      const usersRes = await apiRequest(
        `/admin/users.php?admin_id=${adminId}&limit=100`
      );
      if (usersRes.success && usersRes.data?.users) {
        setUsers(usersRes.data.users);
      }

      // Fetch statistics
      try {
        const statsRes = await apiRequest(`/admin/statistics.php?admin_id=${adminId}`);
        if (statsRes.success) {
          setStats(statsRes.data);
        }
      } catch (err) {
        // Continue if stats not available
      }
    } catch (error) {
      console.error("Error fetching admin data:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    
    setCreateError("");
    setCreateLoading(true);

    try {
      const res = await apiRequest("/admin/create_user.php", {
        method: "POST",
        body: JSON.stringify({
          admin_id: user.id,
          name: createForm.name,
          email: createForm.email,
          password: createForm.password,
          phone: createForm.phone,
          role: createForm.role,
        }),
      });

      if (res.success) {
        setCreateOpen(false);
        setCreateForm({ name: "", email: "", password: "", phone: "", role: "user" });
        await fetchAdminData(user.id);
      } else {
        setCreateError(res.message || "Failed to create user");
      }
    } catch (error: any) {
      setCreateError(error?.message || "Error creating user");
    } finally {
      setCreateLoading(false);
    }
  };

  const handleDeleteUser = async (targetUserId: number) => {
    if (!user || !isAdmin) return;
    
    if (!confirm("Are you sure you want to delete this user? This cannot be undone.")) {
      return;
    }

    try {
      const res = await apiRequest("/admin/delete_user.php", {
        method: "DELETE",
        body: JSON.stringify({
          admin_id: user.id,
          target_user_id: targetUserId,
        }),
      });

      if (res.success) {
        await fetchAdminData(user.id);
      } else {
        alert(res.message || "Failed to delete user");
      }
    } catch (error) {
      console.error("Error deleting user:", error);
      alert("Error deleting user");
    }
  };

  const handleToggleUserRole = async (targetUserId: number, newRole: string) => {
    if (!user || !isAdmin) return;

    try {
      const res = await apiRequest("/admin/promote_user.php", {
        method: "POST",
        body: JSON.stringify({
          admin_id: user.id,
          target_user_id: targetUserId,
          role: newRole,
        }),
      });

      if (res.success) {
        await fetchAdminData(user.id);
      } else {
        alert(res.message || "Failed to update user role");
      }
    } catch (error) {
      console.error("Error updating user role:", error);
      alert("Error updating user role");
    }
  };

  const handleToggleUserStatus = async (targetUserId: number, newStatus: string) => {
    if (!user || !isAdmin) return;

    try {
      await apiRequest("/users/toggle_status.php", {
        method: "POST",
        body: JSON.stringify({
          admin_id: user.id,
          target_user_id: targetUserId,
          status: newStatus,
        }),
      });

      await fetchAdminData(user.id);
    } catch (error) {
      console.error("Error updating user status:", error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6 text-center">
        <Shield className="size-12 mx-auto text-gray-300 mb-3" />
        <p className="text-gray-500">You don't have permission to access this page</p>
        <Button
          onClick={() => router.push("/dashboard")}
          className="mt-4 bg-emerald-600 hover:bg-emerald-700"
        >
          Go to Dashboard
        </Button>
      </div>
    );
  }

  const filtered = users.filter((u) => {
    const matchSearch =
      u.name?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || u.status === statusFilter;
    return matchSearch && matchStatus;
  });

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Admin Panel</h1>
        <p className="text-sm text-gray-500 mt-1">
          Manage users and view platform statistics
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-gray-200">
        <button
          onClick={() => setTab("stats")}
          className={`px-4 py-3 font-medium text-sm transition border-b-2 ${
            tab === "stats"
              ? "border-emerald-600 text-emerald-600"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          <BarChart3 className="inline size-4 mr-2" />
          Statistics
        </button>
        <button
          onClick={() => setTab("users")}
          className={`px-4 py-3 font-medium text-sm transition border-b-2 ${
            tab === "users"
              ? "border-emerald-600 text-emerald-600"
              : "border-transparent text-gray-500 hover:text-gray-700"
          }`}
        >
          <Users className="inline size-4 mr-2" />
          Users
        </button>
      </div>

      {/* Statistics Tab */}
      {tab === "stats" && stats && (
        <div className="space-y-6">
          {/* Overview Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-lg ring-1 ring-gray-100 p-5">
              <p className="text-xs text-gray-500 uppercase font-semibold">Total Users</p>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {stats.users?.total || 0}
              </p>
              <p className="text-xs text-gray-400 mt-2">
                {stats.users?.admins || 0} admins • {stats.users?.regular_users || 0} users
              </p>
            </div>

            <div className="bg-white rounded-lg ring-1 ring-gray-100 p-5">
              <p className="text-xs text-gray-500 uppercase font-semibold">Total Destinations</p>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {stats.destinations?.total || 0}
              </p>
              <p className="text-xs text-gray-400 mt-2">
                ✅ {stats.destinations?.visited || 0} visited
              </p>
            </div>

            <div className="bg-white rounded-lg ring-1 ring-gray-100 p-5">
              <p className="text-xs text-gray-500 uppercase font-semibold">Countries Covered</p>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {stats.countries || 0}
              </p>
              <p className="text-xs text-gray-400 mt-2">
                Unique destinations
              </p>
            </div>

            <div className="bg-white rounded-lg ring-1 ring-gray-100 p-5">
              <p className="text-xs text-gray-500 uppercase font-semibold">Avg Rating</p>
              <p className="text-2xl font-bold text-slate-900 mt-2">
                {(stats.reviews?.average_rating || 0).toFixed(1)} ⭐
              </p>
              <p className="text-xs text-gray-400 mt-2">
                From {stats.reviews?.total || 0} reviews
              </p>
            </div>
          </div>

          {/* Detailed Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Destinations Breakdown */}
            <div className="bg-white rounded-lg ring-1 ring-gray-100 p-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-4">📍 Destinations</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <p className="text-gray-600">Total</p>
                  <p className="font-bold text-lg text-slate-900">{stats.destinations?.total || 0}</p>
                </div>
                <div className="flex justify-between items-center">
                  <p className="text-gray-600">Visited</p>
                  <p className="font-semibold text-green-600">{stats.destinations?.visited || 0}</p>
                </div>
                <div className="flex justify-between items-center">
                  <p className="text-gray-600">Planned</p>
                  <p className="font-semibold text-yellow-600">{(stats.destinations?.total || 0) - (stats.destinations?.visited || 0)}</p>
                </div>
              </div>
            </div>

            {/* Travel Plans Breakdown */}
            <div className="bg-white rounded-lg ring-1 ring-gray-100 p-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-4">✈️ Travel Plans</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <p className="text-gray-600">Total Plans</p>
                  <p className="font-bold text-lg text-slate-900">{stats.travel_plans?.total || 0}</p>
                </div>
                <div className="flex justify-between items-center">
                  <p className="text-gray-600">Completed</p>
                  <p className="font-semibold text-green-600">{stats.travel_plans?.completed || 0}</p>
                </div>
                <div className="flex justify-between items-center">
                  <p className="text-gray-600">In Progress</p>
                  <p className="font-semibold text-blue-600">{(stats.travel_plans?.total || 0) - (stats.travel_plans?.completed || 0)}</p>
                </div>
              </div>
            </div>

            {/* Reviews & Ratings */}
            <div className="bg-white rounded-lg ring-1 ring-gray-100 p-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-4">⭐ Reviews & Ratings</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <p className="text-gray-600">Total Reviews</p>
                  <p className="font-bold text-lg text-slate-900">{stats.reviews?.total || 0}</p>
                </div>
                <div className="flex justify-between items-center">
                  <p className="text-gray-600">Average Rating</p>
                  <p className="font-semibold text-amber-600">{(stats.reviews?.average_rating || 0).toFixed(2)}/5.0</p>
                </div>
              </div>
            </div>

            {/* Memories & Collections */}
            <div className="bg-white rounded-lg ring-1 ring-gray-100 p-6">
              <h3 className="text-sm font-semibold text-slate-900 mb-4">💭 Memories</h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <p className="text-gray-600">Total Memories</p>
                  <p className="font-bold text-lg text-slate-900">{stats.memories?.total || 0}</p>
                </div>
                <div className="flex justify-between items-center">
                  <p className="text-gray-600">User Collections</p>
                  <p className="font-semibold text-purple-600">{Math.ceil((stats.memories?.total || 0) / (stats.users?.regular_users || 1))}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Summary Section */}
          <div className="bg-gradient-to-r from-emerald-50 to-blue-50 rounded-lg ring-1 ring-emerald-100 p-6">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">📊 Platform Summary</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-gray-600">Avg Destinations/User</p>
                <p className="text-lg font-bold text-slate-900 mt-1">
                  {stats.users?.regular_users ? (stats.destinations?.total / stats.users.regular_users).toFixed(1) : 0}
                </p>
              </div>
              <div>
                <p className="text-gray-600">Visited %</p>
                <p className="text-lg font-bold text-green-600 mt-1">
                  {stats.destinations?.total ? ((stats.destinations.visited / stats.destinations.total) * 100).toFixed(0) : 0}%
                </p>
              </div>
              <div>
                <p className="text-gray-600">Countries Covered</p>
                <p className="text-lg font-bold text-slate-900 mt-1">{stats.countries || 0}</p>
              </div>
              <div>
                <p className="text-gray-600">Active Users</p>
                <p className="text-lg font-bold text-slate-900 mt-1">{stats.users?.regular_users || 0}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Users Tab */}
      {tab === "users" && (
        <div className="space-y-6">
          {/* Create User Button */}
          <div className="flex gap-3">
            <Button
              onClick={() => setCreateOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-700 gap-2"
            >
              <Plus className="size-4" />
              Create User
            </Button>
          </div>

          {/* Create User Dialog */}
          {createOpen && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[90vh] overflow-y-auto">
                <h2 className="text-xl font-semibold text-slate-900 mb-4">Create New User</h2>
                {createError && (
                  <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded mb-4 text-sm">
                    {createError}
                  </div>
                )}
                <form onSubmit={handleCreateUser} className="space-y-4">
                  <div>
                    <label className="text-sm font-medium text-slate-700">Full Name *</label>
                    <Input
                      required
                      value={createForm.name}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, name: e.target.value })
                      }
                      placeholder="John Doe"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-slate-700">Email *</label>
                    <Input
                      required
                      type="email"
                      value={createForm.email}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, email: e.target.value })
                      }
                      placeholder="john@example.com"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-slate-700">Password *</label>
                    <Input
                      required
                      type="password"
                      value={createForm.password}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, password: e.target.value })
                      }
                      placeholder="••••••••"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-slate-700">Phone</label>
                    <Input
                      value={createForm.phone}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, phone: e.target.value })
                      }
                      placeholder="+1234567890"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-slate-700">Role</label>
                    <select
                      value={createForm.role}
                      onChange={(e) =>
                        setCreateForm({ ...createForm, role: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="user">Regular User</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div className="flex gap-2 pt-4">
                    <Button
                      type="submit"
                      disabled={createLoading}
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                    >
                      {createLoading ? "Creating..." : "Create User"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setCreateOpen(false)}
                      className="flex-1"
                    >
                      Cancel
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="flex gap-3 flex-col sm:flex-row">
            <Input
              placeholder="Search users by name or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex-1"
            />
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-lg border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="blocked">Blocked</option>
            </select>
          </div>

          {/* Users Table */}
          <div className="bg-white rounded-lg ring-1 ring-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-100">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                      Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                      Email
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                      Role
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-semibold text-gray-600 uppercase">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                        No users found
                      </td>
                    </tr>
                  ) : (
                    filtered.map((u) => (
                      <tr key={u.id} className="hover:bg-gray-50 transition">
                        <td className="px-6 py-3 text-sm font-medium text-slate-900">
                          {u.name}
                        </td>
                        <td className="px-6 py-3 text-sm text-gray-600">{u.email}</td>
                        <td className="px-6 py-3 text-sm">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              u.role === "admin"
                                ? "bg-purple-50 text-purple-700"
                                : "bg-gray-100 text-gray-700"
                            }`}
                          >
                            {u.role === "admin" && <Shield className="size-3" />}
                            {u.role === "admin" ? "Admin" : "User"}
                          </span>
                        </td>
                        <td className="px-6 py-3 text-sm">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                              u.status === "active"
                                ? "bg-green-50 text-green-700"
                                : u.status === "blocked"
                                ? "bg-red-50 text-red-700"
                                : "bg-yellow-50 text-yellow-700"
                            }`}
                          >
                            {u.status === "active" && (
                              <CheckCircle2 className="size-3" />
                            )}
                            {u.status === "blocked" && (
                              <Ban className="size-3" />
                            )}
                            {u.status.charAt(0).toUpperCase() + u.status.slice(1)}
                          </span>
                        </td>
                        <td className="px-6 py-3 text-sm">
                          <div className="flex gap-2 flex-wrap">
                            {/* Role Toggle */}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                handleToggleUserRole(
                                  u.id,
                                  u.role === "admin" ? "user" : "admin"
                                )
                              }
                              className={`h-7 text-xs ${
                                u.role === "admin"
                                  ? "text-purple-600 hover:text-purple-700"
                                  : "text-blue-600 hover:text-blue-700"
                              }`}
                              title={u.role === "admin" ? "Demote to User" : "Promote to Admin"}
                            >
                              {u.role === "admin" ? (
                                <UserX className="size-3" />
                              ) : (
                                <UserCheck className="size-3" />
                              )}
                            </Button>

                            {/* Status Toggle */}
                            {u.status !== "blocked" && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  handleToggleUserStatus(u.id, "blocked")
                                }
                                className="text-red-600 hover:text-red-700 h-7"
                                title="Block User"
                              >
                                <Ban className="size-3" />
                              </Button>
                            )}
                            {u.status === "blocked" && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() =>
                                  handleToggleUserStatus(u.id, "active")
                                }
                                className="text-emerald-600 hover:text-emerald-700 h-7"
                                title="Unblock User"
                              >
                                <CheckCircle2 className="size-3" />
                              </Button>
                            )}

                            {/* Delete */}
                            {u.id !== user.id && (
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleDeleteUser(u.id)}
                                className="text-red-600 hover:text-red-700 h-7"
                                title="Delete User"
                              >
                                <Trash2 className="size-3" />
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

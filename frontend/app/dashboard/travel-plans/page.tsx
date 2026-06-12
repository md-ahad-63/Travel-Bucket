"use client";

import React, { useState, useEffect } from "react";
import {
  CalendarDays,
  MapPin,
  Plus,
  Trash2,
  Eye,
  Edit2,
} from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { apiRequest } from "@/lib/api";
import DeleteConfirmDialog from "@/components/DeleteConfirmDialog";

export default function TravelPlansPage() {
  const [user, setUser] = useState<any>(null);
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<any>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    description: "",
    start_date: "",
    end_date: "",
    budget: "",
  });

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      setUser(userData);
      fetchPlans(userData.id);
    }
  }, []);

  const fetchPlans = async (userId: number) => {
    setLoading(true);
    try {
      const res = await apiRequest(`/travel-plans/get_all.php?user_id=${userId}`);
      if (res.success && res.data?.plans) {
        setPlans(res.data.plans);
      } else {
        setPlans([]);
      }
    } catch (error) {
      console.error("Error fetching plans:", error);
      setPlans([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAddPlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      const res = await apiRequest("/travel-plans/create.php", {
        method: "POST",
        body: JSON.stringify({
          user_id: user.id,
          name: formData.name,
          description: formData.description,
          start_date: formData.start_date,
          end_date: formData.end_date,
          budget: formData.budget || 0,
          status: "planning",
        }),
      });

      if (res.success) {
        setPlans([res.data, ...plans]);
        setAddOpen(false);
        setFormData({ name: "", description: "", start_date: "", end_date: "", budget: "" });
      }
    } catch (error) {
      console.error("Error creating plan:", error);
    }
  };

  const handleDeletePlan = async () => {
    if (!selectedPlan || !user) return;

    try {
      const res = await apiRequest("/travel-plans/delete.php", {
        method: "DELETE",
        body: JSON.stringify({
          id: selectedPlan.id,
          user_id: user.id,
        }),
      });

      if (res.success) {
        setPlans(plans.filter((p) => p.id !== selectedPlan.id));
        setDeleteOpen(false);
        setSelectedPlan(null);
      }
    } catch (error) {
      console.error("Error deleting plan:", error);
    }
  };

  const filtered = plans.filter(
    (p) =>
      p.name?.toLowerCase().includes(search.toLowerCase()) ||
      p.description?.toLowerCase().includes(search.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case "completed":
        return "bg-green-50 text-green-700";
      case "ongoing":
        return "bg-blue-50 text-blue-600";
      case "planning":
        return "bg-amber-50 text-amber-600";
      default:
        return "bg-gray-50 text-gray-600";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Title & Add Button */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Travel Plans</h1>
          <p className="text-sm text-gray-500 mt-1">
            Create and manage your travel itineraries
          </p>
        </div>
        <Button
          onClick={() => setAddOpen(!addOpen)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
        >
          <Plus className="size-4" />
          New Plan
        </Button>
      </div>

      {/* Add Plan Form */}
      {addOpen && (
        <div className="bg-white rounded-lg ring-1 ring-gray-100 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">Create Travel Plan</h2>
          <form onSubmit={handleAddPlan} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                placeholder="Plan name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
              <Input
                placeholder="Budget (optional)"
                type="number"
                value={formData.budget}
                onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
              />
            </div>
            <textarea
              className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm text-slate-900"
              placeholder="Description"
              rows={2}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                type="date"
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                required
              />
              <Input
                type="date"
                value={formData.end_date}
                onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                required
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700">
                Create Plan
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setAddOpen(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Search */}
      <Input
        placeholder="Search plans..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-sm h-10"
      />

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <CalendarDays className="size-12 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500">
              {plans.length === 0
                ? "No travel plans yet. Create your first plan to get started!"
                : "No plans matching your search."}
            </p>
          </div>
        ) : (
          filtered.map((plan) => (
            <div
              key={plan.id}
              className="rounded-xl bg-white ring-1 ring-gray-100 overflow-hidden hover:shadow-md transition"
            >
              <div className="p-5 space-y-3">
                {/* Header */}
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <h3 className="text-lg font-semibold text-slate-900 truncate">
                      {plan.name}
                    </h3>
                    <p className="text-sm text-gray-400 line-clamp-2 mt-1">
                      {plan.description}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 capitalize ${getStatusColor(
                      plan.status
                    )}`}
                  >
                    {plan.status}
                  </span>
                </div>

                {/* Date & Budget */}
                <div className="space-y-2 text-sm text-gray-500">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="size-4" />
                    {new Date(plan.start_date).toLocaleDateString()} -{" "}
                    {new Date(plan.end_date).toLocaleDateString()}
                  </div>
                  {plan.budget && (
                    <div className="flex items-center gap-2">
                      <span>Budget: Tk {parseFloat(plan.budget).toFixed(2)}</span>
                    </div>
                  )}
                  {plan.destinations_count > 0 && (
                    <div className="flex items-center gap-2">
                      <MapPin className="size-4" />
                      {plan.destinations_count} destination{plan.destinations_count !== 1 ? "s" : ""}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 flex-1 h-8"
                    asChild
                  >
                    <Link href={`/dashboard/travel-plans/${plan.id}`}>
                      <Eye className="size-3.5" />
                      View
                    </Link>
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="gap-1.5 h-8"
                    onClick={() => {
                      setSelectedPlan(plan);
                      setDeleteOpen(true);
                    }}
                  >
                    <Trash2 className="size-3.5 text-red-500" />
                  </Button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        name={selectedPlan?.name || ""}
        onConfirm={handleDeletePlan}
      />
    </div>
  );
}

"use client";

import React, { useState, useEffect } from "react";
import {
  ArrowLeft,
  Plus,
  Trash2,
  MapPin,
  Calendar,
} from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useParams } from "next/navigation";
import { apiRequest } from "@/lib/api";

export default function TravelPlanDetailPage() {
  const params = useParams();
  const planId = params.id as string;
  const [user, setUser] = useState<any>(null);
  const [plan, setPlan] = useState<any>(null);
  const [destinations, setDestinations] = useState<any[]>([]);
  const [availableDestinations, setAvailableDestinations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDestId, setSelectedDestId] = useState("");

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      setUser(userData);
      fetchPlanData(userData.id);
      fetchUserDestinations(userData.id);
    }
  }, []);

  const fetchPlanData = async (userId: number) => {
    try {
      const res = await apiRequest(
        `/travel-plans/get_one.php?id=${planId}&user_id=${userId}`
      );
      if (res.success) {
        setPlan(res.data);
        setDestinations(res.data.destinations || []);
      }
    } catch (error) {
      console.error("Error fetching plan:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUserDestinations = async (userId: number) => {
    try {
      const res = await apiRequest(`/destinations/get_all.php?user_id=${userId}&limit=200`);
      if (res.success) {
        setAvailableDestinations(res.data.destinations);
      }
    } catch (error) {
      console.error("Error fetching destinations:", error);
    }
  };

  const handleAddDestination = async () => {
    if (!selectedDestId || !user || !plan) return;

    try {
      await apiRequest("/travel-plans/add-destination.php", {
        method: "POST",
        body: JSON.stringify({
          travel_plan_id: plan.id,
          destination_id: parseInt(selectedDestId),
          user_id: user.id,
        }),
      });

      // Refresh plan data
      await fetchPlanData(user.id);
      setSelectedDestId("");
    } catch (error) {
      console.error("Error adding destination:", error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="px-4 sm:px-6 lg:px-8 py-6">
        <p className="text-gray-500">Plan not found</p>
      </div>
    );
  }

  const unaddedDestinations = availableDestinations.filter(
    (d) => !destinations.find((pd) => pd.id === d.id)
  );

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Back Button */}
      <Link href="/dashboard/travel-plans">
        <Button variant="outline" className="gap-2">
          <ArrowLeft className="size-4" />
          Back to Plans
        </Button>
      </Link>

      {/* Plan Header */}
      <div className="bg-white rounded-lg ring-1 ring-gray-100 p-6">
        <h1 className="text-3xl font-bold text-slate-900">{plan.name}</h1>
        <p className="text-gray-500 mt-2">{plan.description}</p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
          <div>
            <p className="text-xs text-gray-400 uppercase">Start Date</p>
            <p className="text-lg font-semibold text-slate-900 mt-1">
              {new Date(plan.start_date).toLocaleDateString()}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase">End Date</p>
            <p className="text-lg font-semibold text-slate-900 mt-1">
              {new Date(plan.end_date).toLocaleDateString()}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase">Budget</p>
            <p className="text-lg font-semibold text-slate-900 mt-1">
              Tk {plan.budget ? parseFloat(plan.budget).toFixed(2) : "N/A"}
            </p>
          </div>
          <div>
            <p className="text-xs text-gray-400 uppercase">Status</p>
            <p className="text-lg font-semibold text-slate-900 mt-1 capitalize">
              {plan.status}
            </p>
          </div>
        </div>
      </div>

      {/* Add Destination */}
      {unaddedDestinations.length > 0 && (
        <div className="bg-white rounded-lg ring-1 ring-gray-100 p-6 space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">
            Add Destination to Plan
          </h2>
          <div className="flex gap-2">
            <select
              value={selectedDestId}
              onChange={(e) => setSelectedDestId(e.target.value)}
              className="flex-1 px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
            >
              <option value="">Select a destination...</option>
              {unaddedDestinations.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.city}, {d.country}
                </option>
              ))}
            </select>
            <Button
              onClick={handleAddDestination}
              disabled={!selectedDestId}
              className="bg-emerald-600 hover:bg-emerald-700 gap-2"
            >
              <Plus className="size-4" />
              Add
            </Button>
          </div>
        </div>
      )}

      {/* Destinations List */}
      <div>
        <h2 className="text-lg font-semibold text-slate-900 mb-4">
          Destinations in Plan ({destinations.length})
        </h2>

        {destinations.length === 0 ? (
          <div className="bg-white rounded-lg ring-1 ring-gray-100 p-8 text-center">
            <MapPin className="size-12 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500">No destinations added yet</p>
          </div>
        ) : (
          <div className="space-y-3">
            {destinations.map((dest, idx) => (
              <div
                key={dest.id}
                className="bg-white rounded-lg ring-1 ring-gray-100 p-4 flex items-center gap-4 hover:shadow-md transition"
              >
                <div className="size-10 rounded-lg bg-emerald-100 flex items-center justify-center font-semibold text-emerald-600 shrink-0">
                  {idx + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-slate-900">{dest.city}</h3>
                  <p className="text-sm text-gray-500">{dest.country}</p>
                </div>
                {dest.status && (
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-gray-100 text-gray-600 capitalize">
                    {dest.status}
                  </span>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

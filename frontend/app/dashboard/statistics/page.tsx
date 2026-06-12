"use client";

import React, { useState, useEffect } from "react";
import {
  BarChart3,
  Globe,
  MapPin,
  CheckCircle2,
  Calendar,
  Heart,
} from "lucide-react";
import { apiRequest } from "@/lib/api";

export default function StatisticsPage() {
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState<any>(null);
  const [travelStats, setTravelStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      setUser(userData);
      fetchStatistics(userData.id);
    }
  }, []);

  const fetchStatistics = async (userId: number) => {
    setLoading(true);
    try {
      // Fetch user stats from stats endpoint
      const res = await apiRequest(`/users/stats.php?user_id=${userId}`);
      if (res.success) {
        setStats(res.data);
      }

      // Fetch travel statistics
      try {
        const travelRes = await apiRequest(`/travel-statistics/get_user.php?user_id=${userId}`);
        if (travelRes.success) {
          setTravelStats(travelRes.data);
        }
      } catch (err) {
        // Continue if travel stats not available
      }
    } catch (error) {
      console.error("Error fetching statistics:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  const statCards = [
    {
      label: "Total Destinations",
      value: stats?.destinations?.total || 0,
      icon: MapPin,
      color: "text-blue-500",
      bg: "bg-blue-50",
    },
    {
      label: "Countries Visited",
      value: stats?.destinations?.countries_visited || 0,
      icon: Globe,
      color: "text-purple-500",
      bg: "bg-purple-50",
    },
    {
      label: "Places Visited",
      value: stats?.destinations?.visited || 0,
      icon: CheckCircle2,
      color: "text-emerald-500",
      bg: "bg-emerald-50",
    },
    {
      label: "Planned Trips",
      value: stats?.destinations?.planning || 0,
      icon: Calendar,
      color: "text-amber-500",
      bg: "bg-amber-50",
    },
    {
      label: "Favorites",
      value: stats?.destinations?.favorite_count || 0,
      icon: Heart,
      color: "text-pink-500",
      bg: "bg-pink-50",
    },
    {
      label: "Avg Rating",
      value: (stats?.destinations?.average_rating || 0).toFixed(1),
      icon: BarChart3,
      color: "text-yellow-500",
      bg: "bg-yellow-50",
    },
  ];

  const detailedStats = [
    {
      category: "Travel Plans",
      items: [
        { label: "Total Plans", value: stats?.travel_plans?.total || 0 },
        { label: "Active Plans", value: stats?.travel_plans?.active || 0 },
        { label: "Completed Plans", value: stats?.travel_plans?.completed || 0 },
        {
          label: "Destinations in Plans",
          value: stats?.travel_plans?.destinations_in_plans || 0,
        },
      ],
    },
    {
      category: "Reviews & Ratings",
      items: [
        { label: "Total Reviews", value: stats?.reviews?.total || 0 },
        { label: "Avg Review Rating", value: (stats?.reviews?.average_rating || 0).toFixed(1) },
      ],
    },
    {
      category: "Memories",
      items: [
        { label: "Total Memories", value: stats?.memories?.total || 0 },
      ],
    },
  ];

  if (travelStats) {
    detailedStats.push({
      category: "Travel Records",
      items: [
        { label: "Total Budget Spent", value: `Tk ${(travelStats.total_budget_spent || 0).toFixed(2)}` },
        { label: "Avg Trip Duration", value: `${travelStats.avg_trip_duration || 0} days` },
        { label: "Longest Trip", value: `${travelStats.longest_trip || 0} days` },
      ],
    });
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-8">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Travel Statistics</h1>
        <p className="text-sm text-gray-500 mt-1">
          Your travel insights and activity overview
        </p>
      </div>

      {/* Main Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((stat) => (
          <div
            key={stat.label}
            className={`rounded-xl ${stat.bg} p-5 text-center`}
          >
            <div className="mx-auto mb-3 size-10 rounded-full bg-white/70 flex items-center justify-center">
              <stat.icon className={`size-5 ${stat.color}`} strokeWidth={2} />
            </div>
            <p className="text-2xl font-bold text-slate-800">{stat.value}</p>
            <p className="text-xs text-gray-600 mt-1 font-medium">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Detailed Statistics */}
      <div>
        <h2 className="text-lg font-semibold text-slate-900 mb-4">
          Detailed Breakdown
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {detailedStats.map((section) => (
            <div
              key={section.category}
              className="bg-white rounded-lg ring-1 ring-gray-100 p-6"
            >
              <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">
                {section.category}
              </h3>
              <div className="space-y-3">
                {section.items.map((item) => (
                  <div
                    key={item.label}
                    className="flex items-center justify-between"
                  >
                    <p className="text-sm text-gray-600">{item.label}</p>
                    <p className="text-lg font-bold text-slate-900">
                      {item.value}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Budget Analysis */}
      {travelStats && travelStats.total_budget_spent > 0 && (
        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-lg ring-1 ring-emerald-200 p-8">
          <h2 className="text-lg font-semibold text-emerald-900 mb-4">
            Budget Overview
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <p className="text-sm text-emerald-700 font-medium">Total Budget Spent</p>
              <p className="text-3xl font-bold text-emerald-900 mt-2">
                Tk {travelStats.total_budget_spent.toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-sm text-emerald-700 font-medium">Trips Count</p>
              <p className="text-3xl font-bold text-emerald-900 mt-2">
                {travelStats.total_trips}
              </p>
            </div>
            <div>
              <p className="text-sm text-emerald-700 font-medium">Avg Budget per Trip</p>
              <p className="text-3xl font-bold text-emerald-900 mt-2">
                {travelStats.total_trips > 0
                  ? `Tk ${(travelStats.total_budget_spent / travelStats.total_trips).toFixed(2)}`
                  : "N/A"}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

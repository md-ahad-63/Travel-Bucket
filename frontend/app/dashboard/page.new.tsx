"use client";

import React, { useState, useEffect } from "react";
import {
  MapPin,
  CalendarCheck,
  CheckCircle2,
  Heart,
  Eye,
  Share2,
  X,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { apiRequest } from "@/lib/api";
import DashboardNavbar from "@/components/dashboard/DashboardNavbar";
import ShareDialog from "@/components/ShareDialog";

const statuses = ["planned", "visited", "completed", "cancelled"];
const seasons = ["summer", "rainy", "autumn", "late-autumn", "winter", "spring"];
const priorities = ["low", "medium", "high"];

interface Destination {
  id: number;
  city: string;
  country: string;
  image_url?: string;
  status: string;
  visit_date?: string;
  budget?: number;
  budget_type?: string;
  travel_type?: string;
  is_favorite?: number;
  season?: string;
  priority?: string;
  [key: string]: any;
}

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null);
  const [stats, setStats] = useState([
    { label: "Total Destinations", value: 0, icon: MapPin, color: "text-blue-500", bg: "bg-blue-50", key: "total" },
    { label: "Planned Trips", value: 0, icon: CalendarCheck, color: "text-amber-500", bg: "bg-amber-50", key: "planning" },
    { label: "Places Visited", value: 0, icon: CheckCircle2, color: "text-emerald-500", bg: "bg-emerald-50", key: "visited" },
    { label: "Favorites", value: 0, icon: Heart, color: "text-pink-500", bg: "bg-pink-50", key: "favorites" },
  ]);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showFilters, setShowFilters] = useState(false);
  const [shareTarget, setShareTarget] = useState<any>(null);
  const [filterStatus, setFilterStatus] = useState<string[]>([]);
  const [filterSeason, setFilterSeason] = useState<string[]>([]);
  const [filterPriority, setFilterPriority] = useState<string[]>([]);
  const [searchCountry, setSearchCountry] = useState("");
  
  // Compute active filters count
  const activeFilters = [
    ...filterStatus,
    ...filterSeason,
    ...filterPriority,
    ...(searchCountry ? [searchCountry] : [])
  ];
  
  // Compute filtered destinations
  const filteredDestinations = destinations.filter(dest => {
    const destStatus = dest.status?.toLowerCase();
    const destSeason = dest.season?.toLowerCase();
    const destPriority = dest.priority?.toLowerCase();
    
    if (filterStatus.length > 0 && !filterStatus.includes(destStatus)) return false;
    if (filterSeason.length > 0 && !filterSeason.includes(destSeason)) return false;
    if (filterPriority.length > 0 && !filterPriority.includes(destPriority)) return false;
    if (searchCountry && !dest.country?.toLowerCase().includes(searchCountry.toLowerCase())) return false;
    return true;
  });

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      setUser(userData);
      fetchDashboardData(userData.id);
    }
  }, []);

  const fetchDashboardData = async (userId: number) => {
    setLoading(true);
    setError(null);
    try {
      // Fetch stats
      try {
        const statsRes = await apiRequest(`/users/stats.php?user_id=${userId}`);
        if (statsRes.success) {
          const d = statsRes.data.destinations;
          setStats(prev => prev.map(s => ({
            ...s,
            value: d[s.key as keyof typeof d] || 0
          })));
        }
      } catch (statsError: any) {
        console.warn("Failed to fetch stats:", statsError.message);
      }

      // Fetch destinations
      try {
        const destRes = await apiRequest(`/destinations/get_all.php?user_id=${userId}`);
        if (destRes.success && destRes.data?.destinations) {
          setDestinations(destRes.data.destinations);
        } else {
          setDestinations([]);
        }
      } catch (destError: any) {
        console.warn("Failed to fetch destinations:", destError.message);
        setDestinations([]);
      }
    } catch (error: any) {
      console.error("Error fetching dashboard data:", error);
      setError(error.message || "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  const handleDestinationAdded = async () => {
    // Refresh destinations after adding new one
    if (user) {
      await fetchDashboardData(user.id);
    }
  };

  const toggleFilter = (
    arr: string[],
    setArr: (v: string[]) => void,
    val: string
  ) => {
    setArr(arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val]);
  };

  const toggleFavorite = async (destId: number, currentFavorite: boolean) => {
    if (!user) return;
    try {
      const res = await apiRequest("/destinations/toggle_favorite.php", {
        method: "POST",
        body: JSON.stringify({
          id: destId,
          user_id: user.id,
          is_favorite: !currentFavorite ? 1 : 0
        }),
      });
      if (res.success) {
        setDestinations(prev => prev.map(d => d.id === destId ? { ...d, is_favorite: !currentFavorite ? 1 : 0 } : d));
        setStats(prev => prev.map(s => s.key === "favorites" ? { ...s, value: !currentFavorite ? s.value + 1 : s.value - 1 } : s));
      }
    } catch (error) {
      console.error("Error toggling favorite:", error);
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
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      <DashboardNavbar onDestinationAdded={handleDestinationAdded} />
      
      <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 p-4">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}
        
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">
            Welcome back, {user?.name}! Here&apos;s your travel overview.
          </p>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {stats.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl bg-white p-4 sm:p-5 ring-1 ring-gray-100"
            >
              <div className="flex items-center justify-between">
                <p className="text-[10px] sm:text-xs font-medium text-gray-500 uppercase tracking-wide">
                  {stat.label}
                </p>
                <div className={`rounded-lg p-1.5 sm:p-2 ${stat.bg}`}>
                  <stat.icon className={`size-3.5 sm:size-4 ${stat.color}`} strokeWidth={2} />
                </div>
              </div>
              <p className="mt-2 sm:mt-3 text-2xl sm:text-3xl font-bold text-slate-900">
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        <button
          onClick={() => setShowFilters(!showFilters)}
          className="lg:hidden flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-800"
        > 
          <SlidersHorizontal className="size-4" />
          Filters
          {activeFilters.length > 0 && (
            <span className="size-5 rounded-full bg-emerald-100 text-emerald-700 text-xs flex items-center justify-center font-semibold">
              {activeFilters.length}
            </span>
          )}
        </button>

        <div className="flex flex-col lg:flex-row gap-6">
          <div
            className={`${
              showFilters ? "block" : "hidden"
            } lg:block w-full lg:w-64 shrink-0`}
          >
            <div className="rounded-xl bg-white p-5 ring-1 ring-gray-100 space-y-5 lg:sticky lg:top-20">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900">Filters</h3>
                {activeFilters.length > 0 && (
                  <button
                    onClick={() => {
                      setFilterStatus([]);
                      setFilterSeason([]);
                      setFilterPriority([]);
                      setSearchCountry("");
                    }}
                    className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1"
                  >
                    <X className="size-3" />
                    Clear
                  </button>
                )}
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Status</p>
                {statuses.map((s) => (
                  <label key={s} className="flex items-center gap-2 py-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filterStatus.includes(s)}
                      onChange={() => toggleFilter(filterStatus, setFilterStatus, s)}
                      className="size-3.5 rounded border-gray-300 accent-emerald-600"
                    />
                    <span className="text-sm text-gray-600 capitalize">{s}</span>
                  </label>
                ))}
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Country</p>
                <Input 
                  placeholder="e.g. Bangladesh" 
                  className="h-8 text-sm" 
                  value={searchCountry}
                  onChange={(e) => setSearchCountry(e.target.value)}
                />
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Season</p>
                <div className="grid grid-cols-2 gap-x-3">
                  {seasons.map((s) => (
                    <label key={s} className="flex items-center gap-2 py-0.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={filterSeason.includes(s)}
                        onChange={() => toggleFilter(filterSeason, setFilterSeason, s)}
                        className="size-3.5 rounded border-gray-300 accent-emerald-600"
                      />
                      <span className="text-sm text-gray-600 capitalize">{s.replace('-', ' ')}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Priority</p>
                {priorities.map((p) => (
                  <label key={p} className="flex items-center gap-2 py-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={filterPriority.includes(p)}
                      onChange={() => toggleFilter(filterPriority, setFilterPriority, p)}
                      className="size-3.5 rounded border-gray-300 accent-emerald-600"
                    />
                    <span className="text-sm text-gray-600 capitalize">{p}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <div className="flex-1 space-y-4 min-w-0">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">Your Destinations</h2>
                <p className="text-sm text-gray-400">({filteredDestinations.length} of {destinations.length})</p>
              </div>
            </div>

            {filteredDestinations.length === 0 ? (
              <div className="text-center py-12 bg-white rounded-xl ring-1 ring-gray-100">
                <p className="text-gray-500">
                  {destinations.length === 0 
                    ? "No destinations yet. Add your first destination to get started!" 
                    : "No destinations found matching your filters."}
                </p>
                {destinations.length > 0 && (
                  <Button 
                    variant="link" 
                    onClick={() => {
                      setFilterStatus([]);
                      setFilterSeason([]);
                      setFilterPriority([]);
                      setSearchCountry("");
                    }}
                    className="text-emerald-600"
                  >
                    Clear all filters
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredDestinations.map((dest) => (
                  <div
                    key={dest.id}
                    className="rounded-xl bg-white ring-1 ring-gray-100 overflow-hidden group hover:ring-emerald-300 transition"
                  >
                    <div className="relative h-40 sm:h-48 overflow-hidden bg-gray-200">
                      {dest.image_url ? (
                        <Image
                          src={dest.image_url}
                          alt={dest.city}
                          fill
                          className="object-cover group-hover:scale-105 transition duration-300"
                          onError={(e) => {
                            const img = e.currentTarget;
                            img.src = "/images/dashboard1.png";
                          }}
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-emerald-100 to-emerald-50 flex items-center justify-center">
                          <MapPin className="size-12 text-emerald-300" />
                        </div>
                      )}
                      <span
                        className={`absolute top-3 left-3 text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${
                          dest.status === 'visited' ? 'bg-emerald-50 text-emerald-600' : 
                          dest.status === 'planned' ? 'bg-blue-50 text-blue-600' : 
                          dest.status === 'completed' ? 'bg-green-50 text-green-600' :
                          'bg-red-50 text-red-600'
                        }`}
                      >
                        {dest.status}
                      </span>
                      <button 
                        onClick={() => toggleFavorite(dest.id, !!dest.is_favorite)}
                        className="absolute top-3 right-3 size-8 rounded-full bg-white/80 backdrop-blur-sm flex items-center justify-center hover:bg-white transition"
                      >
                        <Heart
                          className={`size-4 ${
                            dest.is_favorite ? "fill-pink-500 text-pink-500" : "text-gray-500"
                          }`}
                        />
                      </button>
                    </div>

                    <div className="p-4 space-y-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-semibold text-slate-900">{dest.city}</h3>
                          <p className="text-sm text-gray-400">{dest.country}</p>
                        </div>
                        {dest.travel_type && (
                          <span className="text-xs font-semibold text-blue-500 capitalize">{dest.travel_type}</span>
                        )}
                      </div>
                      {dest.visit_date && (
                        <p className="text-sm text-gray-400">{new Date(dest.visit_date).toLocaleDateString()}</p>
                      )}
                      {(dest.budget_type || dest.budget) && (
                        <p className="text-sm font-medium text-amber-600">
                          {dest.budget_type && `${dest.budget_type.charAt(0).toUpperCase() + dest.budget_type.slice(1)}`}
                          {dest.budget_type && dest.budget ? " · " : ""}
                          {dest.budget ? `Tk ${dest.budget}` : ""}
                        </p>
                      )}
                      <div className="flex gap-2 pt-2">
                        <Button variant="outline" size="sm" className="gap-1.5 flex-1" asChild>
                          <Link href={`/dashboard/destinations/${dest.id}`}>
                            <Eye className="size-3.5" />
                            <span className="hidden sm:inline">View</span>
                          </Link>
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="gap-1.5 flex-1"
                          onClick={() => setShareTarget(dest)}
                        >
                          <Share2 className="size-3.5" />
                          <span className="hidden sm:inline">Share</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <ShareDialog
        open={!!shareTarget}
        onOpenChange={(open) => !open && setShareTarget(null)}
        destination={shareTarget}
      />
    </div>
  );
}

"use client";

import React, { useState, useEffect } from "react";
import {
  Eye,
  Share2,
  Heart,
  MoreVertical,
  CheckSquare,
  MapPin,
  Search,
  X,
} from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import DeleteConfirmDialog from "@/components/DeleteConfirmDialog";
import ShareDialog from "@/components/ShareDialog";
import { apiRequest } from "@/lib/api";

export default function MyDestinationsPage() {
  const searchParams = useSearchParams();
  const [user, setUser] = useState<any>(null);
  const [destinations, setDestinations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [selectMode, setSelectMode] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null);
  const [shareTarget, setShareTarget] = useState<any>(null);
  const [favIds, setFavIds] = useState<number[]>([]);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      setUser(userData);
      fetchDestinations(userData.id);
    }
  }, []);

  const fetchDestinations = async (userId: number) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest(`/destinations/get_all.php?user_id=${userId}`);
      if (res.success && res.data?.destinations) {
        setDestinations(res.data.destinations);
        setFavIds(res.data.destinations.filter((d: any) => d.is_favorite).map((d: any) => d.id));
      } else {
        setDestinations([]);
      }
    } catch (err: any) {
      console.error("Error fetching destinations:", err);
      setError(err.message || "Failed to load destinations");
      setDestinations([]);
    } finally {
      setLoading(false);
    }
  }

  const toggleFav = async (id: number) => {
    if (!user) return;
    try {
      const res = await apiRequest("/destinations/toggle_favorite.php", {
        method: "POST",
        body: JSON.stringify({
          id,
          user_id: user.id,
          is_favorite: !favIds.includes(id) ? 1 : 0
        }),
      });
      if (res.success) {
        setFavIds((prev) => (prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]));
        setDestinations(prev => prev.map(d => d.id === id ? { ...d, is_favorite: !favIds.includes(id) ? 1 : 0 } : d));
      }
    } catch (error) {
      console.error("Error toggling favorite:", error);
    }
  };

  const filtered = destinations.filter(
    (d) =>
      d.city?.toLowerCase().includes(search.toLowerCase()) ||
      d.country?.toLowerCase().includes(search.toLowerCase())
  );

  const getStatusBadgeColor = (status: string) => {
    switch(status?.toLowerCase()) {
      case 'visited':
        return 'bg-emerald-50 text-emerald-700';
      case 'completed':
        return 'bg-green-50 text-green-700';
      case 'planned':
        return 'bg-sky-50 text-sky-600';
      case 'cancelled':
        return 'bg-red-50 text-red-600';
      default:
        return 'bg-gray-50 text-gray-600';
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
      {/* Error Alert */}
      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 p-4">
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {/* Title */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            My Destinations
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            All your travel destinations in one place
          </p>
        </div>
        <button
          onClick={() => setSelectMode(!selectMode)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
            selectMode
              ? "bg-emerald-50 text-emerald-700"
              : "text-gray-500 hover:bg-gray-100"
          }`}
        >
          <CheckSquare className="size-4" />
          Select
        </button>
      </div>

      {/* Search */}
      <div className="space-y-2">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-gray-400 pointer-events-none z-10" />
          <input
            type="text"
            placeholder="Search by city or country..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-10 h-10 rounded-lg border border-gray-200 bg-white text-slate-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
            autoComplete="off"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition z-10"
            >
              <X className="size-4" />
            </button>
          )}
        </div>
        {search && (
          <p className="text-sm text-gray-600">
            Found <span className="font-semibold text-emerald-600">{filtered.length}</span> result{filtered.length !== 1 ? 's' : ''} matching "<span className="font-medium">{search}</span>"
          </p>
        )}
      </div>

      {/* Destination Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
        {filtered.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <MapPin className="size-12 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500">
              {destinations.length === 0 
                ? "No destinations yet. Add your first destination to get started!" 
                : "No destinations matching your search."}
            </p>
          </div>
        ) : (
          filtered.map((dest) => (
            <div
              key={dest.id}
              className={`rounded-xl bg-white overflow-hidden group transition ${
                selectMode
                  ? "ring-2 ring-emerald-200 hover:ring-emerald-400"
                  : "ring-1 ring-gray-100 hover:shadow-md"
              }`}
            >
              {/* Image */}
              <div className="relative h-36 sm:h-44 overflow-hidden bg-gray-200">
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
                {/* Status badge */}
                <span
                  className={`absolute top-3 left-3 text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${getStatusBadgeColor(dest.status)}`}
                >
                  {dest.status}
                </span>
                {/* Favorite */}
                <button
                  onClick={() => toggleFav(dest.id)}
                  className="absolute top-3 right-3 size-8 rounded-full bg-white/80 backdrop-blur-sm flex items-center justify-center hover:bg-white transition"
                >
                  <Heart
                    className={`size-4 ${
                      favIds.includes(dest.id)
                        ? "fill-pink-500 text-pink-500"
                        : "text-gray-600"
                    }`}
                  />
                </button>
                {/* More */}
                <button className="absolute top-3 right-14 size-8 rounded-full bg-white/80 backdrop-blur-sm items-center justify-center hover:bg-white transition hidden sm:flex">
                  <MoreVertical className="size-4 text-gray-600" />
                </button>
              </div>

              {/* Details */}
              <div className="p-4 space-y-2.5">
                {/* Name & Location */}
                <div>
                  <h3 className="font-semibold text-slate-900">{dest.city}</h3>
                  <p className="text-sm text-gray-400">{dest.country}</p>
                </div>

                {/* Date */}
                {dest.visit_date && (
                  <p className="text-sm text-gray-400">
                    {new Date(dest.visit_date).toLocaleDateString()}
                  </p>
                )}

                {/* Budget & Travel Type */}
                <div className="flex items-center gap-2 flex-wrap">
                  {dest.budget && (
                    <span className="text-sm font-medium text-amber-600">
                      Tk {dest.budget}
                    </span>
                  )}
                  {dest.travel_type && (
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 capitalize">
                      {dest.travel_type}
                    </span>
                  )}
                </div>

                {/* Note */}
                {dest.notes && (
                  <p className="text-xs text-gray-400 italic">
                    &ldquo;{dest.notes}&rdquo;
                  </p>
                )}

                {/* Actions */}
                <div className="flex gap-8 pt-2 justify-center">
                  <Link href={`/dashboard/destinations/${dest.id}`} className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900 transition">
                    <Eye className="size-4" />
                    View
                  </Link>
                  <button 
                    onClick={() => setShareTarget(dest)}
                    className="flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900 transition"
                  >
                    <Share2 className="size-4" />
                    Share
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <DeleteConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        name={deleteTarget?.name ?? ""}
      />

      <ShareDialog
        open={!!shareTarget}
        onOpenChange={(open) => !open && setShareTarget(null)}
        destination={shareTarget}
      />
    </div>
  );
}

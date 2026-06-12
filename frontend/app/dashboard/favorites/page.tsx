"use client";

import React, { useState, useEffect } from "react";
import {
  Search,
  Heart,
  Eye,
  Share2,
  Trash2,
  LayoutGrid,
  LayoutList,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import Link from "next/link";
import { apiRequest } from "@/lib/api";
import DeleteConfirmDialog from "@/components/DeleteConfirmDialog";
import ShareDialog from "@/components/ShareDialog";

export default function FavoritesPage() {
  const [user, setUser] = useState<any>(null);
  const [favorites, setFavorites] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [shareTarget, setShareTarget] = useState<any>(null);
  const [selectedDest, setSelectedDest] = useState<any>(null);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      setUser(userData);
      fetchFavorites(userData.id);
    }
  }, []);

  const fetchFavorites = async (userId: number) => {
    setLoading(true);
    try {
      const res = await apiRequest(`/destinations/get_all.php?user_id=${userId}&is_favorite=1`);
      if (res.success) {
        setFavorites(res.data.destinations);
      }
    } catch (error) {
      console.error("Error fetching favorites:", error);
    } finally {
      setLoading(false);
    }
  };

  const toggleFavorite = async (destId: number) => {
    if (!user) return;
    try {
      const res = await apiRequest("/destinations/toggle_favorite.php", {
        method: "POST",
        body: JSON.stringify({
          id: destId,
          user_id: user.id,
          is_favorite: 0
        }),
      });
      if (res.success) {
        setFavorites(prev => prev.filter(d => d.id !== destId));
      }
    } catch (error) {
      console.error("Error removing favorite:", error);
    }
  };

  const handleDelete = async () => {
    if (!selectedDest || !user) return;
    try {
      const res = await apiRequest("/destinations/delete.php", {
        method: "POST",
        body: JSON.stringify({
          id: selectedDest.id,
          user_id: user.id
        }),
      });
      if (res.success) {
        setFavorites(prev => prev.filter(d => d.id !== selectedDest.id));
        setDeleteOpen(false);
        setSelectedDest(null);
      }
    } catch (error) {
      console.error("Error deleting destination:", error);
    }
  };

  const filtered = favorites.filter(
    (d) =>
      d.city.toLowerCase().includes(search.toLowerCase()) ||
      d.country.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-gray-400" />
          <Input
            placeholder="Search favorites..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10 h-10 bg-white"
          />
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setView("grid")}
            className={`size-9 rounded-lg flex items-center justify-center transition ${
              view === "grid"
                ? "bg-slate-800 text-white"
                : "bg-white text-gray-400 ring-1 ring-gray-200 hover:text-gray-600"
            }`}
          >
            <LayoutGrid className="size-4" />
          </button>
          <button
            onClick={() => setView("list")}
            className={`size-9 rounded-lg flex items-center justify-center transition ${
              view === "list"
                ? "bg-slate-800 text-white"
                : "bg-white text-gray-400 ring-1 ring-gray-200 hover:text-gray-600"
            }`}
          >
            <LayoutList className="size-4" />
          </button>
        </div>
      </div>

      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Favorites</h1>
        <p className="text-sm text-gray-500 mt-1">
          {filtered.length} saved destination{filtered.length !== 1 ? "s" : ""}
        </p>
      </div>

      {/* Empty state */}
      {filtered.length === 0 && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="size-16 rounded-full bg-pink-50 flex items-center justify-center mb-4">
            <Heart className="size-7 text-pink-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-800">
            No favorites yet
          </h3>
          <p className="text-sm text-gray-400 mt-1 max-w-xs">
            Heart a destination to save it here for quick access.
          </p>
        </div>
      )}

      {/* Grid View */}
      {view === "grid" && filtered.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((dest) => (
            <div
              key={dest.id}
              className="rounded-xl bg-white ring-1 ring-gray-100 overflow-hidden group hover:shadow-md transition"
            >
              <div className="relative h-48 overflow-hidden bg-gray-200">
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
                  <div className="w-full h-full bg-gradient-to-br from-pink-100 to-pink-50 flex items-center justify-center">
                    <Heart className="size-12 text-pink-300" />
                  </div>
                )}
                <span
                  className={`absolute top-3 left-3 text-xs font-semibold px-2.5 py-1 rounded-full ${
                    dest.status === 'visited' ? 'bg-emerald-50 text-emerald-700' : 
                    dest.status === 'planning' ? 'bg-blue-50 text-blue-600' : 'bg-gray-50 text-gray-600'
                  }`}
                >
                  {dest.status.charAt(0).toUpperCase() + dest.status.slice(1)}
                </span>
                <button 
                  onClick={() => toggleFavorite(dest.id)}
                  className="absolute top-3 right-3 size-8 rounded-full bg-white/80 backdrop-blur-sm flex items-center justify-center hover:bg-white transition"
                >
                  <Heart className="size-4 fill-pink-500 text-pink-500" />
                </button>
              </div>

              <div className="p-4 space-y-2.5">
                <div>
                  <h3 className="font-semibold text-slate-900">{dest.city}</h3>
                  <p className="text-sm text-gray-400">{dest.country}</p>
                </div>

                <p className="text-sm text-gray-400">{dest.visit_date || "No date set"}</p>

                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-medium text-amber-600">
                    {dest.budget_type?.charAt(0).toUpperCase() + dest.budget_type?.slice(1)} · ${dest.budget}
                  </span>
                  <span
                    className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-600"
                  >
                    {dest.travel_type}
                  </span>
                </div>

                {dest.notes && (
                  <p className="text-xs text-gray-400 italic truncate">
                    &ldquo;{dest.notes}&rdquo;
                  </p>
                )}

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
          ))}
        </div>
      )}

      {/* List View */}
      {view === "list" && filtered.length > 0 && (
        <div className="space-y-3">
          {/* Sort header */}
          <div className="hidden md:grid grid-cols-[1fr_100px_100px_100px_80px] gap-3 px-4 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wide">
            <span>Destination</span>
            <span>Status</span>
            <span>Date</span>
            <span>Budget</span>
            <span className="text-right">Actions</span>
          </div>

          {filtered.map((dest) => (
            <div
              key={dest.id}
              className="rounded-xl bg-white ring-1 ring-gray-100 p-3 sm:p-4 hover:shadow-md transition"
            >
              <div className="flex items-center gap-4">
                {/* Image */}
                <div className="relative size-16 sm:size-20 rounded-lg overflow-hidden shrink-0">
                  <Image
                    src={dest.image_url || "/images/destination1.png"}
                    alt={dest.city}
                    fill
                    className="object-cover"
                  />
                </div>

                {/* Name & Country */}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-slate-900 truncate">
                    {dest.city}
                  </h3>
                  <p className="text-sm text-gray-400">{dest.country}</p>
                  {dest.notes && (
                    <p className="text-xs text-gray-400 italic mt-0.5 truncate">
                      &ldquo;{dest.notes}&rdquo;
                    </p>
                  )}
                </div>

                {/* Status */}
                <span
                  className={`hidden md:block text-xs font-semibold px-2.5 py-1 rounded-full ${
                    dest.status === 'visited' ? 'bg-emerald-50 text-emerald-700' : 
                    dest.status === 'planning' ? 'bg-blue-50 text-blue-600' : 'bg-gray-50 text-gray-600'
                  } shrink-0`}
                >
                  {dest.status.charAt(0).toUpperCase() + dest.status.slice(1)}
                </span>

                {/* Date */}
                <span className="hidden md:block text-sm text-gray-400 w-28 shrink-0">
                  {dest.visit_date || "N/A"}
                </span>

                {/* Budget */}
                <span
                  className="hidden md:block text-sm font-medium text-amber-600 w-24 shrink-0"
                >
                  ${dest.budget}
                </span>

                {/* Actions */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button 
                    className="size-8 rounded-lg flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition"
                    asChild
                  >
                    <Link href={`/dashboard/destinations/${dest.id}`}>
                      <Eye className="size-4" />
                    </Link>
                  </button>
                  <button 
                    onClick={() => setShareTarget(dest)}
                    className="size-8 rounded-lg flex items-center justify-center text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition"
                  >
                    <Share2 className="size-4" />
                  </button>
                  <button 
                    onClick={() => {
                      setSelectedDest(dest);
                      setDeleteOpen(true);
                    }}
                    className="size-8 rounded-lg flex items-center justify-center text-gray-400 hover:bg-red-50 hover:text-red-500 transition"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </div>

              {/* Mobile-only tags */}
              <div className="md:hidden flex items-center gap-2 mt-2 pl-20">
                <span
                  className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                    dest.status === 'visited' ? 'bg-emerald-50 text-emerald-700' : 
                    dest.status === 'planning' ? 'bg-blue-50 text-blue-600' : 'bg-gray-50 text-gray-600'
                  }`}
                >
                  {dest.status.charAt(0).toUpperCase() + dest.status.slice(1)}
                </span>
                <span
                  className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-600"
                >
                  {dest.travel_type}
                </span>
                <span className="text-xs font-medium text-amber-600">
                  ${dest.budget}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        name={selectedDest?.city || ""}
        onConfirm={handleDelete}
      />

      <ShareDialog
        open={!!shareTarget}
        onOpenChange={(open) => !open && setShareTarget(null)}
        destination={shareTarget}
      />
    </div>
  );
}

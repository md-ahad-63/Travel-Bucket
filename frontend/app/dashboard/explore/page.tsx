"use client";

import React, { useState, useEffect } from "react";
import {
  MapPin,
  Star,
  Search,
  Filter,
  MessageCircle,
  User,
  TrendingUp,
  ArrowRight,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api";
import Link from "next/link";
import Image from "next/image";

export default function ExplorePage() {
  const [destinations, setDestinations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState<"rating" | "reviews_count" | "created_at">("rating");
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const LIMIT = 12;

  useEffect(() => {
    fetchDestinations();
  }, [searchTerm, sortBy, page]);

  const fetchDestinations = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        limit: LIMIT.toString(),
        offset: (page * LIMIT).toString(),
        sort: sortBy,
        ...(searchTerm && { search: searchTerm }),
      });

      const res = await apiRequest(`/destinations/explore.php?${params}`);
      if (res.success) {
        if (page === 0) {
          setDestinations(res.data.destinations || []);
        } else {
          setDestinations((prev) => [...prev, ...(res.data.destinations || [])]);
        }
        setHasMore(res.data.has_more);
      } else {
        setError(res.message || "Failed to load destinations");
        setDestinations([]);
      }
    } catch (err: any) {
      setError(err.message || "Failed to load destinations");
      setDestinations([]);
      console.error("Error fetching destinations:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (value: string) => {
    setSearchTerm(value);
    setPage(0);
  };

  const handleSort = (value: "rating" | "reviews_count" | "created_at") => {
    setSortBy(value);
    setPage(0);
  };

  const loadMore = () => {
    setPage((prev) => prev + 1);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-emerald-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-600 to-emerald-700 text-white py-12 px-4">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-4xl font-bold mb-3">Explore Destinations</h1>
          <p className="text-emerald-50 text-lg">
            Discover travel destinations reviewed by our community members
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        {/* Search & Filter Section */}
        <div className="bg-white rounded-xl ring-1 ring-gray-100 p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Search */}
            <div className="md:col-span-2">
              <label className="text-sm font-semibold text-gray-700 block mb-2">
                <Search className="inline size-4 mr-1" />
                Search Destinations
              </label>
              <Input
                placeholder="Search by city or country..."
                value={searchTerm}
                onChange={(e) => handleSearch(e.target.value)}
                className="w-full"
              />
            </div>

            {/* Sort */}
            <div>
              <label className="text-sm font-semibold text-gray-700 block mb-2">
                <Filter className="inline size-4 mr-1" />
                Sort By
              </label>
              <select
                value={sortBy}
                onChange={(e) => handleSort(e.target.value as any)}
                className="w-full px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="rating">Highest Rated</option>
                <option value="reviews_count">Most Reviewed</option>
                <option value="created_at">Recently Added</option>
              </select>
            </div>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700">
            <p className="font-semibold">⚠️ Error</p>
            <p className="text-sm">{error}</p>
          </div>
        )}

        {/* Destinations Grid */}
        <div>
          {loading && destinations.length === 0 ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
            </div>
          ) : destinations.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
              <MapPin className="size-12 mx-auto text-gray-300 mb-3" />
              <p className="text-gray-500 font-medium">No destinations found</p>
              <p className="text-sm text-gray-400">Try adjusting your search filters</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {destinations.map((dest) => (
                <Link key={dest.id} href={`/dashboard/destinations/${dest.id}`}>
                  <div className="bg-white rounded-xl ring-1 ring-gray-100 overflow-hidden hover:ring-2 hover:ring-emerald-500 transition group cursor-pointer h-full">
                    {/* Image */}
                    <div className="relative w-full h-48 bg-gray-200 overflow-hidden">
                      {dest.image_url ? (
                        <Image
                          src={dest.image_url}
                          alt={dest.city}
                          fill
                          className="object-cover group-hover:scale-110 transition duration-300"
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
                    </div>

                    {/* Content */}
                    <div className="p-4 space-y-3">
                      {/* Title */}
                      <div>
                        <h3 className="text-lg font-bold text-gray-900 group-hover:text-emerald-600 transition">
                          {dest.city}
                        </h3>
                        <p className="text-sm text-gray-500 flex items-center gap-1">
                          <MapPin className="size-3.5" />
                          {dest.country}
                        </p>
                      </div>

                      {/* Stats */}
                      <div className="flex items-center gap-4 py-2 border-y border-gray-100">
                        <div className="flex items-center gap-1">
                          <Star className="size-4 text-amber-500 fill-amber-500" />
                          <span className="font-semibold text-gray-900">
                            {dest.avg_rating ? dest.avg_rating.toFixed(1) : "N/A"}
                          </span>
                        </div>
                        <div className="flex items-center gap-1 text-gray-500">
                          <MessageCircle className="size-4" />
                          <span className="text-sm">{dest.reviews_count} reviews</span>
                        </div>
                      </div>

                      {/* User Info */}
                      <div className="flex items-center gap-2 bg-gray-50 rounded-lg p-2.5">
                        <div className="size-8 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0 overflow-hidden">
                          {dest.user_avatar ? (
                            <Image
                              src={dest.user_avatar}
                              alt={dest.user_name}
                              width={32}
                              height={32}
                              className="object-cover"
                            />
                          ) : (
                            <User className="size-4 text-emerald-600" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-gray-900 truncate">
                            {dest.user_name}
                          </p>
                          <p className="text-[10px] text-gray-500 truncate">
                            Reviewed this destination
                          </p>
                        </div>
                        <ArrowRight className="size-3.5 text-gray-400 flex-shrink-0" />
                      </div>

                      {/* Season & Budget */}
                      <div className="flex gap-2 flex-wrap">
                        {dest.season && (
                          <span className="text-xs font-medium bg-blue-50 text-blue-700 px-2 py-1 rounded">
                            {dest.season}
                          </span>
                        )}
                        {dest.budget_type && (
                          <span className="text-xs font-medium bg-emerald-50 text-emerald-700 px-2 py-1 rounded">
                            {dest.budget_type}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* Load More Button */}
          {hasMore && (
            <div className="flex justify-center mt-8">
              <Button
                onClick={loadMore}
                disabled={loading}
                className="bg-emerald-600 hover:bg-emerald-700 text-white px-8"
              >
                {loading ? "Loading..." : "Load More Destinations"}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

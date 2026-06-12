"use client";

import React, { useState, useEffect } from "react";
import {
  Share2,
  Mail,
  Calendar,
  MapPin,
  AlertCircle,
} from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import { apiRequest } from "@/lib/api";

export default function SharedDestinationsPage() {
  const [user, setUser] = useState<any>(null);
  const [sharedDests, setSharedDests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      setUser(userData);
      fetchSharedDestinations(userData.email);
    }
  }, []);

  const fetchSharedDestinations = async (email: string) => {
    setLoading(true);
    try {
      const res = await apiRequest(`/shared-destinations/get_received.php?email=${encodeURIComponent(email)}`);
      if (res.success && res.data?.shares) {
        setSharedDests(res.data.shares);
      } else {
        setSharedDests([]);
      }
    } catch (error) {
      console.error("Error fetching shared destinations:", error);
      setSharedDests([]);
    } finally {
      setLoading(false);
    }
  };

  const filtered = sharedDests.filter(
    (d) =>
      d.city?.toLowerCase().includes(search.toLowerCase()) ||
      d.country?.toLowerCase().includes(search.toLowerCase()) ||
      d.shared_by_name?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Shared Destinations</h1>
        <p className="text-sm text-gray-500 mt-1">
          Destinations shared with you by other travelers
        </p>
      </div>

      {/* Search */}
      <Input
        placeholder="Search shared destinations..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="max-w-sm h-10"
      />

      {/* Destinations Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <Share2 className="size-12 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500">
              {sharedDests.length === 0
                ? "No destinations shared with you yet"
                : "No destinations matching your search"}
            </p>
          </div>
        ) : (
          filtered.map((share) => (
            <div
              key={share.id}
              className="rounded-xl bg-white ring-1 ring-gray-100 overflow-hidden hover:shadow-md transition"
            >
              {/* Image */}
              <div className="relative h-44 overflow-hidden bg-gray-200">
                {share.image_url ? (
                  <Image
                    src={share.image_url}
                    alt={share.city}
                    fill
                    className="object-cover hover:scale-105 transition duration-300"
                    onError={(e) => {
                      const img = e.currentTarget;
                      img.src = "/images/destination1.png";
                    }}
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-emerald-100 to-emerald-50 flex items-center justify-center">
                    <MapPin className="size-12 text-emerald-300" />
                  </div>
                )}
                {share.viewed_at && (
                  <div className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-green-50 text-green-600 text-xs font-semibold">
                    Viewed
                  </div>
                )}
              </div>

              {/* Details */}
              <div className="p-4 space-y-3">
                {/* Location */}
                <div>
                  <h3 className="font-semibold text-slate-900">{share.city}</h3>
                  <p className="text-sm text-gray-400">{share.country}</p>
                </div>

                {/* Shared By */}
                <div className="flex items-center gap-2 text-sm text-gray-500">
                  <Mail className="size-3.5" />
                  <span>Shared by <strong>{share.shared_by_name || share.shared_by_email}</strong></span>
                </div>

                {/* Date Shared */}
                <div className="flex items-center gap-2 text-sm text-gray-400">
                  <Calendar className="size-3.5" />
                  {new Date(share.shared_at).toLocaleDateString()}
                </div>

                {/* Status & Rating */}
                {share.status && (
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-600 capitalize">
                      {share.status}
                    </span>
                    {share.rating && (
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-yellow-50 text-yellow-600">
                        ⭐ {share.rating}
                      </span>
                    )}
                  </div>
                )}

                {/* View Button */}
                <Button
                  variant="outline"
                  className="w-full gap-2 h-9"
                  asChild
                >
                  <Link href={`/dashboard/destinations/${share.destination_id}`}>
                    <MapPin className="size-3.5" />
                    View Destination
                  </Link>
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

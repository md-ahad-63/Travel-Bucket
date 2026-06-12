"use client";

import React, { useState, useEffect } from "react";
import { MapPin } from "lucide-react";
import DestinationsMap from "@/components/DestinationsMap";

export default function MapViewPage() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      setUser(userData);
    }
    setLoading(false);
  }, []);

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
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <MapPin className="size-6 text-emerald-600" />
          Map View
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          Explore your destinations on the map. Click markers to see details.
        </p>
      </div>

      {/* Map Component */}
      <div className="bg-white rounded-lg ring-1 ring-gray-100 p-4">
        {user && <DestinationsMap userId={user.id} />}
      </div>
    </div>
  );
}

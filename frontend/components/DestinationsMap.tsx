"use client";

import React, { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";
import { apiRequest } from "@/lib/api";

interface Destination {
  id: number;
  city: string;
  country: string;
  latitude?: number;
  longitude?: number;
  status: "planned" | "visited" | "completed" | "cancelled";
  image_url?: string;
  budget?: string;
  travel_type?: string;
  season?: string;
  rating?: number;
  notes?: string;
}

interface DestinationsMapProps {
  userId: number;
}

const DestinationsMap: React.FC<DestinationsMapProps> = ({ userId }) => {
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const [destinations, setDestinations] = useState<Destination[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDestination, setSelectedDestination] = useState<Destination | null>(null);

  // Color mapping based on status
  const getMarkerColor = (status: string): string => {
    switch (status) {
      case "visited":
      case "completed":
        return "green";
      case "planned":
        return "yellow";
      case "cancelled":
        return "red";
      default:
        return "blue";
    }
  };

  // Create custom marker icon
  const createMarkerIcon = (color: string, L: any) => {
    const defaultIcon = L.icon({
      iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-${color}.png`,
      iconSize: [25, 41],
      iconAnchor: [12, 41],
      popupAnchor: [1, -34],
    });
    return defaultIcon;
  };

  useEffect(() => {
    const fetchDestinations = async () => {
      setLoading(true);
      try {
        const data = await apiRequest(`/destinations/get_all.php?user_id=${userId}`, {
          method: "GET",
        });

        if (data.success && data.data?.destinations) {
          // Show all destinations - use default location for those without coordinates
          const allDest = data.data.destinations.map((dest: Destination) => ({
            ...dest,
            latitude: dest.latitude || 20.5937,
            longitude: dest.longitude || 78.9629,
          }));
          setDestinations(allDest);
        }
      } catch (error) {
        console.error("Failed to fetch destinations:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchDestinations();

    // Refetch when page comes into focus
    const handleFocus = () => {
      fetchDestinations();
    };
    
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [userId]);

  useEffect(() => {
    if (typeof window === "undefined" || destinations.length === 0) return;

    // Dynamic import of leaflet to avoid SSR issues
    const initMap = async () => {
      try {
        const L = (await import("leaflet")).default;

        // Remove existing map if it exists
        if (mapRef.current) {
          mapRef.current.remove();
          mapRef.current = null;
        }

        // Clear existing markers
        markersRef.current.forEach((marker) => marker.remove());
        markersRef.current = [];

        // Wait for DOM to be ready
        await new Promise((resolve) => setTimeout(resolve, 50));

        const mapContainer = document.getElementById("destinations-map");
        if (!mapContainer) return;

        // Clear any existing Leaflet map instance from the container
        if ((mapContainer as any)._leaflet_id) {
          delete (mapContainer as any)._leaflet_id;
        }

        // Initialize map
        const map = L.map("destinations-map").setView([20.5937, 78.9629], 3);

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          maxZoom: 19,
        }).addTo(map);

        // Add markers for each destination with color
        destinations.forEach((dest) => {
          if (dest.latitude && dest.longitude) {
            const color = getMarkerColor(dest.status);
            
            const marker = L.marker([dest.latitude, dest.longitude], {
              icon: createMarkerIcon(color, L),
            })
              .bindPopup(
                `<div class="p-2 max-w-xs">
                  <h3 class="font-bold text-sm">${dest.city}, ${dest.country}</h3>
                  <p class="text-xs text-gray-600">Status: <span class="capitalize">${dest.status}</span></p>
                  ${dest.image_url ? `<img src="${dest.image_url}" alt="${dest.city}" class="w-full h-32 object-cover rounded mt-2">` : ""}
                </div>`
              )
              .on("click", () => setSelectedDestination(dest))
              .addTo(map);

            markersRef.current.push(marker);
          }
        });

        // Fit map to bounds if markers exist
        if (markersRef.current.length > 0) {
          const group = new L.FeatureGroup(markersRef.current);
          map.fitBounds(group.getBounds().pad(0.1));
        }

        mapRef.current = map;
      } catch (error) {
        console.error("Failed to initialize map:", error);
      }
    };

    initMap();

    // Cleanup function
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
    };
  }, [destinations]);

  if (loading) {
    return (
      <div className="w-full h-96 bg-gray-100 rounded-lg flex items-center justify-center">
        <p className="text-gray-600">Loading destinations...</p>
      </div>
    );
  }

  if (destinations.length === 0) {
    return (
      <div className="w-full h-96 bg-gray-100 rounded-lg flex items-center justify-center">
        <p className="text-gray-600">No destinations with coordinates yet. Add some destinations with locations!</p>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 h-[600px]">
        {/* Map - Takes 3 columns on desktop */}
        <div className="lg:col-span-3">
          <div className="relative h-full rounded-lg overflow-hidden border border-gray-300 shadow-lg bg-white">
            {/* Leaflet Map Container */}
            <div id="destinations-map" className="w-full h-full" />
            
            {/* Zoom Controls Label */}
            <div className="absolute top-4 left-4 bg-white px-3 py-1 rounded text-xs text-gray-600 shadow pointer-events-none">
              Scroll to zoom • Drag to pan
            </div>

            {/* Legend */}
            <div className="absolute bottom-4 left-4 bg-white/95 backdrop-blur border border-gray-200 rounded-lg p-3 shadow-lg">
              <h4 className="font-semibold text-sm text-gray-800 mb-2">Status Legend</h4>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <div className="w-4 h-4 rounded-full bg-green-500 border-2 border-green-700"></div>
                  <span className="text-gray-700">Visited / Completed</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <div className="w-4 h-4 rounded-full bg-yellow-400 border-2 border-yellow-600"></div>
                  <span className="text-gray-700">Planned</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <div className="w-4 h-4 rounded-full bg-red-500 border-2 border-red-700"></div>
                  <span className="text-gray-700">Cancelled</span>
                </div>
              </div>
            </div>

            {/* Attribution */}
            <div className="absolute bottom-4 right-4 text-xs text-gray-500 bg-white/80 px-2 py-1 rounded pointer-events-none">
              © OpenStreetMap contributors
            </div>
          </div>
        </div>

        {/* Destination Details - Takes 1 column on desktop */}
        <div className="lg:col-span-1">
          <div className="h-full rounded-lg border border-gray-200 bg-white overflow-y-auto shadow-sm">
            {selectedDestination ? (
              <div className="p-4">
                {/* Status Badge */}
                <div className="mb-3">
                  <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${
                    selectedDestination.status === "visited" || selectedDestination.status === "completed"
                      ? "bg-green-100 text-green-800"
                      : selectedDestination.status === "planned"
                      ? "bg-yellow-100 text-yellow-800"
                      : "bg-red-100 text-red-800"
                  }`}>
                    {selectedDestination.status.toUpperCase()}
                  </span>
                </div>

                {/* Title */}
                <h3 className="font-bold text-lg text-slate-900 mb-1">
                  {selectedDestination.city}
                </h3>
                <p className="text-sm text-gray-600 mb-3">
                  {selectedDestination.country}
                </p>

                {/* Image */}
                {selectedDestination.image_url && (
                  <img
                    src={selectedDestination.image_url}
                    alt={selectedDestination.city}
                    className="w-full h-32 object-cover rounded-lg mb-3"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                )}

                {/* Details */}
                <div className="space-y-2 text-sm border-t pt-3">
                  {selectedDestination.travel_type && (
                    <div>
                      <span className="text-gray-600">Travel Type:</span>
                      <span className="ml-2 font-medium capitalize">{selectedDestination.travel_type}</span>
                    </div>
                  )}

                  {selectedDestination.season && (
                    <div>
                      <span className="text-gray-600">Season:</span>
                      <span className="ml-2 font-medium capitalize">{selectedDestination.season}</span>
                    </div>
                  )}

                  {selectedDestination.budget && (
                    <div>
                      <span className="text-gray-600">Budget:</span>
                      <span className="ml-2 font-medium">${selectedDestination.budget}</span>
                    </div>
                  )}

                  {selectedDestination.rating && (
                    <div>
                      <span className="text-gray-600">Rating:</span>
                      <span className="ml-2">{"⭐".repeat(Math.round(selectedDestination.rating))}</span>
                    </div>
                  )}
                </div>

                {/* Notes */}
                {selectedDestination.notes && (
                  <div className="mt-3 pt-3 border-t">
                    <p className="text-xs text-gray-600 mb-1">Notes:</p>
                    <p className="text-sm text-gray-700 line-clamp-3">{selectedDestination.notes}</p>
                  </div>
                )}

                {/* Coordinates */}
                <div className="mt-3 pt-3 border-t text-xs">
                  <p className="text-gray-600">
                    📍 {selectedDestination.latitude?.toFixed(4)}, {selectedDestination.longitude?.toFixed(4)}
                  </p>
                </div>

                <button
                  onClick={() => setSelectedDestination(null)}
                  className="mt-4 w-full px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 text-sm font-medium rounded-lg transition-colors"
                >
                  Close
                </button>
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center p-4 text-center">
                <div className="text-4xl mb-2">🗺️</div>
                <p className="text-gray-600 text-sm font-medium">Click on a marker</p>
                <p className="text-gray-500 text-xs mt-1">to see destination details</p>
                <div className="mt-6 pt-6 border-t w-full text-xs text-gray-600">
                  <p className="font-semibold mb-2">Total Destinations:</p>
                  <p className="text-lg font-bold text-slate-900">{destinations.length}</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DestinationsMap;

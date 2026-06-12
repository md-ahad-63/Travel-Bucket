"use client";

import React, { useEffect, useRef, useState } from "react";
import "leaflet/dist/leaflet.css";

interface MapSelectorProps {
  lat?: number;
  lng?: number;
  onLocationSelect: (lat: number, lng: number) => void;
}

const MapSelector: React.FC<MapSelectorProps> = ({
  lat = 20.5937,
  lng = 78.9629,
  onLocationSelect,
}) => {
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    if (!isClient || typeof window === "undefined") return;

    // Dynamic import to avoid SSR issues
    const initMap = async () => {
      try {
        const L = (await import("leaflet")).default;

        // Wait for DOM element to exist
        let mapContainer = document.getElementById("map-selector");
        let attempts = 0;
        while (!mapContainer && attempts < 50) {
          await new Promise((resolve) => setTimeout(resolve, 50));
          mapContainer = document.getElementById("map-selector");
          attempts++;
        }

        if (!mapContainer) {
          console.error("Map container not found");
          return;
        }

        // Clean up existing map if it exists
        if (mapRef.current) {
          mapRef.current.remove();
          mapRef.current = null;
        }

        // Ensure the container has proper dimensions
        mapContainer.style.height = "16rem"; // h-64

        // Initialize map
        const map = L.map("map-selector").setView([lat, lng], 4);

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution:
            '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          maxZoom: 19,
        }).addTo(map);

        // Add click handler
        map.on("click", (e: any) => {
          const { lat, lng } = e.latlng;

          // Remove old marker
          if (markerRef.current) {
            map.removeLayer(markerRef.current);
          }

          // Add new marker
          const marker = L.marker([lat, lng], {
            draggable: true,
          }).addTo(map);

          marker.on("dragend", () => {
            const pos = marker.getLatLng();
            onLocationSelect(pos.lat, pos.lng);
          });

          markerRef.current = marker;
          onLocationSelect(lat, lng);
        });

        // Add initial marker if coordinates provided
        if (lat && lng) {
          const marker = L.marker([lat, lng], {
            draggable: true,
          }).addTo(map);

          marker.on("dragend", () => {
            const pos = marker.getLatLng();
            onLocationSelect(pos.lat, pos.lng);
          });

          markerRef.current = marker;
        }

        mapRef.current = map;

        // Trigger map resize to ensure proper rendering
        setTimeout(() => {
          map.invalidateSize();
        }, 100);
      } catch (error) {
        console.error("Error loading map:", error);
      }
    };

    initMap();

    return () => {
      // Cleanup map on unmount
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [isClient, lat, lng, onLocationSelect]);

  return (
    <div className="rounded-lg overflow-hidden border border-gray-200">
      <div id="map-selector" className="w-full rounded-lg" style={{ height: "16rem" }} />
      <div className="bg-blue-50 px-3 py-2 text-xs text-blue-700 border-t border-gray-200">
        💡 Click on the map to select a location, or drag the marker to adjust
      </div>
    </div>
  );
};

export default MapSelector;

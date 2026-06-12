"use client";

import React, { useState, useEffect } from "react";
import {
  Image as ImageIcon,
  Trash2,
  Plus,
  MapPin,
  Calendar,
} from "lucide-react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import Image from "next/image";
import { apiRequest } from "@/lib/api";
import DeleteConfirmDialog from "@/components/DeleteConfirmDialog";

export default function MemoriesPage() {
  const [user, setUser] = useState<any>(null);
  const [memories, setMemories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedMemory, setSelectedMemory] = useState<any>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    destination_id: "",
    visit_date: "",
    images: [] as string[],
    video_url: "",
  });
  const [destinations, setDestinations] = useState<any[]>([]);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      setUser(userData);
      fetchMemories(userData.id);
      fetchDestinations(userData.id);
    }
  }, []);

  const fetchMemories = async (userId: number) => {
    setLoading(true);
    try {
      const res = await apiRequest(`/memories/get_all.php?user_id=${userId}`);
      if (res.success && res.data?.memories) {
        setMemories(res.data.memories);
      } else {
        setMemories([]);
      }
    } catch (error) {
      console.error("Error fetching memories:", error);
      setMemories([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchDestinations = async (userId: number) => {
    try {
      const res = await apiRequest(`/destinations/get_all.php?user_id=${userId}&limit=200`);
      if (res.success && res.data?.destinations) {
        setDestinations(res.data.destinations);
      }
    } catch (error) {
      console.error("Error fetching destinations:", error);
    }
  };

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !formData.destination_id) return;

    try {
      const res = await apiRequest("/memories/create.php", {
        method: "POST",
        body: JSON.stringify({
          user_id: user.id,
          destination_id: parseInt(formData.destination_id),
          title: formData.title,
          description: formData.description,
          images: formData.images.length > 0 ? formData.images : undefined,
          video_url: formData.video_url || null,
          visit_date: formData.visit_date || new Date().toISOString().split('T')[0],
        }),
      });

      if (res.success) {
        setMemories([res.data, ...memories]);
        setAddOpen(false);
        setFormData({
          title: "",
          description: "",
          destination_id: "",
          visit_date: "",
          images: [],
          video_url: "",
        });
      }
    } catch (error) {
      console.error("Error creating memory:", error);
    }
  };

  const handleDeleteMemory = async () => {
    if (!selectedMemory || !user) return;

    try {
      await apiRequest("/memories/delete.php", {
        method: "DELETE",
        body: JSON.stringify({
          id: selectedMemory.id,
          user_id: user.id,
        }),
      });

      setMemories(memories.filter((m) => m.id !== selectedMemory.id));
      setDeleteOpen(false);
      setSelectedMemory(null);
    } catch (error) {
      console.error("Error deleting memory:", error);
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
      {/* Title & Add Button */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Travel Memories</h1>
          <p className="text-sm text-gray-500 mt-1">
            Capture and share your travel moments
          </p>
        </div>
        <Button
          onClick={() => setAddOpen(!addOpen)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2"
        >
          <Plus className="size-4" />
          New Memory
        </Button>
      </div>

      {/* Add Memory Form */}
      {addOpen && (
        <div className="bg-white rounded-lg ring-1 ring-gray-100 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">Add Memory</h2>
          <form onSubmit={handleAddMemory} className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700">
                Destination <span className="text-red-500">*</span>
              </label>
              <select
                value={formData.destination_id}
                onChange={(e) =>
                  setFormData({ ...formData, destination_id: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm cursor-pointer"
                required
              >
                <option value="" className="text-gray-400">Select a destination...</option>
                {destinations.map((d) => (
                  <option key={d.id} value={d.id} className="text-slate-900 bg-white">
                    {d.city}, {d.country}
                  </option>
                ))}
              </select>
            </div>

            <Input
              placeholder="Memory title"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
            />

            <Textarea
              placeholder="Memory description"
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              rows={3}
              required
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                type="date"
                value={formData.visit_date}
                onChange={(e) =>
                  setFormData({ ...formData, visit_date: e.target.value })
                }
              />
              <Input
                placeholder="Video URL (optional)"
                value={formData.video_url}
                onChange={(e) =>
                  setFormData({ ...formData, video_url: e.target.value })
                }
              />
            </div>

            <div className="flex gap-2">
              <Button
                type="submit"
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                Save Memory
              </Button>
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Memories Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {memories.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <ImageIcon className="size-12 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500">
              No memories yet. Create your first memory to get started!
            </p>
          </div>
        ) : (
          memories.map((memory) => (
            <div
              key={memory.id}
              className="rounded-xl bg-white ring-1 ring-gray-100 overflow-hidden hover:shadow-md transition"
            >
              {/* Image */}
              <div className="relative h-40 overflow-hidden bg-gray-200">
                {memory.images && (typeof memory.images === 'string' ? JSON.parse(memory.images) : memory.images)?.[0] ? (
                  <Image
                    src={(typeof memory.images === 'string' ? JSON.parse(memory.images) : memory.images)[0]}
                    alt={memory.title}
                    fill
                    className="object-cover hover:scale-105 transition duration-300"
                    onError={(e) => {
                      const img = e.currentTarget;
                      img.src = "/images/destination1.png";
                    }}
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-purple-100 to-purple-50 flex items-center justify-center">
                    <ImageIcon className="size-12 text-purple-300" />
                  </div>
                )}
              </div>

              {/* Details */}
              <div className="p-4 space-y-3">
                <div>
                  <h3 className="font-semibold text-slate-900 line-clamp-1">
                    {memory.title}
                  </h3>
                  <p className="text-sm text-gray-600 line-clamp-2 mt-1">
                    {memory.description}
                  </p>
                </div>

                {memory.visit_date && (
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Calendar className="size-3.5" />
                    {new Date(memory.visit_date).toLocaleDateString()}
                  </div>
                )}

                {/* Delete Button */}
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full gap-2 h-8 text-red-500 hover:text-red-700"
                  onClick={() => {
                    setSelectedMemory(memory);
                    setDeleteOpen(true);
                  }}
                >
                  <Trash2 className="size-3.5" />
                  Delete
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        name={selectedMemory?.title || ""}
        onConfirm={handleDeleteMemory}
      />
    </div>
  );
}

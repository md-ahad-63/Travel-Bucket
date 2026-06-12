"use client";

import React, { useState, useEffect } from "react";
import { Search, Plus, User, LogOut, Settings, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import AddDestinationDialog from "@/components/AddDestinationDialog";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface DashboardNavbarProps {
  onDestinationAdded?: () => void;
}

const DashboardNavbar = ({ onDestinationAdded }: DashboardNavbarProps) => {
  const [addOpen, setAddOpen] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const router = useRouter();

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const handleAddSuccess = () => {
    setAddOpen(false);
    if (onDestinationAdded) {
      onDestinationAdded();
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    window.location.href = "/signin";
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/dashboard/destinations?search=${encodeURIComponent(searchQuery)}`);
      setSearchQuery("");
    }
  };

  const clearSearch = () => {
    setSearchQuery("");
  };

  return (
    <>
      <div className="sticky top-14 md:top-0 z-30 bg-white border-b border-gray-100 px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex items-center gap-3 justify-between">
          <form onSubmit={handleSearch} className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-gray-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search destinations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-10 h-10 rounded-lg border border-gray-200 bg-white text-slate-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
              autoComplete="off"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={clearSearch}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
              >
                <X className="size-4" />
              </button>
            )}
          </form>
          
          <div className="flex items-center gap-2 sm:gap-3">
            <Button
              onClick={() => setAddOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white gap-2 shrink-0"
            >
              <Plus className="size-4" />
              <span className="hidden sm:inline">Add Destination</span>
              <span className="sm:hidden">Add</span>
            </Button>

            {/* Profile Menu */}
            <div className="relative">
              <button
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-gray-50 transition"
              >
                <div className="size-8 rounded-full bg-emerald-100 flex items-center justify-center">
                  <User className="size-4 text-emerald-600" />
                </div>
                <span className="hidden sm:inline text-sm font-medium text-gray-700 max-w-[100px] truncate">
                  {user?.name || "Profile"}
                </span>
              </button>

              {/* Dropdown Menu */}
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg border border-gray-100 shadow-lg overflow-hidden">
                  <div className="px-4 py-3 border-b border-gray-100">
                    <p className="text-sm font-semibold text-gray-900">{user?.name}</p>
                    <p className="text-xs text-gray-500">{user?.email}</p>
                  </div>
                  
                  <Link href="/dashboard/profile">
                    <button className="w-full px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-2 transition">
                      <Settings className="size-4" />
                      Profile Settings
                    </button>
                  </Link>

                  <button
                    onClick={handleLogout}
                    className="w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50 flex items-center gap-2 transition border-t border-gray-100"
                  >
                    <LogOut className="size-4" />
                    Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <AddDestinationDialog 
        open={addOpen} 
        onOpenChange={setAddOpen} 
        onSuccess={handleAddSuccess}
      />

      {/* Close profile menu on outside click */}
      {profileOpen && (
        <div
          className="fixed inset-0 z-20"
          onClick={() => setProfileOpen(false)}
        />
      )}
    </>
  );
};

export default DashboardNavbar;

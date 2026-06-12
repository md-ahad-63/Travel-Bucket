"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Map,
  Heart,
  UserRound,
  LogOut,
  Plane,
  Image as ImageIcon,
  MessageCircle,
  BarChart3,
  Shield,
  Compass,
} from "lucide-react";

const mainMenuItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
  { icon: Map, label: "Map View", href: "/dashboard/map" },
  { icon: Compass, label: "My Destinations", href: "/dashboard/destinations" },
  { icon: Heart, label: "Favorites", href: "/dashboard/favorites" },
  { icon: UserRound, label: "Profile", href: "/dashboard/profile" },
];

const secondaryMenuItems = [
  { icon: Plane, label: "Travel Plans", href: "/dashboard/travel-plans" },
  { icon: ImageIcon, label: "Memories", href: "/dashboard/memories" },
  { icon: MessageCircle, label: "Community", href: "/dashboard/reviews" },
  { icon: BarChart3, label: "Statistics", href: "/dashboard/statistics" },
];

const Sidebar = () => {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = React.useState<any>(null);

  React.useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      setUser(JSON.parse(storedUser));
    }
  }, []);

  const handleLogout = (e: React.MouseEvent) => {
    e.preventDefault();
    localStorage.removeItem("user");
    router.push("/");
  };

  const renderNavLink = (item: any) => {
    const isActive = pathname === item.href;
    return (
      <Link
        key={item.href}
        href={item.href}
        className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition ${
          isActive
            ? "bg-emerald-50 text-emerald-700"
            : "text-gray-500 hover:bg-gray-50 hover:text-gray-700"
        }`}
      >
        <item.icon className="size-5" strokeWidth={isActive ? 2 : 1.5} />
        {item.label}
      </Link>
    );
  };

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-60 flex-col bg-white border-r border-gray-100 h-screen sticky top-0 shrink-0">
        <div className="p-5">
          <Link href="/">
            <Image
              src="/images/logotb.png"
              alt="Travel Bucket"
              width={160}
              height={40}
              className="h-10 w-auto object-contain"
              priority
            />
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          {/* Admin Navigation */}
          {user?.role === "admin" ? (
            <>
              {/* Admin Controls */}
              <div className="border-t border-gray-100 pt-4 space-y-1">
                <p className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  Admin
                </p>
                {renderNavLink({
                  icon: BarChart3,
                  label: "Statistics",
                  href: "/dashboard/statistics",
                })}
                {renderNavLink({
                  icon: Shield,
                  label: "Admin Panel",
                  href: "/dashboard/admin",
                })}
              </div>
            </>
          ) : (
            <>
              {/* Regular User Main Navigation */}
              <div className="space-y-1">
                {mainMenuItems.map(renderNavLink)}
              </div>

              {/* Regular User Secondary Navigation */}
              <div className="border-t border-gray-100 pt-4 space-y-1">
                <p className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  Travel
                </p>
                {secondaryMenuItems.map(renderNavLink)}
              </div>
            </>
          )}
        </nav>

        <div className="p-3 border-t border-gray-100">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-red-500 hover:bg-red-50 transition w-full text-left"
          >
            <LogOut className="size-5" strokeWidth={1.5} />
            Logout
          </button>
        </div>
      </aside>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 safe-area-pb">
        <div className="flex items-center justify-around h-16 overflow-x-auto">
          {(user?.role === "admin" 
            ? [
                { icon: BarChart3, label: "Statistics", href: "/dashboard/statistics" },
                { icon: Shield, label: "Admin", href: "/dashboard/admin" },
              ]
            : mainMenuItems
          ).map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg transition flex-shrink-0 ${
                  isActive
                    ? "text-emerald-600"
                    : "text-gray-400"
                }`}
              >
                <item.icon className="size-5" strokeWidth={isActive ? 2.2 : 1.5} />
                <span className="text-[10px] font-medium">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
};

export default Sidebar;

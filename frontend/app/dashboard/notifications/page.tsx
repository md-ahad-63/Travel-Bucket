"use client";

import React, { useState, useEffect } from "react";
import {
  Bell,
  Trash2,
  CheckCircle2,
  Share2,
  MessageCircle,
  Heart,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiRequest } from "@/lib/api";

const notificationIcons: { [key: string]: any } = {
  share: Share2,
  review: MessageCircle,
  favorite: Heart,
};

export default function NotificationsPage() {
  const [user, setUser] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread">("all");

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      setUser(userData);
      fetchNotifications(userData.id);
    }
  }, []);

  const fetchNotifications = async (userId: number, isRead?: number) => {
    setLoading(true);
    try {
      let url = `/notifications/get_all.php?user_id=${userId}`;
      if (isRead !== undefined) {
        url += `&is_read=${isRead}`;
      }
      const res = await apiRequest(url);
      if (res.success && res.data?.notifications) {
        setNotifications(res.data.notifications);
      } else {
        setNotifications([]);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (notifId: number) => {
    if (!user) return;

    try {
      await apiRequest("/notifications/mark_read.php", {
        method: "PUT",
        body: JSON.stringify({
          user_id: user.id,
          notification_id: notifId,
        }),
      });

      setNotifications((prev) =>
        prev.map((n) => (n.id === notifId ? { ...n, is_read: 1 } : n))
      );
    } catch (error) {
      console.error("Error marking notification as read:", error);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (!user) return;

    try {
      await apiRequest("/notifications/mark_read.php", {
        method: "PUT",
        body: JSON.stringify({
          user_id: user.id,
          mark_all: true,
        }),
      });

      setNotifications((prev) =>
        prev.map((n) => ({ ...n, is_read: 1 }))
      );
    } catch (error) {
      console.error("Error marking all as read:", error);
    }
  };

  const handleDelete = async (notifId: number) => {
    if (!user) return;

    try {
      await apiRequest("/notifications/delete.php", {
        method: "DELETE",
        body: JSON.stringify({
          user_id: user.id,
          notification_id: notifId,
        }),
      });

      setNotifications((prev) => prev.filter((n) => n.id !== notifId));
    } catch (error) {
      console.error("Error deleting notification:", error);
    }
  };

  const filtered = notifications.filter((n) => {
    if (filter === "unread") return !n.is_read;
    return true;
  });

  const unreadCount = notifications.filter((n) => !n.is_read).length;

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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Notifications</h1>
          <p className="text-sm text-gray-500 mt-1">
            {unreadCount} unread notification{unreadCount !== 1 ? "s" : ""}
          </p>
        </div>
        {unreadCount > 0 && (
          <Button
            variant="outline"
            onClick={handleMarkAllAsRead}
            className="gap-2"
          >
            <CheckCircle2 className="size-4" />
            Mark All as Read
          </Button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        <button
          onClick={() => setFilter("all")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            filter === "all"
              ? "bg-emerald-100 text-emerald-700"
              : "text-gray-500 hover:bg-gray-100"
          }`}
        >
          All ({notifications.length})
        </button>
        <button
          onClick={() => setFilter("unread")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            filter === "unread"
              ? "bg-emerald-100 text-emerald-700"
              : "text-gray-500 hover:bg-gray-100"
          }`}
        >
          Unread ({unreadCount})
        </button>
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="text-center py-12">
            <Bell className="size-12 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500">
              {notifications.length === 0
                ? "No notifications yet"
                : "No unread notifications"}
            </p>
          </div>
        ) : (
          filtered.map((notif) => {
            const Icon = notificationIcons[notif.type] || Bell;
            return (
              <div
                key={notif.id}
                className={`rounded-lg p-4 ring-1 flex items-start gap-4 transition ${
                  notif.is_read
                    ? "bg-gray-50 ring-gray-100"
                    : "bg-emerald-50 ring-emerald-200"
                }`}
              >
                <div
                  className={`size-10 rounded-lg flex items-center justify-center shrink-0 ${
                    notif.is_read
                      ? "bg-gray-200 text-gray-600"
                      : "bg-emerald-200 text-emerald-600"
                  }`}
                >
                  <Icon className="size-5" />
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-slate-900">
                    {notif.title}
                  </h3>
                  <p className="text-sm text-gray-600 mt-1">
                    {notif.message}
                  </p>
                  <p className="text-xs text-gray-400 mt-2">
                    {new Date(notif.created_at).toLocaleDateString()} at{" "}
                    {new Date(notif.created_at).toLocaleTimeString()}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {!notif.is_read && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleMarkAsRead(notif.id)}
                      className="h-8 text-xs"
                    >
                      Mark Read
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleDelete(notif.id)}
                    className="h-8 text-red-500 hover:text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

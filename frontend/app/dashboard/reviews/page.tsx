"use client";

import React, { useState, useEffect } from "react";
import {
  Star,
  MessageCircle,
  Calendar,
  MapPin,
  Edit2,
  Trash2,
  Plus,
  User,
  Send,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest } from "@/lib/api";
import DeleteConfirmDialog from "@/components/DeleteConfirmDialog";
import Image from "next/image";

export default function ReviewsPage() {
  const [user, setUser] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [communityReviews, setCommunityReviews] = useState<any[]>([]);
  const [destinations, setDestinations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"community" | "my">("community");
  const [addOpen, setAddOpen] = useState(false);
  const [editingReview, setEditingReview] = useState<any>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [selectedReview, setSelectedReview] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    destination_id: "",
    rating: "5",
    review_text: "",
    visited_date: "",
  });
  const [expandedComments, setExpandedComments] = useState<Record<number, boolean>>({});
  const [comments, setComments] = useState<Record<number, any[]>>({});
  const [commentText, setCommentText] = useState<Record<number, string>>({});

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      setUser(userData);
      fetchUserReviews(userData.id);
      fetchCommunityReviews();
      fetchDestinations(userData.id);
    }
  }, []);

  const fetchCommunityReviews = async () => {
    try {
      const res = await apiRequest("/reviews/get_all.php");
      if (res.success) {
        setCommunityReviews(res.data.reviews || []);
      }
    } catch (error) {
      console.error("Error fetching community feed:", error);
    }
  };

  const fetchComments = async (reviewId: number) => {
    try {
      const res = await apiRequest(`/reviews/get_comments.php?review_id=${reviewId}`);
      if (res.success) {
        setComments((prev) => ({ ...prev, [reviewId]: res.data }));
      }
    } catch (error) {
      console.error("Error fetching comments:", error);
    }
  };

  const toggleComments = (reviewId: number) => {
    setExpandedComments((prev) => {
      const isExpanded = !!prev[reviewId];
      if (!isExpanded) {
        fetchComments(reviewId);
      }
      return { ...prev, [reviewId]: !isExpanded };
    });
  };

  const handleAddComment = async (reviewId: number) => {
    const text = commentText[reviewId]?.trim();
    if (!user || !text) return;

    try {
      const res = await apiRequest("/reviews/add_comment.php", {
        method: "POST",
        body: JSON.stringify({
          review_id: reviewId,
          user_id: user.id,
          comment_text: text,
        }),
      });

      if (res.success) {
        setComments((prev) => ({
          ...prev,
          [reviewId]: [...(prev[reviewId] || []), res.data],
        }));
        setCommentText((prev) => ({ ...prev, [reviewId]: "" }));
        
        const updateCount = (list: any[]) => list.map(r => r.id === reviewId ? { ...r, comment_count: (r.comment_count || 0) + 1 } : r);
        setCommunityReviews(prev => updateCount(prev));
        setReviews(prev => updateCount(prev));
      }
    } catch (error) {
      console.error("Error adding comment:", error);
    }
  };

  const fetchUserReviews = async (userId: number) => {
    setLoading(true);
    try {
      const res = await apiRequest(`/destinations/get_all.php?user_id=${userId}&limit=200`);
      if (res.success && res.data?.destinations) {
        const allReviews: any[] = [];
        for (const dest of res.data.destinations) {
          try {
            const reviewRes = await apiRequest(
              `/reviews/by-destination.php?destination_id=${dest.id}`
            );
            if (reviewRes.success && reviewRes.data?.reviews) {
              const userReviews = reviewRes.data.reviews.filter(
                (r: any) => r.user_id === userId
              );
              const userReviewsWithDest = userReviews.map((r: any) => ({
                ...r,
                destination_city: dest.city,
                destination_country: dest.country
              }));
              allReviews.push(...userReviewsWithDest);
            }
          } catch (err) {}
        }
        setReviews(allReviews.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()));
      }
    } catch (error) {
      console.error("Error fetching reviews:", error);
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

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !formData.destination_id) return;
    setError(null);

    try {
      const endpoint = editingReview ? "/reviews/update.php" : "/reviews/create.php";
      const method = editingReview ? "PUT" : "POST";
      const body: any = {
        user_id: user.id,
        destination_id: parseInt(formData.destination_id),
        rating: parseInt(formData.rating),
        review_text: formData.review_text,
        visited_date: formData.visited_date,
      };

      if (editingReview) body.id = editingReview.id;

      const res = await apiRequest(endpoint, {
        method,
        body: JSON.stringify(body),
      });

      if (res.success) {
        fetchUserReviews(user.id);
        fetchCommunityReviews();
        setAddOpen(false);
        setEditingReview(null);
        setFormData({ destination_id: "", rating: "5", review_text: "", visited_date: "" });
      }
    } catch (error: any) {
      const errorMsg = error?.message || "Error saving review";
      setError(errorMsg);
      console.error("Error saving review:", error);
    }
  };

  const handleDeleteReview = async () => {
    if (!selectedReview || !user) return;
    try {
      await apiRequest("/reviews/delete.php", {
        method: "DELETE",
        body: JSON.stringify({ id: selectedReview.id, user_id: user.id }),
      });
      fetchUserReviews(user.id);
      fetchCommunityReviews();
      setDeleteOpen(false);
      setSelectedReview(null);
    } catch (error) {
      console.error("Error deleting review:", error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  const ReviewCard = ({ review, isCommunity }: { review: any, isCommunity: boolean }) => (
    <div className="bg-white rounded-xl ring-1 ring-gray-100 overflow-hidden shadow-sm hover:shadow-md transition">
      <div className="p-5 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 overflow-hidden">
              {review.reviewer_avatar ? (
                <Image src={review.reviewer_avatar} alt={review.reviewer_name} width={40} height={40} className="object-cover" />
              ) : (
                <User className="size-5" />
              )}
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">{isCommunity ? review.reviewer_name : "You"}</p>
              <div className="flex items-center gap-1.5 text-[10px] text-gray-400">
                <Calendar className="size-3" />
                {new Date(review.created_at).toLocaleDateString()}
              </div>
            </div>
          </div>
          <div className="flex text-xs bg-amber-50 px-2 py-1 rounded-full border border-amber-100 font-bold text-amber-600">
            {review.rating}/5 ⭐
          </div>
        </div>

        {/* Content */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-emerald-600 flex items-center gap-1 uppercase tracking-wider">
            <MapPin className="size-3" />
            {review.destination_city || "Destination"}, {review.destination_country || ""}
          </p>
          <p className="text-sm text-gray-600 leading-relaxed italic">
            "{review.review_text}"
          </p>
        </div>

        {/* Actions/Stats */}
        <div className="flex items-center justify-between pt-2 border-t border-gray-50">
          <div className="flex gap-4">
            <button 
              onClick={() => toggleComments(review.id)}
              className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-emerald-600 transition"
            >
              <MessageCircle className="size-4" />
              {review.comment_count || 0} Comments
            </button>
          </div>
          {!isCommunity && (
            <div className="flex gap-2">
              <Button size="icon" variant="ghost" className="size-8 text-gray-400 hover:text-emerald-600" onClick={() => {
                setEditingReview(review);
                setFormData({
                  destination_id: review.destination_id.toString(),
                  rating: review.rating.toString(),
                  review_text: review.review_text || "",
                  visited_date: review.visited_date || "",
                });
                setAddOpen(true);
              }}>
                <Edit2 className="size-3.5" />
              </Button>
              <Button size="icon" variant="ghost" className="size-8 text-gray-400 hover:text-red-500" onClick={() => {
                setSelectedReview(review);
                setDeleteOpen(true);
              }}>
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          )}
        </div>

        {/* Comment Section */}
        {expandedComments[review.id] && (
          <div className="pt-2 space-y-4 animate-in slide-in-from-top-2 duration-300">
            <div className="space-y-3 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
              {(comments[review.id] || []).length === 0 ? (
                <p className="text-xs text-center text-gray-400 py-3 bg-gray-50 rounded-lg italic">No comments yet. Start the conversation!</p>
              ) : (
                comments[review.id].map((c) => (
                  <div key={c.id} className="flex gap-2 bg-gray-50 p-3 rounded-xl border border-gray-100">
                    <div className="size-7 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 shrink-0 text-[10px] font-bold">
                      {c.user_avatar ? (
                        <Image src={c.user_avatar} alt={c.user_name} width={28} height={28} className="rounded-full object-cover" />
                      ) : (
                        c.user_name?.charAt(0) || "U"
                      )}
                    </div>
                    <div className="flex-1 space-y-0.5">
                      <p className="text-[11px] font-bold text-slate-800">{c.user_name}</p>
                      <p className="text-xs text-gray-600">{c.comment_text}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
            {/* Add Comment */}
            <div className="w-full flex gap-2 bg-white ring-2 ring-emerald-200 p-2 rounded-lg focus-within:ring-emerald-400 transition items-end">
              <textarea
                placeholder="Suggest or comment..."
                value={commentText[review.id] || ""}
                onChange={(e) => setCommentText((prev) => ({ ...prev, [review.id]: e.target.value }))}
                className="flex-1 min-h-10 max-h-20 text-xs text-slate-900 bg-transparent border-none focus:outline-none placeholder:text-gray-400 resize-none overflow-auto"
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && e.ctrlKey) {
                    handleAddComment(review.id);
                  }
                }}
              />
              <Button size="icon" className="size-7 bg-emerald-600 hover:bg-emerald-700 rounded-full shrink-0" onClick={() => handleAddComment(review.id)}>
                <Send className="size-3" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6 max-w-2xl mx-auto">
      {/* Title & Tabs */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Explore Feed</h1>
          <p className="text-sm text-gray-500 mt-1">See what others are saying</p>
        </div>
        <div className="flex p-1 bg-gray-100 rounded-xl w-full sm:w-auto">
          <button
            onClick={() => setActiveTab("community")}
            className={`flex-1 sm:flex-none px-6 py-2 text-xs font-bold rounded-lg transition ${
              activeTab === "community" ? "bg-white text-emerald-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Community
          </button>
          <button
            onClick={() => setActiveTab("my")}
            className={`flex-1 sm:flex-none px-6 py-2 text-xs font-bold rounded-lg transition ${
              activeTab === "my" ? "bg-white text-emerald-600 shadow-sm" : "text-gray-500 hover:text-gray-700"
            }`}
          >
            My Feed
          </button>
        </div>
      </div>

      {/* Add Review Button */}
      <Button
        onClick={() => {
          setEditingReview(null);
          setFormData({ destination_id: "", rating: "5", review_text: "", visited_date: "" });
          setError(null);
          setAddOpen(!addOpen);
        }}
        className="w-full bg-emerald-50 text-emerald-600 hover:bg-emerald-100 border-2 border-dashed border-emerald-200 h-12 rounded-xl gap-2"
      >
        <Plus className="size-4" />
        Share your experience
      </Button>

      {/* Add/Edit Form */}
      {addOpen && (
        <div className="bg-white rounded-xl ring-1 ring-gray-100 p-6 space-y-4 shadow-sm animate-in zoom-in-95 duration-200">
          <h2 className="text-lg font-bold text-slate-900">
            {editingReview ? "Edit Review" : "Write a Review"}
          </h2>
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-sm text-red-700 font-medium">{error}</p>
              {error.includes("already reviewed") && (
                <p className="text-xs text-red-600 mt-2">Please edit your existing review instead.</p>
              )}
            </div>
          )}
          <form onSubmit={handleAddReview} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Destination</label>
              <select
                value={formData.destination_id}
                onChange={(e) => setFormData({ ...formData, destination_id: e.target.value })}
                className="w-full px-3 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm bg-gray-50"
                required
              >
                <option value="">Select a destination...</option>
                {destinations.map((d) => (
                  <option key={d.id} value={d.id}>{d.city}, {d.country}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Rating</label>
                <select
                  value={formData.rating}
                  onChange={(e) => setFormData({ ...formData, rating: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm bg-gray-50"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>{"⭐".repeat(r)} {r}/5</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Visit Date</label>
                <Input type="date" value={formData.visited_date} onChange={(e) => setFormData({ ...formData, visited_date: e.target.value })} className="bg-gray-50 border-gray-200 rounded-lg" />
              </div>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Review Text</label>
              <Textarea
                placeholder="How was your trip? Share your tips..."
                value={formData.review_text}
                onChange={(e) => setFormData({ ...formData, review_text: e.target.value })}
                rows={4}
                className="bg-gray-50 border-gray-200 rounded-lg"
                required
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 flex-1 rounded-lg h-11 font-bold">
                {editingReview ? "Update Review" : "Post Review"}
              </Button>
              <Button type="button" variant="outline" className="rounded-lg h-11 px-6" onClick={() => { setAddOpen(false); setEditingReview(null); setError(null); }}>
                Cancel
              </Button>
            </div>
          </form>
        </div>
      )}

      {/* Feed List */}
      <div className="space-y-6 pb-20">
        {(activeTab === "community" ? communityReviews : reviews).length === 0 ? (
          <div className="text-center py-20 bg-white rounded-xl ring-1 ring-gray-100 shadow-sm">
            <MessageCircle className="size-12 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500 font-medium">No reviews found in this feed.</p>
          </div>
        ) : (
          (activeTab === "community" ? communityReviews : reviews).map((review) => (
            <ReviewCard key={review.id} review={review} isCommunity={activeTab === "community"} />
          ))
        )}
      </div>

      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        name="this review"
        onConfirm={handleDeleteReview}
      />
    </div>
  );
}

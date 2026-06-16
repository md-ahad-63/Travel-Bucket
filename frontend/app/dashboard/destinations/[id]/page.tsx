"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  CalendarDays,
  Wallet,
  Tag,
  Thermometer,
  Flag,
  Heart,
  Pencil,
  Trash2,
  Share2,
  NotebookPen,
  Star,
  MessageCircle,
  User,
  Calendar,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import Image from "next/image";
import { apiRequest } from "@/lib/api";
import DeleteConfirmDialog from "@/components/DeleteConfirmDialog";
import EditDestinationDialog from "@/components/EditDestinationDialog";

export default function DestinationDetailPage() {
  const params = useParams();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [dest, setDest] = useState<any>(null);
  const [reviews, setReviews] = useState<any[]>([]);
  const [userReview, setUserReview] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [reviewMessage, setReviewMessage] = useState("");
  const [reviewForm, setReviewForm] = useState({
    rating: "5",
    review_text: "",
    visited_date: new Date().toISOString().split('T')[0]
  });
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      setUser(userData);
      fetchDestination(params.id as string, userData.id);
      fetchReviews(params.id as string);
    }
  }, [params.id]);

  const fetchDestination = async (id: string, userId: number) => {
    setLoading(true);
    try {
      const res = await apiRequest(`/destinations/get_one.php?id=${id}&user_id=${userId}`);
      if (res.success) {
        setDest(res.data);
      } else {
        setError(res.message || "Destination not found");
      }
    } catch (err: any) {
      setError(err.message || "Failed to fetch destination");
    } finally {
      setLoading(false);
    }
  };

  const fetchReviews = async (id: string) => {
    try {
      const res = await apiRequest(`/reviews/by-destination.php?destination_id=${id}`);
      if (res.success) {
        const allReviews = res.data.reviews || [];
        setReviews(allReviews);
        
        // Find current user's review
        if (user) {
          const currentUserReview = allReviews.find((r: any) => r.user_id === user.id);
          if (currentUserReview) {
            setUserReview(currentUserReview);
            setReviewForm({
              rating: String(currentUserReview.rating),
              review_text: currentUserReview.review_text,
              visited_date: currentUserReview.visited_date || new Date().toISOString().split('T')[0]
            });
          } else {
            setUserReview(null);
            setReviewForm({
              rating: "5",
              review_text: "",
              visited_date: new Date().toISOString().split('T')[0]
            });
          }
        }
      }
    } catch (error) {
      console.error("Error fetching reviews:", error);
    }
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !dest) return;

    setSubmittingReview(true);
    setReviewMessage("");
    
    try {
      if (userReview) {
        // Update existing review
        const res = await apiRequest("/reviews/update.php", {
          method: "PUT",
          body: JSON.stringify({
            id: userReview.id,
            user_id: user.id,
            rating: parseInt(reviewForm.rating),
            review_text: reviewForm.review_text,
            visited_date: reviewForm.visited_date,
          }),
        });

        if (res.success) {
          setReviewMessage("✅ Review updated successfully!");
          fetchReviews(dest.id);
          setTimeout(() => setReviewMessage(""), 3000);
        }
      } else {
        // Create new review
        const res = await apiRequest("/reviews/create.php", {
          method: "POST",
          body: JSON.stringify({
            user_id: user.id,
            destination_id: dest.id,
            rating: parseInt(reviewForm.rating),
            review_text: reviewForm.review_text,
            visited_date: reviewForm.visited_date,
          }),
        });

        if (res.success) {
          setReviewMessage("✅ Review posted successfully!");
          fetchReviews(dest.id);
          setTimeout(() => setReviewMessage(""), 3000);
        }
      }
    } catch (error: any) {
      const errorMsg = error.message || "Failed to submit review";
      setReviewMessage(`❌ ${errorMsg}`);
      console.error("Error submitting review:", error);
    } finally {
      setSubmittingReview(false);
    }
  };

  const toggleFavorite = async () => {
    if (!user || !dest) return;
    try {
      const res = await apiRequest("/destinations/toggle_favorite.php", {
        method: "POST",
        body: JSON.stringify({
          id: dest.id,
          user_id: user.id,
          is_favorite: dest.is_favorite ? 0 : 1
        }),
      });
      if (res.success) {
        setDest({ ...dest, is_favorite: !dest.is_favorite });
      }
    } catch (error) {
      console.error("Error toggling favorite:", error);
    }
  };

  const handleDelete = async () => {
    if (!dest || !user) return;
    try {
      const res = await apiRequest("/destinations/delete.php", {
        method: "POST",
        body: JSON.stringify({
          id: dest.id,
          user_id: user.id
        }),
      });
      if (res.success) {
        router.push("/dashboard/destinations");
      }
    } catch (error) {
      console.error("Error deleting destination:", error);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
      </div>
    );
  }

  if (error || !dest) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <p className="text-lg font-semibold text-slate-700">
          {error || "Destination not found"}
        </p>
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowLeft className="size-4 mr-1.5" />
          Go Back
        </Button>
      </div>
    );
  }

  const details = [
    { icon: CalendarDays, label: "Travel Date", value: dest.visit_date || "Not set" },
    {
      icon: Wallet,
      label: "Budget",
      value: `${dest.budget_type?.charAt(0).toUpperCase() + dest.budget_type?.slice(1)} · $${dest.budget}`,
    },
    { icon: Thermometer, label: "Season", value: dest.season || "Not set" },
    { icon: Flag, label: "Priority", value: dest.priority || "Medium" },
    { icon: Tag, label: "Travel Type", value: dest.travel_type || "Solo" },
    { icon: MapPin, label: "Country", value: dest.country },
  ];

  return (
    <div className="px-4 sm:px-6 lg:px-8 py-6 space-y-6 max-w-4xl">
      {/* Back */}
      <button
        onClick={() => router.back()}
        className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition"
      >
        <ArrowLeft className="size-4" />
        Back to destinations
      </button>

      {/* Hero Image */}
      <div className="relative rounded-2xl overflow-hidden h-56 sm:h-72 lg:h-80 bg-gray-200">
        {dest.image_url ? (
          <Image
            src={dest.image_url}
            alt={dest.city}
            fill
            className="object-cover"
            priority
            onError={(e) => {
              const img = e.currentTarget;
              img.src = "/images/dashboard1.png";
            }}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-emerald-100 to-emerald-50 flex items-center justify-center">
            <MapPin className="size-16 text-emerald-300" />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        <div className="absolute bottom-4 sm:bottom-6 left-4 sm:left-6 right-4 sm:left-6">
          <div className="flex items-end justify-between">
            <div>
              <span
                className={`inline-block text-xs font-semibold px-2.5 py-1 rounded-full mb-2 ${
                    dest.status === 'visited' ? 'bg-emerald-50 text-emerald-700' : 
                    dest.status === 'planning' ? 'bg-blue-50 text-blue-600' : 'bg-gray-50 text-gray-600'
                }`}
              >
                {dest.status.charAt(0).toUpperCase() + dest.status.slice(1)}
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">
                {dest.city}
              </h1>
              <p className="text-sm text-white/80 flex items-center gap-1 mt-1">
                <MapPin className="size-3.5" />
                {dest.country}
              </p>
            </div>
            <button
              onClick={toggleFavorite}
              className="size-10 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center hover:bg-white/30 transition"
            >
              <Heart
                className={`size-5 ${
                  dest.is_favorite ? "fill-pink-500 text-pink-500" : "text-white"
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2">
        <Button className="gap-1.5 bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300" onClick={() => setEditOpen(true)}>
          <Pencil className="size-3.5" />
          Edit
        </Button>
        <Button 
          className="gap-1.5 bg-red-50 text-red-600 hover:bg-red-100 border border-red-200"
          onClick={() => setDeleteOpen(true)}
        >
          <Trash2 className="size-3.5" />
          Delete
        </Button>
      </div>

      {/* Description / Notes */}
      <div className="rounded-xl bg-white ring-1 ring-gray-100 p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-800">About & Notes</h2>
        <p className="text-sm text-gray-600 leading-relaxed">
          {dest.notes || "No additional notes or description provided for this destination."}
        </p>
      </div>

      {/* Details Grid */}
      <div className="rounded-xl bg-white ring-1 ring-gray-100 p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-800">Details</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          {details.map((d) => (
            <div
              key={d.label}
              className="rounded-lg bg-gray-50 p-3 sm:p-4 space-y-1.5"
            >
              <div className="flex items-center gap-1.5 text-gray-400">
                <d.icon className="size-3.5" />
                <span className="text-xs font-medium uppercase tracking-wide">
                  {d.label}
                </span>
              </div>
              <p className="text-sm font-semibold text-slate-800">{d.value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Community Reviews Section */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Star className="size-5 text-amber-500 fill-amber-500" />
            Community Reviews
          </h2>
          <span className="text-sm text-gray-500">{reviews.length} reviews</span>
        </div>

        {/* Write Review Form */}
        <div className="bg-emerald-50/50 rounded-xl p-5 ring-1 ring-emerald-100 space-y-4">
          <h3 className="text-sm font-semibold text-emerald-900 flex items-center gap-2">
            <NotebookPen className="size-4" />
            {userReview ? "Edit your review" : "Share your experience"}
          </h3>
          {reviewMessage && (
            <div className={`text-sm font-medium p-3 rounded-lg ${
              reviewMessage.includes("✅") 
                ? "bg-emerald-100 text-emerald-700" 
                : "bg-red-100 text-red-700"
            }`}>
              {reviewMessage}
            </div>
          )}
          <form onSubmit={handleAddReview} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Rating</label>
                <select
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm({ ...reviewForm, rating: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-emerald-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm bg-white"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>{"⭐".repeat(r)} {r}/5</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Visit Date</label>
                <Input
                  type="date"
                  value={reviewForm.visited_date}
                  onChange={(e) => setReviewForm({ ...reviewForm, visited_date: e.target.value })}
                  className="bg-white border-emerald-200"
                />
              </div>
            </div>
            <Textarea
              placeholder="How was your trip? Share tips with other travelers..."
              value={reviewForm.review_text}
              onChange={(e) => setReviewForm({ ...reviewForm, review_text: e.target.value })}
              className="bg-white border-emerald-200"
              rows={3}
              required
            />
            <Button 
              type="submit" 
              disabled={submittingReview}
              className="bg-emerald-600 hover:bg-emerald-700 text-white w-full sm:w-auto"
            >
              {submittingReview ? "Saving..." : (userReview ? "Update Review" : "Post Review")}
            </Button>
          </form>
        </div>

        {/* Reviews List */}
        <div className="space-y-4">
          {reviews.length === 0 ? (
            <div className="text-center py-10 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
              <MessageCircle className="size-10 mx-auto text-gray-300 mb-2" />
              <p className="text-sm text-gray-500">No reviews yet. Be the first to review!</p>
            </div>
          ) : (
            reviews.map((review) => (
              <div key={review.id} className="bg-white rounded-xl ring-1 ring-gray-100 p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="size-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700">
                      {review.reviewer_avatar ? (
                        <Image src={review.reviewer_avatar} alt={review.reviewer_name} width={40} height={40} className="rounded-full" />
                      ) : (
                        <User className="size-5" />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{review.reviewer_name}</p>
                      <div className="flex items-center gap-1.5 text-[10px] text-gray-400">
                        <Calendar className="size-3" />
                        {new Date(review.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <div className="flex text-xs">
                    {"⭐".repeat(review.rating)}
                  </div>
                </div>
                <p className="text-sm text-gray-600 leading-relaxed italic">
                  "{review.review_text}"
                </p>
                {review.visited_date && (
                  <p className="text-[11px] text-gray-400">
                    Visited in: {new Date(review.visited_date).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      <DeleteConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        name={dest.city}
        onConfirm={handleDelete}
      />

      <EditDestinationDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        destination={dest}
        onSuccess={() => fetchDestination(dest.id, user.id)}
      />
    </div>
  );
}

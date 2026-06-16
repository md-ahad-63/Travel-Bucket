"use client";

import React, { useState, useEffect } from "react";
import {
  Heart,
  MessageCircle,
  Trash2,
  Send,
  User,
  Calendar,
  Loader,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest } from "@/lib/api";
import Image from "next/image";

export default function CommunityPage() {
  const [user, setUser] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [posting, setPosting] = useState(false);
  const [postContent, setPostContent] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [expandedComments, setExpandedComments] = useState<Record<number, boolean>>({});
  const [comments, setComments] = useState<Record<number, any[]>>({});
  const [commentText, setCommentText] = useState<Record<number, string>>({});
  const [userLikes, setUserLikes] = useState<Set<number>>(new Set());

  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      setUser(userData);
      initializeCommunity();
    }
  }, []);

  const initializeCommunity = async () => {
    try {
      // Initialize community tables
      await apiRequest("/community/init.php");
      // Fetch posts after initialization
      fetchPosts();
    } catch (error) {
      console.error("Error initializing community:", error);
      // Still try to fetch posts even if init fails
      fetchPosts();
    }
  };

  const fetchPosts = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest("/community/get_all.php?limit=50");
      if (res.success) {
        setPosts(res.data.posts || []);
      } else {
        setError(res.message || "Failed to load posts");
        setPosts([]);
      }
    } catch (error: any) {
      const errorMsg = error.message || "Failed to load posts";
      setError(errorMsg);
      console.error("Error fetching posts:", error);
      setPosts([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !postContent.trim()) return;

    setPosting(true);
    try {
      const res = await apiRequest("/community/create.php", {
        method: "POST",
        body: JSON.stringify({
          user_id: user.id,
          content: postContent,
        }),
      });

      if (res.success) {
        setPosts([res.data, ...posts]);
        setPostContent("");
      }
    } catch (error) {
      console.error("Error creating post:", error);
    } finally {
      setPosting(false);
    }
  };

  const handleDeletePost = async (postId: number) => {
    if (!user || !confirm("Delete this post?")) return;

    try {
      const res = await apiRequest("/community/delete.php", {
        method: "POST",
        body: JSON.stringify({
          id: postId,
          user_id: user.id,
        }),
      });

      if (res.success) {
        setPosts(posts.filter((p) => p.id !== postId));
      }
    } catch (error) {
      console.error("Error deleting post:", error);
    }
  };

  const fetchComments = async (postId: number) => {
    try {
      const res = await apiRequest(`/community/get_comments.php?post_id=${postId}`);
      if (res.success) {
        setComments((prev) => ({ ...prev, [postId]: res.data.comments }));
      }
    } catch (error) {
      console.error("Error fetching comments:", error);
    }
  };

  const toggleComments = (postId: number) => {
    setExpandedComments((prev) => {
      const isExpanded = !!prev[postId];
      if (!isExpanded) {
        fetchComments(postId);
      }
      return { ...prev, [postId]: !isExpanded };
    });
  };

  const handleAddComment = async (postId: number) => {
    const text = commentText[postId]?.trim();
    if (!user || !text) return;

    try {
      const res = await apiRequest("/community/add_comment.php", {
        method: "POST",
        body: JSON.stringify({
          post_id: postId,
          user_id: user.id,
          comment_text: text,
        }),
      });

      if (res.success) {
        setComments((prev) => ({
          ...prev,
          [postId]: [...(prev[postId] || []), res.data],
        }));
        setCommentText((prev) => ({ ...prev, [postId]: "" }));
        
        // Update comment count in posts
        setPosts(
          posts.map((p) =>
            p.id === postId
              ? { ...p, comments_count: p.comments_count + 1 }
              : p
          )
        );
      }
    } catch (error) {
      console.error("Error adding comment:", error);
    }
  };

  const handleLike = async (postId: number) => {
    if (!user) return;

    try {
      const isLiked = userLikes.has(postId);
      
      if (isLiked) {
        const res = await apiRequest("/community/unlike.php", {
          method: "POST",
          body: JSON.stringify({
            post_id: postId,
            user_id: user.id,
          }),
        });

        if (res.success) {
          const newLikes = new Set(userLikes);
          newLikes.delete(postId);
          setUserLikes(newLikes);
          setPosts(
            posts.map((p) =>
              p.id === postId
                ? { ...p, likes_count: res.data.likes_count }
                : p
            )
          );
        }
      } else {
        const res = await apiRequest("/community/like.php", {
          method: "POST",
          body: JSON.stringify({
            post_id: postId,
            user_id: user.id,
          }),
        });

        if (res.success) {
          setUserLikes(new Set([...userLikes, postId]));
          setPosts(
            posts.map((p) =>
              p.id === postId
                ? { ...p, likes_count: res.data.likes_count }
                : p
            )
          );
        }
      }
    } catch (error) {
      console.error("Error toggling like:", error);
    }
  };

  if (!user) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      {/* Create Post Section */}
      <div className="bg-white rounded-xl ring-1 ring-gray-100 p-6 space-y-4">
        <h2 className="text-lg font-bold text-gray-900">Share Your Travel Story</h2>
        <form onSubmit={handleCreatePost} className="space-y-4">
          <Textarea
            placeholder="What's your latest travel adventure? Share tips, photos, or experiences..."
            value={postContent}
            onChange={(e) => setPostContent(e.target.value)}
            className="bg-gray-50 border-gray-200 min-h-32"
            disabled={posting}
          />
          <Button
            type="submit"
            disabled={posting || !postContent.trim()}
            className="bg-emerald-600 hover:bg-emerald-700 text-white w-full"
          >
            {posting ? (
              <>
                <Loader className="size-4 mr-2 animate-spin" />
                Posting...
              </>
            ) : (
              <>
                <Send className="size-4 mr-2" />
                Post Story
              </>
            )}
          </Button>
        </form>
      </div>

      {/* Posts Feed */}
      <div className="space-y-4">
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700">
            <p className="font-semibold">⚠️ Error loading posts</p>
            <p className="text-sm mt-1">{error}</p>
          </div>
        )}
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-500"></div>
          </div>
        ) : posts.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
            <MessageCircle className="size-12 mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500 font-medium">No stories yet.</p>
            <p className="text-sm text-gray-400">Be the first to share your travel experience!</p>
          </div>
        ) : (
          posts.map((post) => (
            <div key={post.id} className="bg-white rounded-xl ring-1 ring-gray-100 p-6 space-y-4">
              {/* Post Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="size-12 rounded-full bg-emerald-100 flex items-center justify-center overflow-hidden">
                    {post.user_avatar ? (
                      <Image
                        src={post.user_avatar}
                        alt={post.user_name}
                        width={48}
                        height={48}
                        className="object-cover"
                      />
                    ) : (
                      <User className="size-6 text-emerald-600" />
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{post.user_name}</p>
                    <p className="text-xs text-gray-500 flex items-center gap-1">
                      <Calendar className="size-3" />
                      {new Date(post.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                {post.user_id === user.id && (
                  <button
                    onClick={() => handleDeletePost(post.id)}
                    className="text-gray-400 hover:text-red-500 transition"
                  >
                    <Trash2 className="size-4" />
                  </button>
                )}
              </div>

              {/* Post Content */}
              <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{post.content}</p>

              {post.image_url && (
                <div className="relative w-full h-48 rounded-lg overflow-hidden bg-gray-100">
                  <Image
                    src={post.image_url}
                    alt="Post image"
                    fill
                    className="object-cover"
                  />
                </div>
              )}

              {/* Post Actions */}
              <div className="flex items-center gap-4 pt-2 border-t border-gray-100 text-sm text-gray-500">
                <button
                  onClick={() => handleLike(post.id)}
                  className="flex items-center gap-1.5 hover:text-pink-500 transition"
                >
                  <Heart
                    className={`size-4 ${
                      userLikes.has(post.id)
                        ? "fill-pink-500 text-pink-500"
                        : ""
                    }`}
                  />
                  {post.likes_count} likes
                </button>
                <button
                  onClick={() => toggleComments(post.id)}
                  className="flex items-center gap-1.5 hover:text-emerald-600 transition"
                >
                  <MessageCircle className="size-4" />
                  {post.comments_count} comments
                </button>
              </div>

              {/* Comments Section */}
              {expandedComments[post.id] && (
                <div className="space-y-3 pt-4 border-t border-gray-100">
                  {/* Existing Comments */}
                  <div className="space-y-3 max-h-64 overflow-y-auto">
                    {comments[post.id]?.map((comment) => (
                      <div key={comment.id} className="flex gap-3">
                        <div className="size-8 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0 overflow-hidden">
                          {comment.user_avatar ? (
                            <Image
                              src={comment.user_avatar}
                              alt={comment.user_name}
                              width={32}
                              height={32}
                            />
                          ) : (
                            <User className="size-4 text-gray-500" />
                          )}
                        </div>
                        <div className="flex-1 bg-gray-50 rounded-lg p-2.5">
                          <p className="text-xs font-semibold text-gray-900">
                            {comment.user_name}
                          </p>
                          <p className="text-sm text-gray-600 mt-1">
                            {comment.comment_text}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Add Comment Input */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Add a comment..."
                      value={commentText[post.id] || ""}
                      onChange={(e) =>
                        setCommentText((prev) => ({
                          ...prev,
                          [post.id]: e.target.value,
                        }))
                      }
                      onKeyPress={(e) => {
                        if (e.key === "Enter") {
                          handleAddComment(post.id);
                        }
                      }}
                      className="flex-1 px-3 py-2 text-sm rounded-lg border border-gray-200 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                    <button
                      onClick={() => handleAddComment(post.id)}
                      className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition"
                    >
                      <Send className="size-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

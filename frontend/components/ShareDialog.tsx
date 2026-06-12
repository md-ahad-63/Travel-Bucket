"use client";

import React, { useState } from "react";
import { Share2, Copy, MessageCircle, Mail, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ShareDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  destination?: {
    id: number;
    city: string;
    country: string;
    image_url?: string;
  } | null;
}

export default function ShareDialog({ 
  open, 
  onOpenChange, 
  destination 
}: ShareDialogProps) {
  const [copied, setCopied] = useState(false);

  if (!destination || !open) return null;

  const shareUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/dashboard/destinations/${destination.id}`;
  const shareText = `Check out ${destination.city}, ${destination.country}! 🌍\n\nVisit: ${shareUrl}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error("Failed to copy:", error);
    }
  };

  const handleWhatsApp = () => {
    window.open(`https://wa.me/?text=${encodeURIComponent(shareText)}`, "_blank");
    setTimeout(() => onOpenChange(false), 500);
  };

  const handleEmail = () => {
    const subject = `Check out my travel destination: ${destination.city}`;
    window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(shareText)}`;
    setTimeout(() => onOpenChange(false), 500);
  };

  const handleTwitter = () => {
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}`;
    window.open(twitterUrl, "_blank");
    setTimeout(() => onOpenChange(false), 500);
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-black/50"
        onClick={() => onOpenChange(false)}
      />

      <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50 w-full max-w-sm">
        <div className="bg-white rounded-lg shadow-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
              <Share2 className="size-5" />
              Share Destination
            </h2>
            <button
              onClick={() => onOpenChange(false)}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="size-5" />
            </button>
          </div>

          <div className="bg-gray-50 rounded-lg p-3 border border-gray-100">
            <p className="text-sm font-semibold text-slate-900">
              {destination.city}, {destination.country}
            </p>
            <p className="text-xs text-gray-500 mt-1 line-clamp-1">{shareUrl}</p>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
              Share via
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleCopyLink}
                className="flex flex-col items-center gap-2 p-3 rounded-lg border border-gray-100 hover:bg-gray-50 transition"
              >
                {copied ? (
                  <Check className="size-5 text-green-600" />
                ) : (
                  <Copy className="size-5 text-gray-600" />
                )}
                <span className="text-xs font-medium text-gray-700">
                  {copied ? "Copied!" : "Copy Link"}
                </span>
              </button>

              <button
                onClick={handleWhatsApp}
                className="flex flex-col items-center gap-2 p-3 rounded-lg border border-gray-100 hover:bg-green-50 transition"
              >
                <MessageCircle className="size-5 text-green-600" />
                <span className="text-xs font-medium text-gray-700">WhatsApp</span>
              </button>

              <button
                onClick={handleEmail}
                className="flex flex-col items-center gap-2 p-3 rounded-lg border border-gray-100 hover:bg-blue-50 transition"
              >
                <Mail className="size-5 text-blue-600" />
                <span className="text-xs font-medium text-gray-700">Email</span>
              </button>

              <button
                onClick={handleTwitter}
                className="flex flex-col items-center gap-2 p-3 rounded-lg border border-gray-100 hover:bg-sky-50 transition"
              >
                <svg className="size-5 text-sky-600" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2s9 5 20 5a9.5 9.5 0 00-9-5.5c4.75 2.25 7-7 7-7z"/>
                </svg>
                <span className="text-xs font-medium text-gray-700">Twitter</span>
              </button>
            </div>
          </div>

          <Button
            onClick={() => onOpenChange(false)}
            className="w-full bg-gray-100 hover:bg-gray-200 text-gray-900"
          >
            Close
          </Button>
        </div>
      </div>
    </>
  );
}

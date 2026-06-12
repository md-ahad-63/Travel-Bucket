"use client";

import React, { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import {
  CalendarIcon,
  ImagePlus,
  Pencil,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiRequest } from "@/lib/api";

const MapSelector = dynamic(() => import("./MapSelector"), { ssr: false });

interface EditDestinationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  destination: any;
  onSuccess?: () => void;
}

const EditDestinationDialog = ({
  open,
  onOpenChange,
  destination,
  onSuccess,
}: EditDestinationDialogProps) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [imagePreview, setImagePreview] = useState<string>("");
  const [showMapSelector, setShowMapSelector] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formData, setFormData] = useState({
    city: "",
    country: "",
    image_url: "",
    visit_date: "",
    budget: "",
    budget_type: "medium",
    travel_type: "solo",
    status: "planned",
    season: "summer",
    priority: "medium",
    notes: "",
    latitude: null as number | null,
    longitude: null as number | null,
  });

  useEffect(() => {
    if (destination) {
      setFormData({
        city: destination.city || "",
        country: destination.country || "",
        image_url: destination.image_url || "",
        visit_date: destination.visit_date || "",
        budget: destination.budget?.toString() || "",
        budget_type: destination.budget_type || "medium",
        travel_type: destination.travel_type || "solo",
        status: destination.status || "planned",
        season: destination.season || "summer",
        priority: destination.priority || "medium",
        notes: destination.notes || "",
        latitude: destination.latitude || null,
        longitude: destination.longitude || null,
      });
      setImagePreview(destination.image_url || "");
      setFieldErrors({});
    }
  }, [destination]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.id]: e.target.value,
    }));
  };

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Check file size
      const maxSizeBytes = 5 * 1024 * 1024; // 5MB limit
      if (file.size > maxSizeBytes) {
        setFieldErrors((prev) => ({
          ...prev,
          image_url: "Image too large. Please use an image under 5MB."
        }));
        return;
      }

      // Create preview with compression
      const reader = new FileReader();
      reader.onloadend = () => {
        try {
          const img = new Image();
          img.onload = () => {
            // Compress using canvas
            const canvas = document.createElement("canvas");
            const ctx = canvas.getContext("2d");
            if (!ctx) return;

            // Calculate new dimensions (max width 1200px)
            let width = img.width;
            let height = img.height;
            const maxWidth = 1200;
            
            if (width > maxWidth) {
              height = Math.round((height * maxWidth) / width);
              width = maxWidth;
            }

            canvas.width = width;
            canvas.height = height;
            ctx.drawImage(img, 0, 0, width, height);

            // Convert to JPEG with quality compression
            const compressedBase64 = canvas.toDataURL("image/jpeg", 0.75);
            
            // Verify compressed size
            const base64Size = compressedBase64.length * 0.75; // Rough estimate
            if (base64Size > 5 * 1024 * 1024) {
              setFieldErrors((prev) => ({
                ...prev,
                image_url: "Compressed image still too large. Please use a smaller image."
              }));
              return;
            }

            setImagePreview(compressedBase64);
            setFormData((prev) => ({
              ...prev,
              image_url: compressedBase64,
            }));
            
            // Clear error
            if (fieldErrors.image_url) {
              setFieldErrors((prev) => {
                const updated = { ...prev };
                delete updated.image_url;
                return updated;
              });
            }
          };
          img.onerror = () => {
            setFieldErrors((prev) => ({
              ...prev,
              image_url: "Invalid image file"
            }));
          };
          img.src = reader.result as string;
        } catch (error) {
          setFieldErrors((prev) => ({
            ...prev,
            image_url: "Failed to process image"
          }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleLocationSelect = (lat: number, lng: number) => {
    setFormData((prev) => ({
      ...prev,
      latitude: lat,
      longitude: lng,
    }));
    setShowMapSelector(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/destinations/update.php", {
        method: "POST", // The PHP script might use POST or PUT, standardized version uses POST/PUT
        body: JSON.stringify({
          ...formData,
          id: destination.id,
          user_id: destination.user_id,
        }),
      });

      if (data.success) {
        onOpenChange(false);
        if (onSuccess) onSuccess();
      } else {
        setError(data.message || "Failed to update destination");
      }
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  if (!destination) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Pencil className="size-5 text-emerald-600" />
            Edit Destination
          </DialogTitle>
          <DialogDescription className="text-gray-500">
            Update details for {destination.city}
          </DialogDescription>
        </DialogHeader>

        <div className="overflow-y-auto flex-1 pr-4">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 text-red-600 text-sm border border-red-100 mb-4">
              {error}
            </div>
          )}

          <form id="edit-dest-form" onSubmit={handleSubmit} className="mt-4 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="city" className="text-slate-700">
                City <span className="text-red-500">*</span>
              </Label>
              <Input id="city" value={formData.city} onChange={handleChange} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="country" className="text-slate-700">
                Country <span className="text-red-500">*</span>
              </Label>
              <Input id="country" value={formData.country} onChange={handleChange} required />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="image_url" className="text-slate-700">Destination Image</Label>
            
            {/* Image Preview */}
            {imagePreview && (
              <div className="relative w-full h-40 rounded-lg overflow-hidden border border-gray-200 bg-gray-50">
                <img 
                  src={imagePreview} 
                  alt="Preview" 
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    const img = e.currentTarget;
                    img.src = "/images/dashboard1.png";
                  }}
                />
              </div>
            )}

            {/* Upload Input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
              className="hidden"
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              className="w-full gap-2 border-dashed border-gray-300 text-gray-600 hover:bg-gray-50 hover:text-gray-800"
            >
              <ImagePlus className="size-4" />
              {imagePreview ? "Change Image" : "Upload Picture"}
            </Button>

            {/* Fallback Image URL */}
            <div className="relative">
              <Label className="text-xs text-gray-500">Or paste image URL</Label>
              <Input
                id="image_url" 
                placeholder="https://example.com/image.jpg"
                className="mt-1" 
                value={formData.image_url}
                onChange={(e) => {
                  handleChange(e);
                  if (e.target.value.trim()) {
                    setImagePreview(e.target.value);
                  }
                }}
              />
            </div>
            {fieldErrors.image_url && (
              <p className="text-xs text-red-600 font-medium">{fieldErrors.image_url}</p>
            )}
          </div>

          {/* Map Selector Section */}
          <div className="space-y-2">
            <Label className="text-slate-700">
              Location on Map <span className="text-gray-400">(Optional)</span>
            </Label>
            {formData.latitude && formData.longitude ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 flex items-center justify-between">
                <p className="text-sm text-emerald-700">
                  📍 Location: <span className="font-semibold">{formData.latitude.toFixed(4)}, {formData.longitude.toFixed(4)}</span>
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowMapSelector(!showMapSelector)}
                  className="text-emerald-600 border-emerald-300 hover:bg-emerald-50"
                >
                  {showMapSelector ? "Hide Map" : "Change"}
                </Button>
              </div>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="w-full border-dashed border-gray-300 text-gray-600 hover:bg-gray-50"
                onClick={() => setShowMapSelector(!showMapSelector)}
              >
                📍 Select Location on Map (Optional)
              </Button>
            )}
            {showMapSelector && (
              <MapSelector
                lat={formData.latitude || 20.5937}
                lng={formData.longitude || 78.9629}
                onLocationSelect={handleLocationSelect}
              />
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label className="text-slate-700">Travel Date</Label>
              <div className="relative">
                <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-gray-400 pointer-events-none z-0" />
                <Input 
                  id="visit_date"
                  type="date" 
                  className="pl-10 cursor-pointer relative z-10" 
                  value={formData.visit_date}
                  onChange={handleChange}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label className="text-slate-700">Budget Type</Label>
              <Select 
                value={formData.budget_type} 
                onValueChange={(val) => handleSelectChange("budget_type", val)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select budget type" />
                </SelectTrigger>
                <SelectContent side="bottom" align="start">
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-slate-700">Travel Type</Label>
              <Select 
                value={formData.travel_type} 
                onValueChange={(val) => handleSelectChange("travel_type", val)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select travel type" />
                </SelectTrigger>
                <SelectContent side="bottom" align="start">
                  <SelectItem value="solo">Solo</SelectItem>
                  <SelectItem value="friends">Friends</SelectItem>
                  <SelectItem value="family">Family</SelectItem>
                  <SelectItem value="adventure">Adventure</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="budget" className="text-slate-700">Amount (Tk)</Label>
              <Input 
                id="budget"
                type="number" 
                value={formData.budget}
                onChange={handleChange}
              />
            </div>
            <div className="space-y-2">
              <Label className="text-slate-700">Status</Label>
              <Select 
                value={formData.status} 
                onValueChange={(val) => handleSelectChange("status", val)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent side="bottom" align="start">
                  <SelectItem value="planned">Planned</SelectItem>
                  <SelectItem value="visited">Visited</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-slate-700">Season</Label>
              <Select 
                value={formData.season} 
                onValueChange={(val) => handleSelectChange("season", val)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select season" />
                </SelectTrigger>
                <SelectContent side="bottom" align="start">
                  <SelectItem value="summer">Summer</SelectItem>
                  <SelectItem value="rainy">Rainy</SelectItem>
                  <SelectItem value="autumn">Autumn</SelectItem>
                  <SelectItem value="late-autumn">Late Autumn</SelectItem>
                  <SelectItem value="winter">Winter</SelectItem>
                  <SelectItem value="spring">Spring</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label className="text-slate-700">Priority</Label>
              <Select 
                value={formData.priority} 
                onValueChange={(val) => handleSelectChange("priority", val)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select priority" />
                </SelectTrigger>
                <SelectContent side="bottom" align="start">
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes" className="text-slate-700">Notes</Label>
            <Textarea id="notes" value={formData.notes} onChange={handleChange} rows={3} />
          </div>

          </form>
        </div>

        {/* Actions - Outside scrollable area */}
        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-4 border-t border-gray-100 mt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="w-full sm:w-auto sm:min-w-24"
            disabled={loading}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            form="edit-dest-form"
            className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white sm:min-w-32"
            disabled={loading}
          >
            {loading ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default EditDestinationDialog;

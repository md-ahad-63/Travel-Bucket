"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import {
  CalendarIcon,
  Upload,
  ImagePlus,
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
import Autocomplete from "./Autocomplete";
import { COUNTRIES, getCitiesByCountry } from "@/lib/countries-cities";

const MapSelector = dynamic(() => import("./MapSelector"), { ssr: false });

interface AddDestinationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const AddDestinationDialog = ({
  open,
  onOpenChange,
  onSuccess,
}: AddDestinationDialogProps) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{[key: string]: string}>({});
  const [imagePreview, setImagePreview] = useState<string>("");
  const [showMapSelector, setShowMapSelector] = useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [availableCities, setAvailableCities] = useState<string[]>([]);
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
    // Clear error for this field
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const updated = { ...prev };
        delete updated[name];
        return updated;
      });
    }
  };

  const handleCountryChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      country: value,
      city: "", // Reset city when country changes
    }));
    // Update available cities
    const cities = getCitiesByCountry(value);
    setAvailableCities(cities);
    // Clear errors
    if (fieldErrors.country) {
      setFieldErrors((prev) => {
        const updated = { ...prev };
        delete updated.country;
        delete updated.city;
        return updated;
      });
    }
  };

  const handleCityChange = (value: string) => {
    setFormData((prev) => ({
      ...prev,
      city: value,
    }));
    // Clear error for this field
    if (fieldErrors.city) {
      setFieldErrors((prev) => {
        const updated = { ...prev };
        delete updated.city;
        return updated;
      });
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

  const validateForm = (): boolean => {
    const errors: {[key: string]: string} = {};

    if (!formData.country.trim()) {
      errors.country = "Country is required";
    }
    if (!formData.city.trim()) {
      errors.city = "City is required";
    }
    if (!formData.image_url.trim()) {
      errors.image_url = "Image is required";
    }
    if (!formData.visit_date.trim()) {
      errors.visit_date = "Travel date is required";
    }
    if (!formData.season.trim()) {
      errors.season = "Season is required";
    }
    if (!formData.priority.trim()) {
      errors.priority = "Priority is required";
    }
    if (!formData.status.trim()) {
      errors.status = "Status is required";
    }
    if (!formData.travel_type.trim()) {
      errors.travel_type = "Travel type is required";
    }
    if (!formData.budget_type.trim()) {
      errors.budget_type = "Budget type is required";
    }
    if (!formData.budget.trim()) {
      errors.budget = "Budget amount is required";
    }
    if (!formData.notes.trim()) {
      errors.notes = "Notes are required";
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validate form
    if (!validateForm()) {
      setError("Please fill in all required fields");
      return;
    }

    setLoading(true);
    setError("");

    const storedUser = localStorage.getItem("user");
    if (!storedUser) {
      setError("User not logged in");
      setLoading(false);
      return;
    }

    const user = JSON.parse(storedUser);

    try {
      const data = await apiRequest("/destinations/add.php", {
        method: "POST",
        body: JSON.stringify({
          ...formData,
          user_id: user.id,
        }),
      });

      if (data.success) {
        onOpenChange(false);
        // Reset form
        setFormData({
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
          latitude: null,
          longitude: null,
        });
        setImagePreview("");
        setShowMapSelector(false);
        setFieldErrors({});
        if (onSuccess) onSuccess();
      } else {
        setError(data.message || "Failed to add destination");
      }
    } catch (err: any) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold text-slate-900">
            Add New Destination
          </DialogTitle>
          <DialogDescription className="text-gray-500">
            Add a new destination to your travel bucket list
          </DialogDescription>
        </DialogHeader>

        <div className="overflow-y-auto flex-1 pr-4 overflow-x-hidden">
          {error && (
            <div className="p-3 rounded-lg bg-red-50 text-red-600 text-sm border border-red-100 mb-4">
              {error}
            </div>
          )}

          <form id="add-dest-form" onSubmit={handleSubmit} className="mt-4 space-y-6">
          {/* Row 1: Country + City */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Autocomplete
              label="Country"
              isRequired={true}
              options={COUNTRIES}
              value={formData.country}
              onChange={handleCountryChange}
              placeholder="e.g., Bangladesh, France..."
              error={fieldErrors.country}
            />
            <Autocomplete
              label="City"
              isRequired={true}
              options={availableCities}
              value={formData.city}
              onChange={handleCityChange}
              placeholder={formData.country ? "Select a city..." : "Select country first..."}
              error={fieldErrors.city}
              onFocus={() => {
                if (!formData.country) {
                  setFieldErrors((prev) => ({
                    ...prev,
                    city: "Please select a country first",
                  }));
                }
              }}
            />
          </div>

          {/* Destination Image */}
          <div className="space-y-2">
            <Label className="text-slate-700">
              Destination Image <span className="text-red-500">*</span>
            </Label>
            <div className="space-y-3">
              {/* Image Preview */}
              {imagePreview && (
                <div className="relative w-full h-32 bg-gray-100 rounded-lg overflow-hidden border border-gray-200">
                  <img
                    src={imagePreview}
                    alt="Preview"
                    className="w-full h-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setImagePreview("");
                      setFormData((prev) => ({ ...prev, image_url: "" }));
                      if (fileInputRef.current) fileInputRef.current.value = "";
                    }}
                    className="absolute top-2 right-2 bg-red-500 text-white p-1 rounded hover:bg-red-600"
                  >
                    ✕
                  </button>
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
          </div>

          {/* Map Selector Section */}
          <div className="space-y-2">
            <Label className="text-slate-700">
              Location on Map <span className="text-gray-400">(Optional)</span>
            </Label>
            {formData.latitude && formData.longitude ? (
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 flex items-center justify-between">
                <p className="text-sm text-emerald-700">
                  📍 Location selected: <span className="font-semibold">{formData.latitude.toFixed(4)}, {formData.longitude.toFixed(4)}</span>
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

          {/* Row 2: Date + Season + Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label className="text-slate-700">
                Travel Date <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-gray-400 pointer-events-none z-0" />
                <Input 
                  id="visit_date"
                  type="date" 
                  className={`pl-10 cursor-pointer relative z-10 ${fieldErrors.visit_date ? "border-red-500" : ""}`}
                  value={formData.visit_date}
                  onChange={handleChange}
                  required
                />
              </div>
              {fieldErrors.visit_date && (
                <p className="text-xs text-red-600 font-medium">{fieldErrors.visit_date}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label className="text-slate-700">
                Season <span className="text-red-500">*</span>
              </Label>
              <Select 
                value={formData.season} 
                onValueChange={(val) => handleSelectChange("season", val)}
              >
                <SelectTrigger className={`w-full ${fieldErrors.season ? "border-red-500" : ""}`}>
                  <SelectValue placeholder="Select a season" />
                </SelectTrigger>
                <SelectContent side="bottom" align="start">
                  <SelectItem value="spring">Spring</SelectItem>
                  <SelectItem value="summer">Summer</SelectItem>
                  <SelectItem value="rainy">Rainy</SelectItem>
                  <SelectItem value="autumn">Autumn</SelectItem>
                  <SelectItem value="late-autumn">Late Autumn</SelectItem>
                  <SelectItem value="winter">Winter</SelectItem>
                </SelectContent>
              </Select>
              {fieldErrors.season && (
                <p className="text-xs text-red-600 font-medium">{fieldErrors.season}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label className="text-slate-700">
                Priority <span className="text-red-500">*</span>
              </Label>
              <Select 
                value={formData.priority} 
                onValueChange={(val) => handleSelectChange("priority", val)}
              >
                <SelectTrigger className={`w-full ${fieldErrors.priority ? "border-red-500" : ""}`}>
                  <SelectValue placeholder="Select a priority" />
                </SelectTrigger>
                <SelectContent side="bottom" align="start">
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
              {fieldErrors.priority && (
                <p className="text-xs text-red-600 font-medium">{fieldErrors.priority}</p>
              )}
            </div>
          </div>

          {/* Row 3: Status + Travel Type + Budget Type */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label className="text-slate-700">
                Status <span className="text-red-500">*</span>
              </Label>
              <Select 
                value={formData.status} 
                onValueChange={(val) => handleSelectChange("status", val)}
              >
                <SelectTrigger className={`w-full ${fieldErrors.status ? "border-red-500" : ""}`}>
                  <SelectValue placeholder="Select a status" />
                </SelectTrigger>
                <SelectContent side="bottom" align="start">
                  <SelectItem value="planned">📌 Planned</SelectItem>
                  <SelectItem value="visited">✅ Visited</SelectItem>
                  <SelectItem value="completed">🎉 Completed</SelectItem>
                  <SelectItem value="cancelled">❌ Cancelled</SelectItem>
                </SelectContent>
              </Select>
              {fieldErrors.status && (
                <p className="text-xs text-red-600 font-medium">{fieldErrors.status}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label className="text-slate-700">
                Travel Type <span className="text-red-500">*</span>
              </Label>
              <Select 
                value={formData.travel_type} 
                onValueChange={(val) => handleSelectChange("travel_type", val)}
              >
                <SelectTrigger className={`w-full ${fieldErrors.travel_type ? "border-red-500" : ""}`}>
                  <SelectValue placeholder="Select travel type" />
                </SelectTrigger>
                <SelectContent side="bottom" align="start">
                  <SelectItem value="solo">Solo</SelectItem>
                  <SelectItem value="couple">Couple</SelectItem>
                  <SelectItem value="family">Family</SelectItem>
                  <SelectItem value="group">Group</SelectItem>
                </SelectContent>
              </Select>
              {fieldErrors.travel_type && (
                <p className="text-xs text-red-600 font-medium">{fieldErrors.travel_type}</p>
              )}
            </div>
            <div className="space-y-2">
              <Label className="text-slate-700">
                Budget Type <span className="text-red-500">*</span>
              </Label>
              <Select 
                value={formData.budget_type} 
                onValueChange={(val) => handleSelectChange("budget_type", val)}
              >
                <SelectTrigger className={`w-full ${fieldErrors.budget_type ? "border-red-500" : ""}`}>
                  <SelectValue placeholder="Select budget type" />
                </SelectTrigger>
                <SelectContent side="bottom" align="start">
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
              {fieldErrors.budget_type && (
                <p className="text-xs text-red-600 font-medium">{fieldErrors.budget_type}</p>
              )}
            </div>
          </div>

          {/* Row 4: Budget Amount */}
          <div className="space-y-2">
            <Label htmlFor="budget" className="text-slate-700">
              Budget Amount <span className="text-red-500">*</span>
            </Label>
            <Input 
              id="budget"
              type="number" 
              placeholder="e.g., 50000" 
              className={fieldErrors.budget ? "border-red-500" : ""}
              value={formData.budget}
              onChange={handleChange}
              required
            />
            {fieldErrors.budget && (
              <p className="text-xs text-red-600 font-medium">{fieldErrors.budget}</p>
            )}
          </div>

          {/* Notes */}
          <div className="space-y-2">
            <Label className="text-slate-700">
              Notes <span className="text-red-500">*</span>
            </Label>
            <Textarea
              id="notes"
              placeholder="Add any notes about this destination..."
              rows={3}
              className={fieldErrors.notes ? "border-red-500" : ""}
              value={formData.notes}
              onChange={handleChange}
              required
            />
            {fieldErrors.notes && (
              <p className="text-xs text-red-600 font-medium">{fieldErrors.notes}</p>
            )}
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
            form="add-dest-form"
            className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white sm:min-w-32"
            disabled={loading}
          >
            {loading ? "Adding..." : "Add Destination"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AddDestinationDialog;

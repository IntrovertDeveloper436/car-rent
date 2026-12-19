"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ImagePlus, Link2, Loader2, Star, Trash2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { getDefault12HourPrice } from "@/lib/rental-fines";
import { uploadImageToImageKit } from "@/lib/upload-client";
import type {
  CarAvailabilityStatus,
  CarCategory,
  CarImage,
  PublicCar,
} from "@/types/models";

const CATEGORIES: CarCategory[] = [
  "HATCHBACK",
  "SEDAN",
  "SUV",
  "MUV",
  "LUXURY",
  "OTHER",
];

const STATUSES: CarAvailabilityStatus[] = [
  "AVAILABLE",
  "MAINTENANCE",
  "INACTIVE",
];

export function CarForm({ initialCar }: { initialCar?: PublicCar }) {
  const { authFetch, getIdToken } = useAuth();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(initialCar?.name || "");
  const [brand, setBrand] = useState(initialCar?.brand || "");
  const [model, setModel] = useState(initialCar?.model || "");
  const [year, setYear] = useState(String(initialCar?.year || 2025));
  const [registrationNumber, setRegistrationNumber] = useState(
    initialCar?.registrationNumber || ""
  );
  const [category, setCategory] = useState<CarCategory>(
    initialCar?.category || "SEDAN"
  );
  const [availabilityStatus, setAvailabilityStatus] =
    useState<CarAvailabilityStatus>(
      initialCar?.availabilityStatus || "AVAILABLE"
    );

  const [fuelType, setFuelType] = useState(
    initialCar?.specifications.fuelType || "Petrol"
  );
  const [transmission, setTransmission] = useState(
    initialCar?.specifications.transmission || "Automatic"
  );
  const [seatingCapacity, setSeatingCapacity] = useState(
    String(initialCar?.specifications.seatingCapacity || 5)
  );
  const [mileage, setMileage] = useState(
    String(initialCar?.specifications.mileage || 16)
  );
  const [engine, setEngine] = useState(
    initialCar?.specifications.engine || ""
  );
  const [airConditioning, setAirConditioning] = useState(
    initialCar?.specifications.airConditioning ?? true
  );

  const [pricePerDay, setPricePerDay] = useState(
    String(initialCar?.pricing.pricePerDay || 2500)
  );
  const [pricePer12Hours, setPricePer12Hours] = useState(
    String(
      initialCar?.pricing.pricePer12Hours ||
        getDefault12HourPrice(initialCar?.pricing.pricePerDay || 2500)
    )
  );
  const [securityDeposit, setSecurityDeposit] = useState(
    String(initialCar?.pricing.securityDeposit || 5000)
  );
  const [extraHourCharge, setExtraHourCharge] = useState(
    String(initialCar?.pricing.extraHourCharge || 250)
  );
  const [lateReturnCharge, setLateReturnCharge] = useState(
    String(initialCar?.pricing.lateReturnCharge || 500)
  );

  const [description, setDescription] = useState(initialCar?.description || "");
  const [featuresText, setFeaturesText] = useState(
    initialCar?.features.join(", ") || "Bluetooth, Rear Camera, ABS, Airbags"
  );
  const [images, setImages] = useState<CarImage[]>(initialCar?.images || []);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [uploadingImages, setUploadingImages] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleImageFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    setUploadingImages(true);

    try {
      const token = await getIdToken();

      const uploaded: CarImage[] = [];
      for (const file of Array.from(files)) {
        const res = await uploadImageToImageKit(file, token, "/car-rental/cars");
        uploaded.push({
          url: res.url,
          fileId: res.fileId,
          isPrimary: images.length === 0 && uploaded.length === 0,
        });
      }

      setImages((prev) => {
        const merged = [...prev, ...uploaded];
        if (!merged.some((img) => img.isPrimary) && merged[0]) {
          merged[0].isPrimary = true;
        }
        return merged;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploadingImages(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (!/^https?:\/\/.+/i.test(trimmed) && !trimmed.startsWith("/")) {
      setError("Image URL must start with https://, http://, or /.");
      return;
    }
    setError(null);
    setImages((prev) => [
      ...prev,
      {
        url: trimmed,
        fileId: "",
        isPrimary: prev.length === 0,
      },
    ]);
    setImageUrlInput("");
  };

  const setPrimaryImage = (index: number) => {
    setImages((prev) =>
      prev.map((img, i) => ({ ...img, isPrimary: i === index }))
    );
  };

  const removeImage = (index: number) => {
    setImages((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (next.length > 0 && !next.some((img) => img.isPrimary)) {
        next[0] = { ...next[0], isPrimary: true };
      }
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const payload = {
        name,
        brand,
        model,
        year: Number(year),
        registrationNumber,
        category,
        availabilityStatus,
        specifications: {
          fuelType,
          transmission,
          seatingCapacity: Number(seatingCapacity),
          mileage: Number(mileage),
          engine,
          airConditioning,
        },
        pricing: {
          pricePerDay: Number(pricePerDay),
          pricePer12Hours: Number(pricePer12Hours) || getDefault12HourPrice(Number(pricePerDay)),
          securityDeposit: Number(securityDeposit),
          extraHourCharge: Number(extraHourCharge),
          lateReturnCharge: Number(lateReturnCharge),
        },
        description,
        features: featuresText
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
        images,
      };

      const url = initialCar
        ? `/api/admin/cars/${initialCar._id}`
        : "/api/admin/cars";
      const method = initialCar ? "PUT" : "POST";

      const res = await authFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save vehicle.");
      }

      router.push(
        initialCar ? "/admin/cars?saved=updated" : "/admin/cars?saved=created"
      );
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save vehicle.");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-md border border-zinc-800 bg-[#050505] px-3 py-2 text-sm text-white outline-none transition focus:border-[#39FF14]";
  const labelClass = "mb-1 block text-xs font-medium text-zinc-300";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-xs font-medium text-rose-200">
          {error}
        </div>
      )}

      {/* Basic Details */}
      <section className="rounded-lg border border-zinc-800 bg-[#111111] p-5">
        <h2 className="mb-4 font-display text-sm font-bold uppercase tracking-wider text-white">
          Vehicle Identity
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className={labelClass}>Car Name *</label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Civic Touring"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Brand *</label>
            <input
              required
              value={brand}
              onChange={(e) => setBrand(e.target.value)}
              placeholder="Honda"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Model *</label>
            <input
              required
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="ZX CVT"
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Manufacturing Year *</label>
            <input
              type="number"
              min={1995}
              max={2030}
              required
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Registration Number *</label>
            <input
              required
              value={registrationNumber}
              onChange={(e) => setRegistrationNumber(e.target.value.toUpperCase())}
              placeholder="MH12AB1234"
              className={`${inputClass} font-mono uppercase`}
            />
          </div>
          <div>
            <label className={labelClass}>Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as CarCategory)}
              className={inputClass}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Availability Status</label>
            <select
              value={availabilityStatus}
              onChange={(e) =>
                setAvailabilityStatus(e.target.value as CarAvailabilityStatus)
              }
              className={inputClass}
            >
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Specifications */}
      <section className="rounded-lg border border-zinc-800 bg-[#111111] p-5">
        <h2 className="mb-4 font-display text-sm font-bold uppercase tracking-wider text-white">
          Specifications &amp; Features
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label className={labelClass}>Fuel Type</label>
            <select
              value={fuelType}
              onChange={(e) => setFuelType(e.target.value)}
              className={inputClass}
            >
              <option value="Petrol">Petrol</option>
              <option value="Petrol+CNG">Petrol + CNG</option>
              <option value="Diesel">Diesel</option>
              <option value="Electric">Electric</option>
              <option value="Hybrid">Hybrid</option>
              <option value="CNG">CNG</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Transmission</label>
            <select
              value={transmission}
              onChange={(e) => setTransmission(e.target.value)}
              className={inputClass}
            >
              <option value="Automatic">Automatic</option>
              <option value="Manual">Manual</option>
            </select>
          </div>
          <div>
            <label className={labelClass}>Seating Capacity</label>
            <input
              type="number"
              min={2}
              max={15}
              value={seatingCapacity}
              onChange={(e) => setSeatingCapacity(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Mileage (km/l or km/charge)</label>
            <input
              type="number"
              min={0}
              step="0.1"
              value={mileage}
              onChange={(e) => setMileage(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Engine</label>
            <input
              value={engine}
              onChange={(e) => setEngine(e.target.value)}
              placeholder="1.5L i-VTEC Turbo"
              className={inputClass}
            />
          </div>
          <div className="flex items-end pb-2">
            <label className="inline-flex items-center gap-2 text-sm text-zinc-300">
              <input
                type="checkbox"
                checked={airConditioning}
                onChange={(e) => setAirConditioning(e.target.checked)}
                className="h-4 w-4 rounded border-zinc-700 accent-[#39FF14]"
              />
              Air Conditioning
            </label>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4">
          <div>
            <label className={labelClass}>Features (comma separated)</label>
            <input
              value={featuresText}
              onChange={(e) => setFeaturesText(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Description</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe vehicle comfort, ideal trips, and policies..."
              className={inputClass}
            />
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="rounded-lg border border-zinc-800 bg-[#111111] p-5">
        <h2 className="mb-4 font-display text-sm font-bold uppercase tracking-wider text-white">
          Rental Pricing (₹)
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className={labelClass}>Price Per Day (24 Hrs) *</label>
            <input
              type="number"
              min={1}
              required
              value={pricePerDay}
              onChange={(e) => setPricePerDay(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Price Per 12 Hours</label>
            <input
              type="number"
              min={1}
              value={pricePer12Hours}
              onChange={(e) => setPricePer12Hours(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Security Deposit</label>
            <input
              type="number"
              min={0}
              value={securityDeposit}
              onChange={(e) => setSecurityDeposit(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Extra Hour Charge</label>
            <input
              type="number"
              min={0}
              value={extraHourCharge}
              onChange={(e) => setExtraHourCharge(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Late Return Charge / hr</label>
            <input
              type="number"
              min={0}
              value={lateReturnCharge}
              onChange={(e) => setLateReturnCharge(e.target.value)}
              className={inputClass}
            />
          </div>
        </div>
      </section>

      {/* ImageKit Gallery */}
      <section className="rounded-lg border border-zinc-800 bg-[#111111] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-white">
              Vehicle Images (ImageKit)
            </h2>
            <p className="text-xs text-[#A0A0A0]">
              Upload directly to ImageKit and mark one image as primary.
            </p>
          </div>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploadingImages}
            className="inline-flex items-center gap-2 rounded-md border border-zinc-700 bg-[#050505] px-3.5 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-200 transition hover:border-[#39FF14] disabled:opacity-50"
          >
            {uploadingImages ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ImagePlus className="h-4 w-4 text-[#39FF14]" />
            )}
            {uploadingImages ? "Uploading..." : "Upload Images"}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => handleImageFiles(e.target.files)}
          />
        </div>

        <div className="mb-4 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="url"
              value={imageUrlInput}
              onChange={(e) => setImageUrlInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAddImageUrl();
                }
              }}
              placeholder="Or paste an image URL (https://...) and click Add"
              className="w-full rounded-md border border-zinc-800 bg-[#050505] py-2 pl-9 pr-3 text-xs text-white outline-none transition focus:border-[#39FF14]"
            />
          </div>
          <button
            type="button"
            onClick={handleAddImageUrl}
            className="rounded-md border border-zinc-700 bg-[#050505] px-4 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-200 transition hover:border-[#39FF14] hover:text-[#39FF14]"
          >
            Add URL
          </button>
        </div>

        {images.length === 0 ? (
          <div className="rounded-md border border-dashed border-zinc-800 py-10 text-center text-xs text-[#A0A0A0]">
            No vehicle images uploaded yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {images.map((img, idx) => (
              <div
                key={`${img.fileId || img.url}-${idx}`}
                className="overflow-hidden rounded-md border border-zinc-800 bg-[#050505]"
              >
                <div className="relative aspect-video bg-zinc-900">
                  <Image
                    src={img.url}
                    alt={`Vehicle image ${idx + 1}`}
                    fill
                    sizes="300px"
                    className="object-cover"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 p-2.5">
                  <button
                    type="button"
                    onClick={() => setPrimaryImage(idx)}
                    className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium ${
                      img.isPrimary
                        ? "bg-[#39FF14]/15 text-[#39FF14]"
                        : "text-zinc-400 hover:bg-zinc-900"
                    }`}
                  >
                    <Star
                      className={`h-3.5 w-3.5 ${img.isPrimary ? "fill-[#39FF14] text-[#39FF14]" : ""}`}
                    />
                    {img.isPrimary ? "Primary" : "Set Primary"}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeImage(idx)}
                    className="rounded p-1.5 text-rose-400 hover:bg-rose-950/50"
                    aria-label="Remove image"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-end">
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-md border border-zinc-700 bg-[#111111] px-4 py-2.5 text-sm font-medium text-zinc-200 hover:border-zinc-500"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving || uploadingImages}
          className="inline-flex items-center justify-center gap-2 rounded-md bg-[#39FF14] px-5 py-2.5 text-sm font-bold uppercase tracking-wider text-black transition hover:bg-[#57ff38] disabled:opacity-50"
        >
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {initialCar ? "Save Changes" : "Create Vehicle"}
        </button>
      </div>
    </form>
  );
}

"use client";

import { useState, useRef, type ChangeEvent } from "react";
import { useToast } from "./toast";
import { prepareImageForUpload } from "@/lib/prepare-image-upload";

interface ImageUploadProps {
  value: string;
  deleteUrl?: string;
  onChange: (url: string, deleteUrl?: string) => void;
  onUploadingChange?: (uploading: boolean) => void;
  onFileSelect?: (file: File | null) => void;
  deferUpload?: boolean;
  label?: string;
  uploadType?: string;
}

export default function ImageUpload({
  value,
  deleteUrl,
  onChange,
  onUploadingChange,
  onFileSelect,
  deferUpload = false,
  label = "Image",
  uploadType
}: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [dragover, setDragover] = useState(false);
  const [localDeleteUrl, setLocalDeleteUrl] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  async function handleSelectedFile(file: File) {
    if (!file.type.startsWith("image/")) {
      showToast("Please select an image file", "error");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast("Image must be less than 10MB", "error");
      return;
    }

    if (deferUpload) {
      // In deferred mode, create a local preview URL and pass the File to parent
      const previewUrl = URL.createObjectURL(file);
      onChange(previewUrl, deleteUrl);
      onFileSelect?.(file);
      return;
    }

    // Direct upload mode
    const urlToDelete = deleteUrl || localDeleteUrl;
    if (urlToDelete) {
      fetch("/api/admin/upload/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deleteUrl: urlToDelete }),
      }).catch(err => console.error("Failed to delete old image:", err));
    }

    setUploading(true);
    onUploadingChange?.(true);
    try {
      const formData = new FormData();
      formData.append("image", await prepareImageForUpload(file));

      const endpoint = uploadType ? `/api/admin/upload?type=${encodeURIComponent(uploadType)}` : "/api/admin/upload";
      const res = await fetch(endpoint, { method: "POST", body: formData });
      const responseText = await res.text();
      let data: { url?: string; deleteUrl?: string; error?: string } = {};
      try {
        data = responseText ? JSON.parse(responseText) : {};
      } catch {
        throw new Error(`Upload failed (${res.status}). The server returned an invalid response.`);
      }

      if (!res.ok) throw new Error(data.error || "Upload failed");
      if (!data.url) throw new Error(data.error || "Upload did not return an image URL");

      setLocalDeleteUrl(data.deleteUrl || "");
      onChange(data.url, data.deleteUrl);
      showToast("Image uploaded successfully", "success");
    } catch (err: any) {
      showToast(err.message || "Upload failed", "error");
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
    }
  }

  async function handleRemove() {
    if (deferUpload) {
      onChange("", "");
      onFileSelect?.(null);
      return;
    }

    const urlToDelete = deleteUrl || localDeleteUrl;
    if (urlToDelete) {
      try {
        await fetch("/api/admin/upload/delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ deleteUrl: urlToDelete }),
        });
        showToast("Image removed from server", "success");
      } catch (err) {
        console.error("Failed to delete image:", err);
      }
    }
    onChange("", "");
    setLocalDeleteUrl("");
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handleSelectedFile(file);
    if (inputRef.current) inputRef.current.value = "";
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragover(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleSelectedFile(file);
  }

  return (
    <div>
      <label className="admin-label">{label}</label>

      {value ? (
        <div style={{ position: "relative", borderRadius: 12, overflow: "hidden", marginBottom: 8 }}>
          <img
            src={value}
            alt={`${label} preview`}
            style={{ width: "100%", height: 180, objectFit: "cover", display: "block", borderRadius: 12 }}
          />
          {uploading && (
            <div style={{
              position: "absolute",
              inset: 0,
              background: "rgba(0,0,0,0.65)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              zIndex: 10,
            }}>
              <span className="admin-spinner" />
              <span style={{ color: "white", fontSize: 13, fontWeight: 500 }}>Uploading image...</span>
            </div>
          )}
          <div style={{
            position: "absolute", inset: 0,
            background: "linear-gradient(to top, rgba(0,0,0,0.6), transparent)",
            display: "flex", alignItems: "flex-end", justifyContent: "center", padding: 12,
          }}>
            <button
              className="admin-btn admin-btn-secondary admin-btn-sm"
              onClick={() => inputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? <span className="admin-spinner" /> : "Change Image"}
            </button>
            <button
              className="admin-btn admin-btn-danger admin-btn-sm"
              style={{ marginLeft: 8 }}
              onClick={handleRemove}
            >
              Remove
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`admin-upload-zone ${dragover ? "dragover" : ""}`}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDragover(true); }}
          onDragLeave={() => setDragover(false)}
          onDrop={handleDrop}
        >
          {uploading ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <span className="admin-spinner" />
              <span style={{ color: "var(--admin-text-muted)", fontSize: 13 }}>Uploading...</span>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--admin-text-muted)" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 16V4m0 0l-4 4m4-4l4 4M2 17l.621 2.485A2 2 0 004.561 21h14.878a2 2 0 001.94-1.515L22 17" />
              </svg>
              <span style={{ color: "var(--admin-text-secondary)", fontSize: 14, fontWeight: 500 }}>
                Drop image or click to browse
              </span>
              <span style={{ color: "var(--admin-text-muted)", fontSize: 12 }}>
                PNG, JPG, WebP — Max 10MB
              </span>
            </div>
          )}
        </div>
      )}

      {/* URL input fallback */}
      <input
        type="text"
        className="admin-input"
        style={{ marginTop: 8, fontSize: 12 }}
        placeholder="Or paste image URL directly..."
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        style={{ display: "none" }}
      />
    </div>
  );
}

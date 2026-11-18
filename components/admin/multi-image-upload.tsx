"use client";

import { useState, useRef, type ChangeEvent } from "react";
import { useToast } from "./toast";
import { MdDelete, MdArrowBack, MdArrowForward, MdAdd } from "react-icons/md";
import { prepareImageForUpload } from "@/lib/prepare-image-upload";

export interface ImageType {
  url: string;
  deleteUrl: string;
}

interface MultiImageUploadProps {
  images: ImageType[];
  onChange: (images: ImageType[]) => void;
  label?: string;
  maxImages?: number;
  deferDelete?: boolean;
}

export default function MultiImageUpload({ images, onChange, label = "Images (Max 7)", maxImages = 7, deferDelete = false }: MultiImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [dragover, setDragover] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { showToast } = useToast();

  async function uploadFile(file: File) {
    if (images.length >= maxImages) {
      showToast(`You can only upload up to ${maxImages} images.`, "error");
      return;
    }
    if (!file.type.startsWith("image/")) {
      showToast("Please select an image file", "error");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast("Image must be less than 10MB", "error");
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("image", await prepareImageForUpload(file));

      const res = await fetch("/api/admin/upload?type=service", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Upload failed");

      const newImage = { url: data.url, deleteUrl: data.deleteUrl || "" };
      onChange([...images, newImage]);
      showToast("Image uploaded successfully", "success");
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : "Upload failed", "error");
    } finally {
      setUploading(false);
    }
  }

  async function handleRemove(index: number) {
    const imageToRemove = images[index];
    if (!deferDelete && imageToRemove.deleteUrl) {
      try {
        await fetch("/api/admin/upload/delete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ deleteUrl: imageToRemove.deleteUrl }),
        });
      } catch (err) {
        console.error("Failed to delete image from ImgBB:", err);
      }
    }
    
    const newImages = [...images];
    newImages.splice(index, 1);
    onChange(newImages);
    showToast("Image removed", "success");
  }

  function handleMove(index: number, direction: 'left' | 'right') {
    if (direction === 'left' && index === 0) return;
    if (direction === 'right' && index === images.length - 1) return;

    const newImages = [...images];
    const targetIndex = direction === 'left' ? index - 1 : index + 1;
    
    // Swap
    const temp = newImages[index];
    newImages[index] = newImages[targetIndex];
    newImages[targetIndex] = temp;
    
    onChange(newImages);
  }

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      uploadFile(file);
      // Reset input so the same file can be selected again if needed
      e.target.value = "";
    }
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragover(false);
    const file = e.dataTransfer.files?.[0];
    if (file) uploadFile(file);
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <label className="admin-label" style={{ marginBottom: 0 }}>{label} ({images.length}/{maxImages})</label>
        {images.length < maxImages && (
          <button type="button" className="admin-btn admin-btn-sm admin-btn-secondary" style={{ padding: "4px 8px", fontSize: 12 }} onClick={() => inputRef.current?.click()} disabled={uploading}>
            <MdAdd size={14} /> Add Image
          </button>
        )}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 12 }}>
        {images.map((img, idx) => (
          <div key={idx} style={{ position: "relative", width: 120, height: 120, borderRadius: 12, overflow: "hidden", border: "1px solid var(--admin-border)", flexShrink: 0 }}>
            <img src={img.url} alt={`${label} preview ${idx + 1} of ${images.length}`} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            
            <div style={{
              position: "absolute", bottom: 0, left: 0, right: 0,
              background: "linear-gradient(to top, rgba(0,0,0,0.8), transparent)",
              display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 8px 8px 8px"
            }}>
              <div style={{ display: "flex", gap: 4 }}>
                <button 
                  type="button" 
                  onClick={() => handleMove(idx, 'left')} 
                  disabled={idx === 0}
                  style={{ background: "rgba(255,255,255,0.2)", border: "none", color: "white", borderRadius: 4, padding: 2, cursor: idx === 0 ? "not-allowed" : "pointer", opacity: idx === 0 ? 0.3 : 1 }}
                >
                  <MdArrowBack size={14} />
                </button>
                <button 
                  type="button" 
                  onClick={() => handleMove(idx, 'right')} 
                  disabled={idx === images.length - 1}
                  style={{ background: "rgba(255,255,255,0.2)", border: "none", color: "white", borderRadius: 4, padding: 2, cursor: idx === images.length - 1 ? "not-allowed" : "pointer", opacity: idx === images.length - 1 ? 0.3 : 1 }}
                >
                  <MdArrowForward size={14} />
                </button>
              </div>
              <button 
                type="button" 
                onClick={() => handleRemove(idx)}
                style={{ background: "rgba(220,38,38,0.8)", border: "none", color: "white", borderRadius: 4, padding: 2, cursor: "pointer" }}
              >
                <MdDelete size={14} />
              </button>
            </div>
            {/* Badge for first image */}
            {idx === 0 && (
              <div style={{ position: "absolute", top: 4, left: 4, background: "var(--admin-accent)", color: "white", fontSize: 10, fontWeight: "bold", padding: "2px 6px", borderRadius: 4 }}>
                Main
              </div>
            )}
          </div>
        ))}
        
        {images.length < maxImages && (
          <div
            className={`admin-upload-zone ${dragover ? "dragover" : ""}`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragover(true); }}
            onDragLeave={() => setDragover(false)}
            onDrop={handleDrop}
            style={{ width: 120, height: 120, margin: 0, padding: 12, display: "flex", flexDirection: "column", justifyContent: "center" }}
          >
            {uploading ? (
              <span className="admin-spinner" style={{ margin: "0 auto" }} />
            ) : (
              <>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--admin-text-muted)" strokeWidth="2" style={{ margin: "0 auto 8px auto" }}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
                <span style={{ color: "var(--admin-text-secondary)", fontSize: 11, fontWeight: 500, textAlign: "center" }}>
                  Add Image
                </span>
              </>
            )}
          </div>
        )}
      </div>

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

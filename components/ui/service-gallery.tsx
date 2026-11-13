"use client";

import { useState } from "react";
import Image from "next/image";
import { MdZoomIn } from "react-icons/md";
import dynamic from "next/dynamic";

const Lightbox = dynamic(() => import("./lightbox"), { ssr: false });

interface ServiceGalleryProps {
  images: { url: string }[];
  title: string;
}

function GalleryImage({ src, alt }: { src: string; alt: string }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-linear-to-br from-[#1E1024] via-[#2A1533] to-[#120716] p-2 text-center">
        <Image src="/logo.png" alt="PartyFly" width={40} height={40} className="h-10 w-10 object-contain mb-1" />
        <p className="text-[10px] font-bold text-white/90">PartyFly Setup</p>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
      className={`object-cover transition-all duration-700 ease-out group-hover:scale-105 ${
        isLoaded ? "opacity-100 scale-100 blur-0" : "opacity-0 scale-95 blur-md"
      }`}
      loading="lazy"
      onLoad={() => setIsLoaded(true)}
      onError={() => setHasError(true)}
    />
  );
}

export default function ServiceGallery({ images, title }: ServiceGalleryProps) {
  const [activeLightboxIndex, setActiveLightboxIndex] = useState<number | null>(null);

  if (!images || images.length === 0) return null;

  return (
    <section className="border-t border-[var(--pf-border)] px-5 py-16 sm:px-8 lg:px-12 bg-[var(--pf-bg)]">
      <div className="mx-auto max-w-6xl">
        {/* Section Header */}
        <div className="mb-10 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-fuchsia-400/70 mb-2">
            Gallery
          </p>
          <h2 className="text-2xl font-extrabold text-(--pf-text) sm:text-3xl">
            Images of{" "}
            <span className="bg-linear-to-r from-fuchsia-500 via-pink-500 to-orange-400 bg-clip-text text-transparent">
              This Service
            </span>
          </h2>
        </div>

        {/* Images Grid */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 sm:gap-5">
          {images.map((img, idx) => (
            <div
              key={idx}
              onClick={() => setActiveLightboxIndex(idx)}
              className="group relative aspect-[4/3] overflow-hidden rounded-2xl border border-[var(--pf-border)] bg-[var(--pf-surface)] cursor-zoom-in transition-all duration-300 hover:border-fuchsia-500/30 hover:shadow-lg hover:shadow-fuchsia-500/5 active:scale-[0.98]"
            >
              {/* Image */}
              <GalleryImage src={img.url} alt={`${title} gallery image ${idx + 1}`} />

              {/* Hover Overlay - Only shown on hover-capable desktop screens to prevent mobile double-tap delay */}
              <div className="absolute inset-0 hidden lg:flex items-center justify-center bg-black/45 opacity-0 backdrop-blur-[2px] transition-all duration-300 group-hover:opacity-100 pointer-events-none">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md border border-white/20 transform scale-75 opacity-0 transition-all duration-300 group-hover:scale-100 group-hover:opacity-100">
                  <MdZoomIn className="h-6 w-6" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Lightbox Modal */}
      {activeLightboxIndex !== null && (
        <Lightbox
          images={images}
          initialIndex={activeLightboxIndex}
          onClose={() => setActiveLightboxIndex(null)}
          altPrefix={title}
        />
      )}
    </section>
  );
}

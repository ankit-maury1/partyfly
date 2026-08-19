"use client";

import { useEffect, useCallback, useState } from "react";
import { MdClose, MdChevronLeft, MdChevronRight } from "react-icons/md";

interface LightboxProps {
  images: { url: string }[];
  initialIndex: number;
  onClose: () => void;
  altPrefix?: string;
}

export default function Lightbox({
  images,
  initialIndex,
  onClose,
  altPrefix = "Service",
}: LightboxProps) {
  const [currentIndex, setCurrentIndex] = useState(initialIndex);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  const minSwipeDistance = 50;

  // Lock body scroll when lightbox is open
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  const handleNext = useCallback(() => {
    if (images.length <= 1) return;
    setCurrentIndex((prev) => (prev + 1) % images.length);
  }, [images.length]);

  const handlePrev = useCallback(() => {
    if (images.length <= 1) return;
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  }, [images.length]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") handleNext();
      if (e.key === "ArrowLeft") handlePrev();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, handleNext, handlePrev]);

  // Touch Swipe Handlers
  const onTouchStart = (e: React.TouchEvent) => {
    setTouchEnd(null);
    setTouchStart(e.targetTouches[0].clientX);
  };

  const onTouchMove = (e: React.TouchEvent) => {
    setTouchEnd(e.targetTouches[0].clientX);
  };

  const onTouchEnd = () => {
    if (!touchStart || !touchEnd) return;
    const distance = touchStart - touchEnd;
    const isLeftSwipe = distance > minSwipeDistance;
    const isRightSwipe = distance < -minSwipeDistance;

    if (isLeftSwipe) handleNext();
    if (isRightSwipe) handlePrev();
  };

  if (!images || images.length === 0) return null;

  const currentImage = images[currentIndex];

  return (
    <div
      className="fixed inset-0 z-[999] flex flex-col items-center justify-between bg-black/95 backdrop-blur-md select-none transition-all duration-300 animate-in fade-in"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      {/* Top Bar */}
      <div className="relative z-10 flex w-full items-center justify-between px-4 py-4 md:px-10">
        {/* Count Indicator */}
        <div className="rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold tracking-wider text-white backdrop-blur-md border border-white/10">
          {currentIndex + 1} / {images.length}
        </div>

        {/* Close Button */}
        <button
          onClick={onClose}
          className="group flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md border border-white/10 transition-all duration-300 hover:bg-white/20 hover:scale-110 active:scale-95 cursor-pointer"
          aria-label="Close lightbox"
        >
          <MdClose className="h-6 w-6 transition-transform group-hover:rotate-90" />
        </button>
      </div>

      {/* Main Image Area */}
      <div className="relative flex flex-1 w-full items-center justify-center px-2 md:px-16">
        {/* Left Arrow */}
        {images.length > 1 && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              handlePrev();
            }}
            className="absolute left-2 md:left-8 z-20 flex h-10 w-10 md:h-12 md:w-12 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md border border-white/10 transition-all duration-300 hover:bg-white/20 hover:scale-110 active:scale-95 shadow-lg shadow-black/20 cursor-pointer"
            aria-label="Previous image"
          >
            <MdChevronLeft className="h-6 w-6 md:h-8 md:w-8" />
          </button>
        )}

        {/* Image Wrapper */}
        <div className="relative h-full w-full max-w-5xl max-h-[75vh] flex items-center justify-center transition-all duration-500">
          <img
            src={currentImage.url}
            alt={`${altPrefix} fullscreen image ${currentIndex + 1}`}
            className="max-w-full max-h-full object-contain pointer-events-none select-none transition-opacity duration-300"
          />
        </div>

        {/* Right Arrow */}
        {images.length > 1 && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleNext();
            }}
            className="absolute right-2 md:right-8 z-20 flex h-10 w-10 md:h-12 md:w-12 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md border border-white/10 transition-all duration-300 hover:bg-white/20 hover:scale-110 active:scale-95 shadow-lg shadow-black/20 cursor-pointer"
            aria-label="Next image"
          >
            <MdChevronRight className="h-6 w-6 md:h-8 md:w-8" />
          </button>
        )}
      </div>

      {/* Bottom Bar / Space */}
      <div className="h-16 w-full flex items-center justify-center">
        {images.length > 1 && (
          <div className="flex gap-2">
            {images.map((_, index) => (
              <button
                key={index}
                onClick={() => setCurrentIndex(index)}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  currentIndex === index
                    ? "w-6 bg-white"
                    : "w-2 bg-white/30 hover:bg-white/50"
                }`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

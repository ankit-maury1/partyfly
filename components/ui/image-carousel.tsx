"use client";
import { useState, useRef, useEffect } from "react";
import Image from "next/image";

export default function ImageCarousel({ images, altPrefix }: { images: {url: string}[], altPrefix: string }) {
  const [currentIndex, setCurrentIndex] = useState(1); // 1-indexed because of clone
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);

  // We append a clone of the first slide at the end, and a clone of the last slide at the beginning
  // to achieve a seamless loop.
  const extendedImages = images.length > 1 
    ? [images[images.length - 1], ...images, images[0]]
    : images;

  const minSwipeDistance = 40;

  const nextSlide = () => {
    if (isTransitioning || images.length <= 1) return;
    setIsTransitioning(true);
    setCurrentIndex(prev => prev + 1);
  };

  const prevSlide = () => {
    if (isTransitioning || images.length <= 1) return;
    setIsTransitioning(true);
    setCurrentIndex(prev => prev - 1);
  };

  const handleTransitionEnd = () => {
    setIsTransitioning(false);
    if (images.length <= 1) return;
    
    // If we reached the cloned first slide (at the very end)
    if (currentIndex === extendedImages.length - 1) {
      setCurrentIndex(1); // Jump to actual first slide
    }
    // If we reached the cloned last slide (at the very beginning)
    if (currentIndex === 0) {
      setCurrentIndex(extendedImages.length - 2); // Jump to actual last slide
    }
  };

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
    
    if (distance > minSwipeDistance) nextSlide();
    if (distance < -minSwipeDistance) prevSlide();
  };

  if (!images || images.length === 0) return null;

  // Actual index for dots
  const getDotIndex = () => {
    if (currentIndex === 0) return images.length - 1;
    if (currentIndex === extendedImages.length - 1) return 0;
    return currentIndex - 1;
  };

  return (
    <div 
      className="relative w-full h-full overflow-hidden group"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
    >
      <div 
        ref={containerRef}
        className="flex w-full h-full"
        style={{ 
          transform: `translateX(-${currentIndex * 100}%)`,
          transition: isTransitioning ? "transform 0.4s ease-in-out" : "none"
        }}
        onTransitionEnd={handleTransitionEnd}
      >
        {extendedImages.map((img, idx) => (
          <div key={idx} className="relative w-full h-full flex-shrink-0 bg-black">
            {/* Blurred background */}
            <div className="absolute inset-0 z-0">
              <Image 
                src={img.url} 
                alt={`${altPrefix} bg`} 
                fill 
                className="object-cover opacity-40 blur-2xl scale-125" 
                priority={idx === 1} // Priority for the actual first image
              />
            </div>
            {/* Main Image (uncropped) */}
            <Image
              src={img.url}
              alt={`${altPrefix} image`}
              fill
              className="object-contain z-10"
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              priority={idx === 1}
            />
          </div>
        ))}
      </div>

      {/* Dots (only if multiple) */}
      {images.length > 1 && (
        <div className="absolute bottom-2 left-0 right-0 z-20 flex justify-center gap-1.5" onClick={e => e.preventDefault()}>
          {images.map((_, idx) => (
            <button
              key={idx}
              onClick={(e) => { 
                e.preventDefault(); 
                if (!isTransitioning) {
                  setIsTransitioning(true);
                  setCurrentIndex(idx + 1);
                }
              }}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                getDotIndex() === idx ? "w-4 bg-white" : "w-1.5 bg-white/50 hover:bg-white/80"
              }`}
            />
          ))}
        </div>
      )}
      
      {/* Navigation Arrows (Desktop) */}
      {images.length > 1 && (
        <>
          <button
            onClick={(e) => { e.preventDefault(); prevSlide(); }}
            className="absolute left-2 top-1/2 -translate-y-1/2 z-20 h-8 w-8 rounded-full bg-black/40 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/70"
          >
            &#10094;
          </button>
          <button
            onClick={(e) => { e.preventDefault(); nextSlide(); }}
            className="absolute right-2 top-1/2 -translate-y-1/2 z-20 h-8 w-8 rounded-full bg-black/40 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/70"
          >
            &#10095;
          </button>
        </>
      )}
    </div>
  );
}

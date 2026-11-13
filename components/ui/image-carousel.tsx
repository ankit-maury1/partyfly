"use client";
import { useState, useRef, useEffect, useMemo } from "react";
import Image from "next/image";

import dynamic from "next/dynamic";

const Lightbox = dynamic(() => import("./lightbox"), { ssr: false });

function CarouselImage({ src, alt, loading }: { src: string; alt: string; loading: "eager" | "lazy" }) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-linear-to-br from-[#1E1024] via-[#2A1533] to-[#120716]">
        <div className="text-center text-gray-500">
          <Image src="/logo.png" alt="Partyfly" width={64} height={64} className="h-16 w-16 mx-auto mb-2 object-contain" />
          <p className="text-sm font-bold text-white">PartyFly Setup</p>
        </div>
      </div>
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes="100vw"
      priority={loading === "eager"}
      loading={loading}
      className={`object-cover transition-all duration-700 ease-out ${
        isLoaded ? "opacity-100 scale-100 blur-0" : "opacity-0 scale-95 blur-md"
      }`}
      onLoad={() => setIsLoaded(true)}
      onError={() => setHasError(true)}
    />
  );
}

export default function ImageCarousel({ images, altPrefix, priority = false }: { images: {url: string}[], altPrefix: string, priority?: boolean }) {
  const [currentIndex, setCurrentIndex] = useState(images.length > 1 ? 1 : 0); // 1-indexed if cloned, 0 if single image
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [touchStart, setTouchStart] = useState<number | null>(null);
  const [touchEnd, setTouchEnd] = useState<number | null>(null);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);

  // Synchronize index if images prop updates
  useEffect(() => {
    setCurrentIndex(images.length > 1 ? 1 : 0);
  }, [images.length]);

  // We append a clone of the first slide at the end, and a clone of the last slide at the beginning
  // to achieve a seamless loop. Memoize to avoid re-cloning on every render
  const extendedImages = useMemo(() => 
    images.length > 1 
      ? [images[images.length - 1], ...images, images[0]]
      : images,
    [images]
  );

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
        className="flex w-full h-full transform-gpu will-change-transform"
        style={{ 
          transform: `translate3d(-${currentIndex * 100}%, 0, 0)`,
          transition: isTransitioning ? "transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)" : "none"
        }}
        onTransitionEnd={handleTransitionEnd}
      >
        {extendedImages.map((img, idx) => {
          const isFirstSlide = images.length > 1 ? idx === 1 : idx === 0;
          const displayIndex = images.length > 1
            ? (idx === 0 ? images.length : idx === extendedImages.length - 1 ? 1 : idx)
            : 1;
          return (
            <div
              key={idx}
              onClick={() => setIsLightboxOpen(true)}
              className="relative w-full h-full flex-shrink-0 bg-neutral-900 cursor-zoom-in"
            >
              <CarouselImage
                src={img.url}
                alt={`${altPrefix} photo ${displayIndex} of ${images.length}`}
                loading={priority && isFirstSlide ? "eager" : "lazy"}
              />
            </div>
          );
        })}
      </div>

      {/* Dots (only if multiple) */}
      {images.length > 1 && (
        <div className="absolute bottom-2 left-0 right-0 z-20 flex justify-center gap-1" onClick={e => e.preventDefault()}>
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
              className="group flex h-8 w-6 items-center justify-center transition-transform active:scale-90 cursor-pointer"
              aria-label={`Go to slide ${idx + 1}`}
            >
              <span className={`h-1.5 rounded-full transition-all duration-300 ${
                getDotIndex() === idx ? "w-4 bg-white" : "w-1.5 bg-white/50 group-hover:bg-white/80"
              }`} />
            </button>
          ))}
        </div>
      )}
      
      {/* Navigation Arrows (Desktop) */}
      {images.length > 1 && (
        <>
          <button
            onClick={(e) => { e.preventDefault(); prevSlide(); }}
            className="absolute left-2 top-1/2 -translate-y-1/2 z-20 h-8 w-8 rounded-full bg-black/40 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/70 cursor-pointer"
          >
            &#10094;
          </button>
          <button
            onClick={(e) => { e.preventDefault(); nextSlide(); }}
            className="absolute right-2 top-1/2 -translate-y-1/2 z-20 h-8 w-8 rounded-full bg-black/40 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity hover:bg-black/70 cursor-pointer"
          >
            &#10095;
          </button>
        </>
      )}

      {/* Fullscreen Lightbox */}
      {isLightboxOpen && (
        <Lightbox
          images={images}
          initialIndex={getDotIndex()}
          onClose={() => setIsLightboxOpen(false)}
          altPrefix={altPrefix}
        />
      )}
    </div>
  );
}


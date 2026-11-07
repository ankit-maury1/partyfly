"use client";

import { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { getWhatsAppUrlSimple } from "@/config/site-config";
import type { ISiteConfig } from "@/types";

interface HeroData {
  badge: string;
  heading: string;
  headingHighlight: string;
  description: string;
  primaryCta: { label: string; href: string };
  secondaryCta: { label: string; href?: string };
}

export interface HeroCarouselImage {
  url: string;
  title: string;
}

export interface HeroCarouselProps {
  hero?: Partial<HeroData>;
  heroImages: HeroCarouselImage[];
  config?: Partial<ISiteConfig> | any;
}

export default function HeroCarousel({ hero, heroImages, config }: HeroCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const [imageErrors, setImageErrors] = useState<Record<number, boolean>>({});

  // Memoize extended images to avoid re-cloning on every render
  const extendedImages = useMemo(
    () => heroImages.length > 0 ? [...heroImages, heroImages[0]] : [],
    [heroImages]
  );

  useEffect(() => {
    if (heroImages.length === 0) return;
    const timer = setInterval(() => {
      setIsTransitioning(true);
      setCurrentIndex((prev) => prev + 1);
    }, 3000);
    return () => clearInterval(timer);
  }, [heroImages.length]);

  // When we reach the cloned slide, wait for the animation to finish, then jump back to the start instantly.
  useEffect(() => {
    if (currentIndex === heroImages.length) {
      const jumpTimer = setTimeout(() => {
        // Disable transition to jump instantly
        setIsTransitioning(false);
        setCurrentIndex(0);

        // Re-enable transition right after the DOM has updated
        setTimeout(() => {
          setIsTransitioning(true);
        }, 50);
      }, 1000); // 1000ms matches the slide transition duration

      return () => clearTimeout(jumpTimer);
    }
  }, [currentIndex, heroImages.length]);

  const handleDotClick = (i: number) => {
    setIsTransitioning(true);
    setCurrentIndex(i);
  };

  // Determine the visually active index for the zoom effect
  const activeImageIndex = heroImages.length > 0 ? currentIndex % heroImages.length : 0;

  if (heroImages.length === 0) return null;

  return (
    <section id="hero" className="relative h-[30vh] min-h-[250px] w-full overflow-hidden bg-(--pf-bg) sm:h-[40vh] lg:h-[50vh] lg:min-h-[350px]">
      {/* Carousel Container */}
      <div
        className="flex h-full w-full transform-gpu will-change-transform"
        style={{
          transform: `translate3d(-${currentIndex * 100}%, 0, 0)`,
          transition: isTransitioning ? "transform 0.25s cubic-bezier(0.16, 1, 0.3, 1)" : "none"
        }}
      >
        {extendedImages.map((img, index) => {
          const isFirstSlide = index === 0;
          const hasError = imageErrors[index];
          return (
            <div key={index} className="relative h-full w-full flex-none overflow-hidden bg-(--pf-bg-alt)">
              {!hasError ? (
                <Image
                  src={img.url}
                  alt={img.title}
                  fill
                  sizes="100vw"
                  className="object-cover transition-opacity duration-300"
                  priority={isFirstSlide}
                  loading={isFirstSlide ? "eager" : "lazy"}
                  fetchPriority={isFirstSlide ? "high" : "auto"}
                  onError={() => setImageErrors(prev => ({ ...prev, [index]: true }))}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-(--pf-surface)">
                  <div className="text-center text-(--pf-text-secondary)">
                    <p className="text-sm font-medium">Image unavailable</p>
                    <p className="text-xs mt-1">{img.title}</p>
                  </div>
                </div>
              )}
            </div>

          );
        })}
      </div>

      {/* Hero Overlay Content */}
      {/* <div className="pointer-events-none absolute inset-0 flex flex-col justify-end px-4 pb-20 sm:px-8 lg:px-16 lg:pb-24">
        <div className="pointer-events-auto max-w-4xl animate-fade-in-up">
          <span className="mb-3 inline-block rounded-full bg-white/20 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-white backdrop-blur-md sm:mb-4 sm:px-4 sm:py-1.5 sm:text-xs">
            {hero.badge}
          </span>
          <h1 className="mb-4 text-3xl font-extrabold leading-tight text-white sm:mb-6 sm:text-4xl lg:text-6xl xl:text-7xl">
            {hero.heading}{" "}
            <span className="bg-linear-to-r from-[var(--pf-gradient-start)] via-[var(--pf-gradient-mid)] to-[var(--pf-gradient-end)] bg-clip-text text-transparent">
              {hero.headingHighlight}
            </span>
          </h1>
          <p className="mb-6 max-w-2xl text-sm leading-relaxed text-white/80 sm:mb-10 sm:text-base lg:text-lg">
            {hero.description}
          </p>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
            <Link
              href={hero.primaryCta.href}
              id="hero-cta-primary"
              className="flex min-h-[48px] items-center justify-center rounded-xl bg-linear-to-r from-[var(--pf-gradient-start)] to-[var(--pf-gradient-end)]
                         px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-[var(--pf-accent-glow)]
                         transition-all duration-300 hover:scale-105 hover:shadow-xl active:scale-95 sm:px-8 sm:py-4"
            >
              {hero.primaryCta.label}
            </Link>
            <a
              href={config ? getWhatsAppUrlSimple(config) : ""}
              target="_blank"
              rel="noopener noreferrer"
              id="hero-cta-whatsapp"
              className="flex min-h-[48px] items-center justify-center rounded-xl border border-white/20 bg-white/10
                         px-6 py-3.5 text-sm font-bold text-white backdrop-blur-md
                         transition-all duration-300 hover:bg-white/20 active:scale-95 sm:px-8 sm:py-4"
            >
              {hero.secondaryCta.label}
            </a>
          </div>
        </div>
      </div> */}

      {/* Scroll indicator dots */}
      <div className="absolute bottom-6 left-0 right-0 flex justify-center gap-1 z-10 pointer-events-auto">
        {heroImages.map((_, i) => (
          <button
            key={i}
            onClick={() => handleDotClick(i)}
            aria-label={`Go to slide ${i + 1}`}
            className="group flex h-8 w-6 items-center justify-center transition-transform active:scale-90"
          >
            <span className={`h-1.5 rounded-full transition-all duration-300 ${i === (currentIndex % heroImages.length) ? "w-6 bg-white" : "w-1.5 bg-white/40 group-hover:bg-white/60"
              }`} />
          </button>
        ))}
      </div>
    </section>
  );
}

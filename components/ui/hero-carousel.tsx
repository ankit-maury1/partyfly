"use client";

import { useState, useEffect, useMemo } from "react";
import Image from "next/image";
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
  config?: Partial<ISiteConfig>;
}

type BalloonState = "floating" | "popping" | "gone";

const BALLOONS = [
  { left: "7%", top: "16%", color: "#E8527A", delay: "0s", size: "clamp(2.5rem, 6vw, 5rem)" },
  { left: "18%", top: "52%", color: "#D4AF37", delay: "1.1s", size: "clamp(2rem, 4vw, 3.5rem)" },
  { left: "82%", top: "18%", color: "#C83E6B", delay: "0.5s", size: "clamp(2.5rem, 6vw, 5rem)" },
  { left: "91%", top: "53%", color: "#F0857A", delay: "1.8s", size: "clamp(2rem, 4vw, 3.5rem)" },
];

export default function HeroCarousel({ heroImages }: HeroCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(true);
  const [imageErrors, setImageErrors] = useState<Record<number, boolean>>({});
  const [balloonStates, setBalloonStates] = useState<Record<number, BalloonState>>({});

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

  const popBalloon = (index: number) => {
    setBalloonStates((current) => ({ ...current, [index]: "popping" }));
    window.setTimeout(() => {
      setBalloonStates((current) => ({ ...current, [index]: "gone" }));
    }, 420);
  };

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
                <div className="flex h-full w-full flex-col items-center justify-center bg-linear-to-br from-[#1E1024] via-[#2A1533] to-[#120716] p-6 text-center">
                  <div className="relative mb-3 flex h-20 w-20 items-center justify-center rounded-3xl bg-white/10 backdrop-blur-md border border-white/20 shadow-xl">
                    <Image
                      src="/logo.png"
                      alt="PartyFly"
                      width={56}
                      height={56}
                      className="h-14 w-14 object-contain rounded-full"
                    />
                  </div>
                  <p className="text-xl font-black text-white">Party<span className="text-rose-400">Fly</span></p>
                  <p className="mt-1 text-sm font-semibold text-pf-gold">{img.title || "Kolkata's Premier Event Decor"}</p>
                </div>
              )}
            </div>

          );
        })}
      </div>

      {/* Interactive balloon accents keep the hero playful without covering the photography. */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-label="Decorative balloons">
        {BALLOONS.map((balloon, index) => {
          const state = balloonStates[index] || "floating";
          if (state === "gone") return null;

          return (
            <div
              key={index}
              className="absolute opacity-100"
              style={{
                left: balloon.left,
                top: balloon.top,
                animation: state === "floating"
                  ? `balloon-float 5s ease-in-out ${balloon.delay} infinite`
                  : undefined,
              }}
            >
              {state === "popping" && (
                <span
                  className="absolute inset-1/2 h-12 w-12 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/80"
                  style={{ animation: "balloon-pop 420ms ease-out forwards" }}
                  aria-hidden="true"
                />
              )}
              <button
                type="button"
                onClick={() => popBalloon(index)}
                aria-label={`Pop decorative balloon ${index + 1}`}
                className={`pointer-events-auto relative block rounded-[50%_50%_46%_46%] border border-white/45 shadow-[inset_-10px_-12px_18px_rgba(30,16,36,0.2),0_8px_18px_rgba(30,16,36,0.2)] transition-transform hover:scale-110 active:scale-90 ${state === "popping" ? "scale-0" : ""}`}
                style={{
                  width: balloon.size,
                  height: `calc(${balloon.size} * 1.18)`,
                  background: `radial-gradient(circle at 30% 22%, rgba(255,255,255,0.78), transparent 18%), ${balloon.color}`,
                }}
              >
                <span
                  className="absolute bottom-[-0.4rem] left-1/2 h-2 w-2 -translate-x-1/2 rotate-45"
                  style={{ backgroundColor: balloon.color }}
                  aria-hidden="true"
                />
                <span className="absolute left-1/2 top-full h-12 w-px -translate-x-1/2 bg-white/70" aria-hidden="true" />
              </button>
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

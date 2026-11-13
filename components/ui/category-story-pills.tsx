"use client";

import { useRef } from "react";
import Link from "next/link";
import SafeImage from "./safe-image";

interface StoryItem {
  id: string;
  name: string;
  slug: string;
  image: string;
  badge?: string;
  isPopular?: boolean;
}

const STORY_CATEGORIES: StoryItem[] = [
  {
    id: "birthday",
    name: "Birthdays",
    slug: "birthday",
    image: "/images/celebrations/birthday.webp",
    badge: "Hot",
    isPopular: true,
  },
  {
    id: "anniversary",
    name: "Anniversary",
    slug: "wedding-anniversary",
    image: "/images/celebrations/wedding-anniversary.webp",
    isPopular: true,
  },
  {
    id: "candlelight",
    name: "Candlelight",
    slug: "candlelight-dinner",
    image: "/images/celebrations/candlelight-dinner.webp",
    badge: "Trending",
  },
  {
    id: "kids-birthday",
    name: "Kids Themes",
    slug: "kids-birthday",
    image: "/images/celebrations/kids-birthday.webp",
  },
  {
    id: "baby-shower",
    name: "Baby Shower",
    slug: "baby-shower",
    image: "/images/celebrations/baby-shower.webp",
  },
  {
    id: "baby-welcome",
    name: "Baby Welcome",
    slug: "baby-welcome",
    image: "/images/celebrations/baby-welcome.webp",
  },
  {
    id: "balloon-bouquets",
    name: "Bouquets & Gifts",
    slug: "balloon-bouquets",
    image: "/images/celebrations/balloon-bouquets.webp",
  },
  {
    id: "proposal",
    name: "Proposals",
    slug: "proposal-setup",
    image: "/images/celebrations/proposal-setup.webp",
  },
  {
    id: "rice-ceremony",
    name: "Annaprashan",
    slug: "rice-ceremony",
    image: "/images/celebrations/rice-ceremony.webp",
  },
  {
    id: "first-night",
    name: "First Night",
    slug: "first-night-decoration",
    image: "/images/celebrations/first-night-decoration.webp",
  },
];

export default function CategoryStoryPills() {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const offset = direction === "left" ? -240 : 240;
      scrollRef.current.scrollBy({ left: offset, behavior: "smooth" });
    }
  };

  return (
    <section
      aria-label="Popular Categories"
      className="relative w-full border-b border-pf-border/60 bg-pf-surface/40 backdrop-blur-md py-3.5 sm:py-5"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-12 relative group/strip">
        {/* Left Arrow Button (Desktop) */}
        <button
          onClick={() => scroll("left")}
          aria-label="Scroll left"
          className="absolute left-2 top-1/2 -translate-y-1/2 z-20 hidden md:flex h-8 w-8 items-center justify-center rounded-full bg-pf-surface border border-pf-border shadow-md text-pf-text hover:bg-pf-surface-hover hover:scale-105 transition-all opacity-0 group-hover/strip:opacity-100"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        {/* Scrollable Story Track */}
        <div
          ref={scrollRef}
          className="no-scrollbar flex items-center gap-4 sm:gap-6 overflow-x-auto scroll-smooth py-1 px-1"
        >
          {STORY_CATEGORIES.map((cat) => (
            <Link
              key={cat.id}
              href={`/services?category=${cat.slug}`}
              className="group flex flex-col items-center gap-1.5 shrink-0 transition-transform hover:-translate-y-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-pf-accent rounded-xl"
            >
              {/* Outer Ring with CherishX-style Gradient Glow */}
              <div className="relative p-[2.5px] rounded-full bg-linear-to-tr from-pf-accent via-amber-400 to-rose-400 shadow-sm transition-all duration-300 group-hover:shadow-[0_0_14px_rgba(200,62,107,0.45)] group-hover:scale-105">
                {/* Inner Circle Image Container */}
                <div className="relative h-16 w-16 sm:h-[72px] sm:w-[72px] rounded-full overflow-hidden bg-pf-surface p-[2px]">
                  <div className="relative h-full w-full rounded-full overflow-hidden">
                    <SafeImage
                      src={cat.image}
                      alt={cat.name}
                      fill
                      sizes="72px"
                      fallbackSrc="/logo.png"
                      className="object-cover transition-transform duration-500 group-hover:scale-115"
                      loading="lazy"
                    />
                  </div>
                </div>

                {/* Optional Tag Badge */}
                {cat.badge && (
                  <span className="absolute -top-1 -right-1 rounded-full bg-linear-to-r from-pf-accent to-rose-500 px-1.5 py-0.2 text-[8px] font-black uppercase tracking-wider text-white shadow-xs">
                    {cat.badge}
                  </span>
                )}
              </div>

              {/* Title */}
              <span className="text-[11px] sm:text-xs font-semibold tracking-tight text-pf-text group-hover:text-pf-accent transition-colors whitespace-nowrap">
                {cat.name}
              </span>
            </Link>
          ))}
        </div>

        {/* Right Arrow Button (Desktop) */}
        <button
          onClick={() => scroll("right")}
          aria-label="Scroll right"
          className="absolute right-2 top-1/2 -translate-y-1/2 z-20 hidden md:flex h-8 w-8 items-center justify-center rounded-full bg-pf-surface border border-pf-border shadow-md text-pf-text hover:bg-pf-surface-hover hover:scale-105 transition-all opacity-0 group-hover/strip:opacity-100"
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </section>
  );
}


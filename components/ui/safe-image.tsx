"use client";

import { useState } from "react";
import Image, { type ImageProps } from "next/image";

export interface SafeImageProps extends Omit<ImageProps, "src" | "onError"> {
  src?: string | null;
  alt: string;
  fallbackSrc?: string;
  fallbackTitle?: string;
  useBrandCardFallback?: boolean;
}

const DEFAULT_FALLBACK_SVG = "/images/partyfly-placeholder.svg";

export default function SafeImage({
  src,
  alt,
  fallbackSrc = DEFAULT_FALLBACK_SVG,
  fallbackTitle,
  useBrandCardFallback = false,
  className = "",
  fill,
  width,
  height,
  ...rest
}: SafeImageProps) {
  const isValidSrc = typeof src === "string" && src.trim().length > 0 && !src.includes("undefined") && !src.includes("null");

  const [hasError, setHasError] = useState(!isValidSrc);
  const [prevSrc, setPrevSrc] = useState(src);

  // Synchronously adjust state during render when src prop changes (React recommended pattern)
  if (src !== prevSrc) {
    setPrevSrc(src);
    setHasError(!isValidSrc);
  }

  const handleError = () => {
    setHasError(true);
  };

  // If using visual in-DOM brand card fallback when image fails
  if ((hasError || !isValidSrc) && useBrandCardFallback) {
    return (
      <div
        className={`relative flex flex-col items-center justify-center overflow-hidden bg-linear-to-br from-[#1E1024] via-[#2A1533] to-[#120716] p-4 text-center select-none ${
          fill ? "absolute inset-0 h-full w-full" : ""
        } ${className}`}
        style={!fill && width && height ? { width, height } : undefined}
      >
        {/* Subtle Ambient Glow */}
        <div className="absolute -top-10 -right-10 h-32 w-32 rounded-full bg-pf-accent/20 blur-2xl" />
        <div className="absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-pf-gold/15 blur-2xl" />

        {/* Branded Logo with soft glow */}
        <div className="relative mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 shadow-md">
          <Image
            src={DEFAULT_FALLBACK_SVG}
            alt="PartyFly"
            width={32}
            height={32}
            className="h-8 w-8 object-contain rounded-full"
          />
        </div>

        {/* Text */}
        <div className="relative z-10 flex flex-col items-center">
          <span className="text-xs font-black tracking-tight text-white sm:text-sm">
            Party<span className="text-rose-400">Fly</span>
          </span>
          <span className="mt-0.5 text-[10px] font-bold uppercase tracking-wider text-pf-gold/90 line-clamp-1">
            {fallbackTitle || alt || "Celebration Setup"}
          </span>
        </div>
      </div>
    );
  }

  const finalSrc = hasError || !isValidSrc ? fallbackSrc : (src || fallbackSrc);

  return (
    <Image
      src={finalSrc}
      alt={alt || "PartyFly setup"}
      fill={fill}
      width={width}
      height={height}
      className={className}
      onError={handleError}
      {...rest}
    />
  );
}

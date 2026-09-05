"use client";

import { useState } from "react";
import Image from "next/image";

interface TestimonialAvatarProps {
  src?: string;
  name: string;
  initials: string;
}

export default function TestimonialAvatar({ src, name, initials }: TestimonialAvatarProps) {
  const [hasError, setHasError] = useState(false);

  if (src && !hasError) {
    return (
      <Image
        src={src}
        alt={name}
        width={40}
        height={40}
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-md sm:h-10 sm:w-10 object-cover"
        loading="lazy"
        onError={() => setHasError(true)}
      />
    );
  }

  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-(--pf-gradient-start) to-(--pf-gradient-end) text-[10px] font-bold text-white shadow-md sm:h-10 sm:w-10 sm:text-xs">
      {initials}
    </div>
  );
}

"use client";

import React from "react";
import Link from "next/link";

interface BookingCTAProps {
  slug: string;
  accentGradient: string;
}

export default function BookingCTA({ slug, accentGradient }: BookingCTAProps) {
  return (
    <Link
      href={`/book/${slug}`}
      className={`flex w-full items-center justify-center gap-2.5
                  rounded-xl bg-linear-to-r ${accentGradient}
                  px-6 py-4 text-sm font-bold text-white
                  shadow-lg shadow-black/20
                  transition-all duration-300
                  hover:brightness-110 hover:shadow-xl
                  active:scale-[0.98] cursor-pointer`}
      style={{ textDecoration: "none" }}
    >
      <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
      Book Now
    </Link>
  );
}

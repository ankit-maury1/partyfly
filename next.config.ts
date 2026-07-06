import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "i.ibb.co",
      },
    ],
    formats: ['image/avif', 'image/webp'],    // Serve modern formats (50-80% smaller)
    minimumCacheTTL: 86400,                    // Cache optimized images for 24 hours
    deviceSizes: [640, 750, 828, 1080, 1200],  // Mobile-first breakpoints
    imageSizes: [16, 32, 48, 64, 96, 128, 256], // For smaller images (icons, avatars)
  },
};

export default nextConfig;

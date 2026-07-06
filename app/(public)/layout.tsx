import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { ThemeProvider, themeInitScript } from "@/components/ui/theme-provider";
import Header from "@/components/ui/header";
import Footer from "@/components/ui/footer";
import WhatsAppFAB from "@/components/ui/whatsapp-icon";
import { getSiteConfig } from "@/lib/data-fetchers";
import AnimatedBackground from "@/components/ui/animated-background";
import { PlatformProvider } from "@/components/ui/capacitor-wrapper";
import BottomNavigationBar from "@/components/ui/bottom-navigation-bar";


const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://partyfly.in"),
  title: {
    default: "PartyFly | Premium Event Decorations in Kolkata",
    template: "%s | PartyFly",
  },
  description:
    "Kolkata's premier event decoration platform. We craft stunning experiences for birthdays, anniversaries, weddings, baby showers, and special moments. Book online!",
  keywords: [
    "event decoration Kolkata",
    "birthday party decoration",
    "wedding decor Kolkata",
    "baby shower decoration",
    "anniversary decoration",
    "PartyFly",
    "party planner Kolkata",
    "balloon decoration",
    "theme party Kolkata",
    "kids birthday decoration",
  ],
  icons: {
    icon: "/favicon.png",
    apple: "/favicon.png",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://partyfly.in",
    siteName: "PartyFly",
    title: "PartyFly | Premium Event Decorations in Kolkata",
    description:
      "Craft unforgettable celebrations with Kolkata's top event decoration service. Birthdays, weddings, anniversaries & more!",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "PartyFly - Premium Event Decorations in Kolkata",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "PartyFly | Premium Event Decorations in Kolkata",
    description:
      "Craft unforgettable celebrations with Kolkata's top event decoration service.",
    images: ["/og-image.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: "https://partyfly.in",
  },
  other: {
    "theme-color": "#d946ef",
  },
};

import Tracker from "@/components/public/tracker";

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const siteConfig = await getSiteConfig();

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "LocalBusiness",
              name: "PartyFly",
              description:
                "Kolkata's premier event decoration platform. Premium decorations for birthdays, anniversaries, weddings, baby showers and more.",
              url: "https://partyfly.in",
              logo: "https://partyfly.in/logo.png",
              image: "https://partyfly.in/og-image.png",
              address: {
                "@type": "PostalAddress",
                addressLocality: "Kolkata",
                addressRegion: "West Bengal",
                postalCode: "700001",
                addressCountry: "IN",
              },
              areaServed: {
                "@type": "City",
                name: "Kolkata",
              },
              priceRange: "₹₹",
              sameAs: [
                "https://instagram.com/partyfly",
                "https://facebook.com/partyfly",
              ],
            }),
          }}
        />
      </head>
      <body className="min-h-full flex flex-col relative z-0">
        <AnimatedBackground />
        <PlatformProvider>
          <ThemeProvider>
            <Suspense fallback={null}>
              <Tracker />
            </Suspense>
            <Header config={siteConfig} />
            <div className="flex-1 pt-16 sm:pt-18 pb-20 md:pb-0">
              {children}
            </div>
            <Footer config={siteConfig} />
            <WhatsAppFAB config={siteConfig} />
            <BottomNavigationBar config={siteConfig} />
          </ThemeProvider>
        </PlatformProvider>
      </body>
    </html>
  );
}

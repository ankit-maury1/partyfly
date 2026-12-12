import type { Metadata } from "next";
import Script from "next/script";
import { Inter } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { ThemeProvider, themeInitScript } from "@/components/ui/theme-provider";
import { UXProvider } from "@/components/ui/ux-provider";
import Header from "@/components/ui/header";
import Footer from "@/components/ui/footer";
import WhatsAppFAB from "@/components/ui/whatsapp-icon";
import BottomNav from "@/components/ui/bottom-nav";
import { getSiteConfig } from "@/lib/data-fetchers";
import { resolveSecureBaseUrl } from "@/lib/secure-url";
import { getPhoneDisplay } from "@/config/site-config";
import AnimatedBackground from "@/components/ui/animated-background";
// import Tracker from "@/components/public/tracker";
import LazyAiChatbot from "@/components/ui/lazy-ai-chatbot";
import OfflineScreen from "@/components/public/offline-screen";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const BASE_URL = resolveSecureBaseUrl(
  process.env.NEXT_PUBLIC_SITE_URL,
  "NEXT_PUBLIC_SITE_URL"
);

// ── Dynamic SEO from admin site-config ──────────────────────
export async function generateMetadata(): Promise<Metadata> {
  const siteConfig = await getSiteConfig();
  const title = siteConfig?.seo?.title || "PartyFly | Premium Event & Party Decorations in Kolkata";
  const description =
    siteConfig?.seo?.description ||
    "Kolkata's premier event decoration platform. We craft stunning experiences for birthdays, anniversaries, weddings, and special party celebrations in Kolkata.";

  return {
    metadataBase: new URL(BASE_URL),
    title,
    description,
    keywords:
      siteConfig?.seo?.keywords ||
      "event decoration Kolkata, birthday party planner Kolkata, PartyFly Kolkata, balloon decor Kolkata, wedding decor Kolkata, kids theme party Kolkata",
    alternates: {
      canonical: BASE_URL,
    },
    openGraph: {
      title,
      description,
      url: BASE_URL,
      siteName: "Partyfly",
      locale: "en_IN",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
    icons: {
      icon: "/favicon.png",
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const siteConfig = await getSiteConfig();

  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": ["LocalBusiness", "EventPlanner"],
    "@id": `${BASE_URL}/#organization`,
    name: "Partyfly",
    url: BASE_URL,
    logo: `${BASE_URL}/favicon.png`,
    description:
      "Kolkata's premier event decoration platform. Crafting unforgettable birthday, anniversary, and theme decorations across Kolkata.",
    priceRange: "₹₹",
    telephone: getPhoneDisplay(siteConfig),
    address: {
      "@type": "PostalAddress",
      streetAddress: siteConfig?.legal?.businessAddress || undefined,
      addressLocality: "Kolkata",
      addressRegion: "West Bengal",
      addressCountry: "IN",
    },
    areaServed: {
      "@type": "AdministrativeArea",
      name: "Kolkata",
    },
  };

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} h-full antialiased`}
    >
      <head>
        <link rel="preconnect" href="https://images.unsplash.com" />
        <link rel="dns-prefetch" href="https://images.unsplash.com" />
        <link rel="preconnect" href="https://i.ibb.co" />
        <link rel="dns-prefetch" href="https://i.ibb.co" />
        <Script id="theme-init" strategy="beforeInteractive">
          {themeInitScript}
        </Script>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(organizationSchema),
          }}
        />
      </head>

      <body className="min-h-full flex flex-col relative z-0">
        <AnimatedBackground />
        <ThemeProvider>
          <UXProvider config={siteConfig}>
            <OfflineScreen />
            <Suspense fallback={null}>
              {/* <Tracker /> */}
            </Suspense>
            <Header config={siteConfig} />
            <div className="flex-1 pt-[calc(3.5rem+env(safe-area-inset-top))] pb-[calc(4.5rem+env(safe-area-inset-bottom))] sm:pt-[calc(4.5rem+env(safe-area-inset-top))] md:pb-0">
              {children}
            </div>
            <Footer config={siteConfig} />
            {/* Desktop WhatsApp FAB — hidden on mobile (bottom nav / mobile dock handles it) */}
            <div className="hidden md:block">
              <WhatsAppFAB config={siteConfig} />
            </div>
            {/* Mobile Bottom Navigation with customized Chat & WhatsApp */}
            <BottomNav config={siteConfig} />
            <LazyAiChatbot />
          </UXProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

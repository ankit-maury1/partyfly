import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Suspense } from "react";
import "./globals.css";
import { ThemeProvider, themeInitScript } from "@/components/ui/theme-provider";
import Header from "@/components/ui/header";
import Footer from "@/components/ui/footer";
import WhatsAppFAB from "@/components/ui/whatsapp-icon";
import BottomNav from "@/components/ui/bottom-nav";
import { getSiteConfig } from "@/lib/data-fetchers";
import AnimatedBackground from "@/components/ui/animated-background";
import Tracker from "@/components/public/tracker";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

// ── Dynamic SEO from admin site-config ──────────────────────
export async function generateMetadata(): Promise<Metadata> {
  const siteConfig = await getSiteConfig();
  return {
    title: siteConfig?.seo?.title || "PartyFly | Premium Event Decorations in Kolkata",
    description:
      siteConfig?.seo?.description ||
      "Kolkata's premier event decoration platform. We craft stunning experiences for birthdays, anniversaries, weddings, and special moments.",
    keywords:
      siteConfig?.seo?.keywords ||
      "event decoration, birthday party, Kolkata events, PartyFly, wedding decor, baby shower",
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

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col relative z-0">
        <AnimatedBackground />
        <ThemeProvider>
          <Suspense fallback={null}>
            <Tracker />
          </Suspense>
          <Header config={siteConfig} />
          <div className="flex-1 pt-16 sm:pt-18 pb-[62px] md:pb-0">
            {children}
          </div>
          <Footer config={siteConfig} />
          {/* Desktop WhatsApp FAB — hidden on mobile (bottom nav handles it) */}
          <div className="hidden md:block">
            <WhatsAppFAB config={siteConfig} />
          </div>
          {/* Mobile Bottom Navigation with WhatsApp above */}
          <BottomNav config={siteConfig} />
        </ThemeProvider>
      </body>
    </html>
  );
}

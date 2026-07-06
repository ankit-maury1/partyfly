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
  title: "PartyFly | Premium Event Decorations in Kolkata",
  description:
    "Kolkata's premier event decoration platform. We craft stunning experiences for birthdays, anniversaries, weddings, and special moments.",
  keywords: "event decoration, birthday party, Kolkata events, PartyFly, wedding decor, baby shower",
  icons: {
    icon: "/favicon.png", 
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
            <BottomNavigationBar />
          </ThemeProvider>
        </PlatformProvider>
      </body>
    </html>
  );
}

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ThemeProvider, themeInitScript } from "@/components/ui/theme-provider";
import Header from "@/components/ui/header";
import Footer from "@/components/ui/footer";
import WhatsAppFAB from "@/components/ui/whatsapp-icon";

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

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="min-h-full flex flex-col">
        <ThemeProvider>
          <Header />
          <div className="flex-1 pt-16 sm:pt-18">
            {children}
          </div>
          <Footer />
          <WhatsAppFAB />
        </ThemeProvider>
      </body>
    </html>
  );
}

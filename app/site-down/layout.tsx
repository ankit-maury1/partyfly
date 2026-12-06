import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Party Fly — Temporarily Unavailable",
  robots: { index: false, follow: false },
};

export default function SiteDownLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          fontFamily:
            'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          background:
            "radial-gradient(circle at top, #2a1026 0%, #120814 55%, #09050b 100%)",
          color: "#f8fafc",
        }}
      >
        {children}
      </body>
    </html>
  );
}

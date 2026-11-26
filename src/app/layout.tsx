import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#F8FAFC",
};

export const metadata: Metadata = {
  title: "Fast N Fresh Cafe POS & KDS",
  description: "Touch-optimized Mobile Handheld Hotel & Restaurant Management System",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Fast N Fresh",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="light overscroll-none">
      <body className="min-h-[100dvh] bg-[#F8FAFC] text-slate-900 antialiased overscroll-none select-none touch-manipulation overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}

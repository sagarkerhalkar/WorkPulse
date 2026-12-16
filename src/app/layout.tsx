import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Command Centre · Next Toppers", template: "%s · Command Centre" },
  description: "Next Toppers Command Centre: task management and accountability for the CEO's Office.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Command Centre", statusBarStyle: "black-translucent" },
  icons: { icon: "/icon-192.png", apple: "/apple-touch-icon.png" },
  robots: { index: false, follow: false }, // internal tool
};

export const viewport: Viewport = { themeColor: "#05060f", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${GeistSans.variable} ${GeistMono.variable}`} style={{ ["--font-sans" as string]: "var(--font-geist-sans)", ["--font-display" as string]: "var(--font-geist-sans)" }}>
      <body className="min-h-[100dvh] font-sans">{children}</body>
    </html>
  );
}

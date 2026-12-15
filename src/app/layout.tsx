import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "WorkPulse · Next Toppers", template: "%s · WorkPulse" },
  description: "Assign, track and review work across your organisation, with automatic daily and weekly updates by email, WhatsApp and Telegram.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`} style={{ ["--font-sans" as string]: "var(--font-geist-sans)", ["--font-display" as string]: "var(--font-geist-sans)" }}>
      <body className="min-h-screen font-sans">{children}</body>
    </html>
  );
}

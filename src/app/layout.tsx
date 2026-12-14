import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { UranaiProvider } from "@/context/UranaiProvider";
import { AppShell } from "@/components/layout/AppShell";
import { withBasePath } from "@/lib/base-path";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Uranai · Celestial Tarot Sanctuary",
    template: "%s · Uranai",
  },
  description:
    "Mobile-first immersive Tarot divination Web App (中文 / English / 日本語) — 78 collector-grade cards, daily oracle, interactive virtual tabletop, physical deck assist, and AI readings.",
  applicationName: "Uranai",
  manifest: withBasePath("/manifest.json"),
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Uranai",
  },
  icons: {
    icon: [
      { url: withBasePath("/icons/icon-192.png"), sizes: "192x192", type: "image/png" },
      { url: withBasePath("/icons/icon-512.png"), sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: withBasePath("/apple-touch-icon.png"), sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#090b14",
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="zh-CN" data-theme="celestial-velvet" data-light="false" suppressHydrationWarning>
      <body className="antialiased selection:bg-[var(--uranai-accent-soft)]">
        <UranaiProvider>
          <AppShell>{children}</AppShell>
        </UranaiProvider>
      </body>
    </html>
  );
}

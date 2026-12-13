import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PulsePlan",
  description: "Умный планер с синхронизацией, целями и геймификацией",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    title: "PulsePlan",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#4F46E5",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}

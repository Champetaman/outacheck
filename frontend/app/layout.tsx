import type { Metadata } from "next";
import localFont from "next/font/local";
import { origin } from "@/lib/routes";
import "./globals.css";
// Preload the same local face, but avoid a late swap moving status controls.
const GeistSans = localFont({
  src: "../node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2",
  weight: "100 900",
  display: "optional",
  preload: true,
  adjustFontFallback: "Arial",
  variable: "--font-geist-sans",
});
export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: {
    default: "outacheck | Service status",
    template: "%s | outacheck",
  },
  description:
    "Check service availability, disruptions, planned maintenance and provider incident history with official sources.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU" className={GeistSans.variable} suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}

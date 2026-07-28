import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

// Root layout wraps every route. In the App Router, this file is required
// and must render <html> and <body> itself.
export const metadata: Metadata = {
  title: "Gear Wizard",
  description: "Catalogue your gear, tag it by activity, and generate packing lists.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Station Atlas — Shibuya, Tokyo & Shinjuku",
  description:
    "Explore Shibuya, Tokyo and Shinjuku in 3D. Find platforms, exits, bus bays and walking connections on PLATEAU and GSI maps.",
};
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}

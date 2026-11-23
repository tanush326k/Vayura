import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VAYURA — Everyday Air Intelligence",
  description: "India-first, scientifically grounded air quality intelligence platform.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 antialiased">{children}</body>
    </html>
  );
}

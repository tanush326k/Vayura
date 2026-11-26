import type { Metadata } from "next";
import { Newsreader, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { GeminiProvider } from "@/components/GeminiProvider";
import GeminiDrawer from "@/components/GeminiDrawer";

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-editorial",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VAYURA — Environmental Intelligence & Atmospheric Learning",
  description:
    "Luxury-grade environmental intelligence combining Copernicus CAMS atmospheric modeling, live weather stability analysis, an Environmental Knowledge Centre, and a Gemini AI environmental advisor.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${newsreader.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-screen bg-[#07120F] text-[#F3EFE6] font-sans antialiased selection:bg-[#7CE0C3] selection:text-[#07120F]">
        <GeminiProvider>
          {children}
          <GeminiDrawer />
        </GeminiProvider>
      </body>
    </html>
  );
}

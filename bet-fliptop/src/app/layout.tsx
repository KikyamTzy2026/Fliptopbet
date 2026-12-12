import type { Metadata, Viewport } from "next";
import { Permanent_Marker, Barlow_Condensed } from "next/font/google";
import "./globals.css";
import Header from "@/components/Header";

export const dynamic = "force-dynamic";

const display = Permanent_Marker({ weight: "400", subsets: ["latin"], variable: "--font-display" });
const body = Barlow_Condensed({ weight: ["400", "500", "600", "700"], subsets: ["latin"], variable: "--font-body" });

export const metadata: Metadata = {
  title: "BET by Mark Balen — FlipTop Battle Predictions",
  description: "Predict the winners of upcoming FlipTop battles with virtual points. No real money.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0c0c0b" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body className="min-h-screen">
        <Header />
        <main className="mx-auto max-w-5xl px-4 pb-16 pt-6">{children}</main>
        <footer className="border-t border-white/10 px-4 py-6 text-center text-sm text-bone/50">
          <p className="font-display text-lg text-flip-yellow">BET <span className="font-body text-sm text-bone/60">by Mark Balen</span></p>
          <p className="mt-1">Virtual points only. No real money, no cash-out. Fan-made and not affiliated with FlipTop.</p>
        </footer>
      </body>
    </html>
  );
}

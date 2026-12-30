import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { DesktopNav } from "@/frontend/components/layout/DesktopNav";
import { StoreFooter } from "@/frontend/components/layout/StoreFooter";
import { AccountSync } from "@/frontend/components/layout/AccountSync";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "Kanza Collection — Busana Muslim, Modest Wear & Parfume",
  description:
    "Belanja koleksi baju muslim terbaru di Kanza Collection: Men Outfit, Women Outfit, Bag, dan Parfume berkualitas dengan pembayaran instan.",
  icons: {
    icon: "/images/kanza-logo-burgundy.png",
    apple: "/images/kanza-logo-burgundy.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={`${plusJakarta.variable} antialiased`}>
      <body className="min-h-dvh bg-[#F5F3EE] text-[#1A2233] font-sans flex flex-col selection:bg-[#24354F] selection:text-white">
        <AccountSync />
        <DesktopNav />
        <main className="flex-1 w-full relative overflow-x-clip">
          {children}
        </main>
        <StoreFooter />
      </body>
    </html>
  );
}

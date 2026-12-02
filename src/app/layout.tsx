import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
});

export const metadata: Metadata = {
  title: "SuraMed-Flow | Simulasi Terpadu Rumah Sakit & PMI Surabaya (SDG 3)",
  description:
    "Platform web full-stack simulasi layanan Rumah Sakit (IGD, ICU, Farmasi) dan distribusi darah PMI Kota Surabaya berbasis 6 Struktur Data Wajib.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={plusJakarta.variable}>
      <body className="antialiased selection:bg-cyan-100 selection:text-cyan-900">
        {children}
      </body>
    </html>
  );
}

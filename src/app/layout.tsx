import type { Metadata } from "next";
import "./globals.css";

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
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased selection:bg-cyan-100 selection:text-cyan-900">
        {children}
      </body>
    </html>
  );
}

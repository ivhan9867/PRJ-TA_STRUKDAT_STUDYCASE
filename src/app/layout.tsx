import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SuraMed | Layanan Terpadu Rumah Sakit & UDD PMI Kota Surabaya",
  description:
    "Platform layanan terpadu untuk memantau ketersediaan IGD, bed ICU di 13 rumah sakit rujukan, serta stok dan distribusi darah UDD PMI Kota Surabaya.",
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

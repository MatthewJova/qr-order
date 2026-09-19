import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Virgin Cake & Bakery — QR Table Order",
  description:
    "Pesan langsung dari meja tanpa login. Scan QR, pilih roti & jajan pasar favorit, bayar via QRIS atau di kasir.",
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
    <html lang="id">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}

import "./globals.css";

export const metadata = {
  title: {
    default: "Niagaku — Caption promosi untuk UMKM",
    template: "%s · Niagaku",
  },
  description:
    "Isi data jualanmu, dapatkan 3 caption promosi siap tempel untuk Instagram, WhatsApp, dan TikTok. Gratis 3 generate, paket UMKM Rp15.000 untuk 30 generate.",
  keywords: [
    "caption promosi",
    "caption UMKM",
    "generator caption",
    "caption jualan",
    "Niagaku",
  ],
  authors: [{ name: "Niagaku" }],
  openGraph: {
    title: "Niagaku — Caption promosi untuk UMKM",
    description:
      "3 caption siap tempel sekali generate. Dibuat untuk UMKM Indonesia.",
    type: "website",
    locale: "id_ID",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#eef3ff",
};

export default function RootLayout({ children }) {
  return (
    <html lang="id" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}

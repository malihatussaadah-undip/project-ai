export default function robots() {
  const base =
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "http://localhost:3000";

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard", "/pembayaran", "/transaksi", "/masuk", "/daftar"],
    },
    sitemap: `${base}/sitemap.xml`,
  };
}

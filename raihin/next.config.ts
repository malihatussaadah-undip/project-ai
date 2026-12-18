import { networkInterfaces } from "node:os";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Supaya HP di Wi-Fi yang sama bisa membuka web saat `npm run dev` (untuk memindai QRIS simulasi).
  allowedDevOrigins: Object.values(networkInterfaces())
    .flatMap((daftar) => daftar ?? [])
    .filter((a) => a.family === "IPv4" && !a.internal)
    .map((a) => a.address),
};

export default nextConfig;

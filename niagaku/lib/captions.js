export const GAYA_BAHASA = ["Santai", "Formal", "Heboh"];

export const CONTOH_INPUT = {
  nama: "Keripik Tempe Bu Sri",
  harga: "12000",
  unggul: "Renyah tiap gigitan, tanpa pengawet, dibuat fresh setiap hari",
  target: "anak kos dan pekerja kantoran",
  gaya: "Santai",
};

/**
 * Contoh hasil untuk landing page.
 *
 * Sengaja berupa teks statis supaya halaman marketing tidak memanggil Gemini
 * dan tidak membutuhkan API key. Caption asli di dashboard dibuat oleh Gemini
 * lewat route handler di app/api/generate/route.js.
 */
export const CONTOH_CAPTIONS = [
  {
    id: "instagram",
    platform: "Instagram",
    icon: "instagram",
    text: "Halo, kak! 👋\nKeripik Tempe Bu Sri sudah ready lagi, nih! ✨\n\n✅ Renyah tiap gigitan\n✅ Tanpa pengawet\n✅ Dibuat fresh setiap hari\n\nCocok banget buat anak kos dan pekerja kantoran.\nHarga cuma Rp 12.000.\n\nMau pesan? Balas chat ini aja, ya. 😊\n#umkmindonesia #jualanonline #KeripikTempeBuSri",
  },
  {
    id: "whatsapp",
    platform: "WhatsApp",
    icon: "whatsapp",
    text: "Halo, kak! 👋\nReady Keripik Tempe Bu Sri, harga Rp 12.000.\n\nKenapa harus coba?\n✅ Renyah tiap gigitan\n✅ Tanpa pengawet\n✅ Dibuat fresh setiap hari\n\nCocok banget buat anak kos dan pekerja kantoran.\n\nMau pesan? Balas chat ini aja, ya. 😊",
  },
  {
    id: "tiktok",
    platform: "TikTok",
    icon: "tiktok",
    text: "Keripik Tempe Bu Sri cuma Rp 12.000? Renyah tiap gigitan! 👀\nCocok banget buat anak kos dan pekerja kantoran.\nYuk, checkout sekarang!\n#fyp #umkm #KeripikTempeBuSri",
  },
];

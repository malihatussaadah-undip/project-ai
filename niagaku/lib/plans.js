export const CAPTIONS_PER_GENERATE = 3;

export const PLANS = {
  free: {
    id: "free",
    name: "Gratis",
    price: 0,
    quota: 3,
    tagline: "Buat caption pertamamu tanpa biaya.",
    features: [
      "3 kali generate",
      "3 caption setiap generate (total 9 caption)",
      "Gaya bahasa Santai, Formal, dan Heboh",
      "Salin caption sekali klik",
      "Riwayat caption tersimpan",
    ],
    cta: "Mulai gratis",
    highlight: false,
  },
  umkm: {
    id: "umkm",
    name: "Paket UMKM",
    price: 15000,
    quota: 30,
    tagline: "Untuk jualan yang rutin promosi tiap hari.",
    features: [
      "30 kali generate",
      "3 caption setiap generate (total 90 caption)",
      "Semua gaya bahasa",
      "Salin caption sekali klik",
      "Riwayat caption tersimpan",
      "Sekali bayar, bukan langganan",
    ],
    cta: "Beli paket UMKM",
    highlight: true,
  },
};

export function getPlan(id) {
  return PLANS[id] || PLANS.free;
}

export function formatRupiah(value) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
  }).format(value);
}

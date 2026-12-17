export const daftarFaq = [
  {
    tanya: "Apakah saya perlu kartu kredit untuk mencoba?",
    jawab:
      "Tidak. Paket gratis bisa langsung dipakai setelah daftar, tanpa kartu kredit dan tanpa biaya tersembunyi.",
  },
  {
    tanya: "Satu kali generate dapat berapa caption?",
    jawab:
      "Setiap sekali generate kamu mendapat tiga caption sekaligus: versi Instagram, WhatsApp, dan TikTok. Ketiganya dibuat dari data produk yang sama.",
  },
  {
    tanya: "Berapa caption yang saya dapat dari paket gratis?",
    jawab:
      "Paket gratis berisi 3 kali generate. Karena setiap generate menghasilkan 3 caption, totalnya ada 9 caption yang bisa kamu pakai.",
  },
  {
    tanya: "Apakah paket UMKM itu langganan bulanan?",
    jawab:
      "Bukan. Paket UMKM Rp15.000 adalah sekali bayar untuk 30 kali generate (90 caption). Tidak ada tagihan berulang otomatis.",
  },
  {
    tanya: "Apakah caption bisa saya edit?",
    jawab:
      "Bisa. Semua caption bisa disalin dengan sekali klik, lalu diedit bebas sesuai gaya tokomu sebelum diposting.",
  },
  {
    tanya: "Di mana data saya disimpan?",
    jawab:
      "Akun, kuota, riwayat, dan transaksi disimpan di database Supabase. Kata sandi dikelola Supabase Auth. Kuota dan transaksi hanya dapat diubah lewat server, bukan dari browser. Pembayaran QRIS diproses oleh Midtrans Snap.",
  },
];

export default function FaqList({ items = daftarFaq }) {
  return (
    <div className="faq-list">
      {items.map((item, index) => (
        <details className="faq-item" key={item.tanya} open={index === 0}>
          <summary>
            <span>{item.tanya}</span>
            <span className="faq-icon" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 5v14M5 12h14"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
          </summary>
          <p>{item.jawab}</p>
        </details>
      ))}
    </div>
  );
}

import Link from "next/link";
import PricingCards from "@/components/PricingCards";
import FaqList from "@/components/FaqList";
import { Icon } from "@/components/Icons";

export const metadata = {
  title: "Harga",
  description:
    "Paket Niagaku: Gratis 3 kali generate, atau Paket UMKM Rp15.000 untuk 30 kali generate. Setiap generate menghasilkan 3 caption.",
};

const faqHarga = [
  {
    tanya: "Apakah paket UMKM berulang otomatis?",
    jawab:
      "Tidak. Paket UMKM adalah pembelian sekali bayar. Kuota 30 generate ditambahkan ke akunmu dan dipakai sampai habis.",
  },
  {
    tanya: "Bagaimana kalau kuota gratis saya habis?",
    jawab:
      "Kamu tetap bisa masuk dan membaca riwayat. Untuk membuat caption baru, beli Paket UMKM Rp15.000. Kuota baru langsung ditambahkan setelah pembayaran dikonfirmasi.",
  },
  {
    tanya: "Apakah bisa membeli paket lebih dari sekali?",
    jawab:
      "Bisa. Setiap pembelian menambah 30 generate ke sisa kuota yang ada. Tidak ada batas jumlah pembelian.",
  },
  {
    tanya: "Metode pembayaran apa saja yang tersedia?",
    jawab:
      "Pembayaran menggunakan QRIS lewat Midtrans Snap. Pada mode sandbox, pembayaran diuji dengan simulator Midtrans dan tidak menagih uang sungguhan.",
  },
];

const langkahBayar = [
  {
    nomor: "01",
    judul: "Pilih paket",
    teks: "Klik Beli paket UMKM. Kamu akan diarahkan ke halaman pembayaran.",
  },
  {
    nomor: "02",
    judul: "Pilih metode & bayar",
    teks: "Jendela Midtrans Snap terbuka. Pindai kode QRIS dengan e-wallet atau m-banking.",
  },
  {
    nomor: "03",
    judul: "Kuota masuk",
    teks: "Setelah pembayaran dikonfirmasi, 30 generate langsung ditambahkan ke akunmu.",
  },
];

export default function HargaPage() {
  return (
    <>
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Harga</span>
          <h1>Bayar sekali, pakai sesuai kebutuhan.</h1>
          <p>
            Mulai gratis dengan 3 generate. Saat jualan makin rutin, Paket UMKM
            Rp15.000 memberi 30 generate tambahan. Setiap generate selalu
            berisi 3 caption.
          </p>
        </div>
      </section>

      <section className="section section--tanpa-atas">
        <div className="container">
          <h2 className="sr-only">Pilih paket Niagaku</h2>
          <PricingCards sumber="harga" />

          <p className="pricing-note">
            <Icon name="shield" size={16} />
            Tidak ada biaya tersembunyi. Tidak ada langganan otomatis.
          </p>
        </div>
      </section>

      <section className="section section--soft">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Perbandingan</span>
            <h2>Bedanya cuma kuota.</h2>
            <p>
              Semua fitur inti tersedia di kedua paket. Paket UMKM hanya
              menambah jumlah generate.
            </p>
          </div>

          <div className="table-wrap">
            <table className="compare-table">
              <thead>
                <tr>
                  <th scope="col">Yang kamu dapat</th>
                  <th scope="col">Gratis</th>
                  <th scope="col" className="kolom-umkm">
                    Paket UMKM
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Kuota generate</td>
                  <td>3×</td>
                  <td className="kolom-umkm">
                    <strong>30×</strong>
                  </td>
                </tr>
                <tr>
                  <td>Caption per generate</td>
                  <td>3</td>
                  <td className="kolom-umkm">3</td>
                </tr>
                <tr>
                  <td>Total caption</td>
                  <td>9</td>
                  <td className="kolom-umkm">
                    <strong>90</strong>
                  </td>
                </tr>
                <tr>
                  <td>Gaya bahasa</td>
                  <td>3 gaya</td>
                  <td className="kolom-umkm">3 gaya</td>
                </tr>
                <tr>
                  <td>Riwayat caption</td>
                  <td>
                    <Icon name="check" size={17} />
                  </td>
                  <td className="kolom-umkm">
                    <Icon name="check" size={17} />
                  </td>
                </tr>
                <tr>
                  <td>Salin sekali klik</td>
                  <td>
                    <Icon name="check" size={17} />
                  </td>
                  <td className="kolom-umkm">
                    <Icon name="check" size={17} />
                  </td>
                </tr>
                <tr>
                  <td>Harga</td>
                  <td>Rp0</td>
                  <td className="kolom-umkm">
                    <strong>Rp15.000</strong> sekali bayar
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Pembayaran</span>
            <h2>Dari pilih paket sampai kuota masuk.</h2>
          </div>
          <div className="steps">
            {langkahBayar.map((item) => (
              <article className="step" key={item.nomor}>
                <span className="step-num" aria-hidden="true">
                  {item.nomor}
                </span>
                <span className="step-icon">
                  <Icon
                    name={item.nomor === "01" ? "wallet" : item.nomor === "02" ? "qr" : "bolt"}
                    size={21}
                  />
                </span>
                <h3>{item.judul}</h3>
                <p>{item.teks}</p>
              </article>
            ))}
          </div>
          <p className="pricing-note">
            <Icon name="shield" size={16} />
            Pembayaran QRIS diproses oleh Midtrans Sandbox. Kuota ditambahkan
            otomatis setelah notifikasi pembayaran sukses diverifikasi server.
          </p>
        </div>
      </section>

      <section className="section section--soft">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">FAQ harga</span>
            <h2>Masih ada pertanyaan?</h2>
          </div>
          <FaqList items={faqHarga} />
        </div>
      </section>

      <section className="section section--cta">
        <div className="container">
          <div className="cta-band">
            <div>
              <span className="cta-kicker">Siap mulai?</span>
              <h2>Pakai 3 generate gratis dulu.</h2>
              <p>Kalau cocok, top up paket UMKM kapan pun dari dashboard.</p>
            </div>
            <div className="cta-actions">
              <Link href="/daftar" className="btn btn--yellow btn--lg">
                Daftar gratis
                <Icon name="arrow-right" size={19} />
              </Link>
              <Link
                href="/pembayaran?paket=umkm"
                className="btn btn--ghost-light btn--lg"
              >
                Beli paket UMKM
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

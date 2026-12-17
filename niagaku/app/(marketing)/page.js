import Link from "next/link";
import ExampleCaptions from "@/components/ExampleCaptions";
import PricingCards from "@/components/PricingCards";
import FaqList from "@/components/FaqList";
import { Icon } from "@/components/Icons";

const masalah = [
  "Buka HP, mikir kata, edit, ulang lagi. Waktu habis hanya untuk satu caption.",
  "Caption terasa itu-itu saja, padahal produknya sebenarnya menarik.",
  "Satu caption dipakai untuk semua platform, padahal gaya tiap kanal berbeda.",
];

const solusi = [
  "Isi data jualan sekali, langsung dapat tiga caption siap pakai.",
  "Versi khusus Instagram, WhatsApp, dan TikTok dalam satu kali generate.",
  "Salin, edit seperlunya, tempel. Sisa kuota selalu terlihat.",
];

const langkah = [
  {
    nomor: "01",
    ikon: "edit",
    judul: "Isi data jualan",
    teks: "Nama produk, harga, keunggulan, target pembeli, dan gaya bahasa. Tidak perlu jago menulis.",
  },
  {
    nomor: "02",
    ikon: "sparkles",
    judul: "Tekan buat caption",
    teks: "Satu kuota generate menghasilkan tiga caption sekaligus untuk tiga platform.",
  },
  {
    nomor: "03",
    ikon: "copy",
    judul: "Salin & posting",
    teks: "Pilih caption yang paling pas, salin sekali klik, edit bila perlu, lalu posting.",
  },
];

const fitur = [
  {
    ikon: "sparkles",
    judul: "3 caption sekali generate",
    teks: "Satu klik langsung menghasilkan versi Instagram, WhatsApp, dan TikTok. Tidak perlu mengulang form.",
  },
  {
    ikon: "edit",
    judul: "Tiga gaya bahasa",
    teks: "Pilih Santai, Formal, atau Heboh sesuai karakter toko dan audiensmu.",
  },
  {
    ikon: "copy",
    judul: "Salin sekali klik",
    teks: "Tidak perlu blok teks manual. Tombol salin bekerja di HP maupun desktop.",
  },
  {
    ikon: "history",
    judul: "Riwayat tersimpan",
    teks: "Caption lama bisa dibuka dan disalin lagi kapan saja dari dashboard.",
  },
  {
    ikon: "bolt",
    judul: "Kuota transparan",
    teks: "Sisa kuota terlihat jelas di header dan dashboard. Tidak ada kejutan.",
  },
  {
    ikon: "phone",
    judul: "Rapi di HP",
    teks: "Form, hasil, dan riwayat dirancang nyaman dipakai dari layar kecil.",
  },
];

const faqLanding = [
  {
    tanya: "Apa itu Niagaku?",
    jawab:
      "Niagaku adalah alat bantu membuat caption promosi untuk UMKM. Kamu mengisi data produk, lalu mendapat tiga caption siap tempel untuk Instagram, WhatsApp, dan TikTok.",
  },
  {
    tanya: "Apakah ada biaya untuk mulai?",
    jawab:
      "Tidak. Paket gratis memberi 3 kali generate, dan setiap generate menghasilkan 3 caption. Tidak perlu kartu kredit.",
  },
  {
    tanya: "Berapa harga paket UMKM?",
    jawab:
      "Rp15.000 sekali bayar untuk 30 kali generate. Dengan 3 caption per generate, totalnya 90 caption. Bukan langganan bulanan.",
  },
  {
    tanya: "Apakah captionnya bisa diedit?",
    jawab:
      "Bisa. Semua caption bisa disalin lalu diedit bebas. Kamu tetap punya kendali penuh atas kata-kata yang diposting.",
  },
  {
    tanya: "Apakah ini memakai testimoni atau klaim palsu?",
    jawab:
      "Tidak. Kami tidak menampilkan testimoni karangan. Contoh caption di halaman ini dibuat dari data produk contoh agar kamu bisa menilai hasilnya sendiri.",
  },
  {
    tanya: "Apakah data saya aman?",
    jawab:
      "Data akun, kuota, riwayat, dan transaksi tersimpan di database Supabase. Kata sandi dikelola Supabase Auth, dan kuota/transaksi hanya bisa diubah lewat server. Pembayaran QRIS diproses oleh Midtrans Snap.",
  },
];

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="badge">
              <span className="dot" aria-hidden="true" />
              Dibuat untuk UMKM Indonesia
            </span>

            <h1>
              Caption jualan siap tempel,{" "}
              <span className="highlight">3 versi sekali buat.</span>
            </h1>

            <p className="hero-sub">
              Isi nama produk, harga, dan keunggulannya. Niagaku menyiapkan
              caption Instagram, WhatsApp, dan TikTok yang tinggal kamu salin.
            </p>

            <div className="hero-actions">
              <Link href="/daftar" className="btn btn--primary btn--lg">
                Coba gratis, 3 generate
                <Icon name="arrow-right" size={19} />
              </Link>
              <Link href="/#contoh" className="btn btn--secondary btn--lg">
                Lihat contoh hasil
              </Link>
            </div>

            <ul className="hero-points">
              <li>
                <Icon name="check" size={17} /> Tanpa kartu kredit
              </li>
              <li>
                <Icon name="check" size={17} /> 3 caption tiap generate
              </li>
              <li>
                <Icon name="check" size={17} /> Bisa dari HP
              </li>
            </ul>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="blob blob--satu" />
            <div className="blob blob--dua" />

            <div className="preview-window">
              <div className="preview-bar">
                <span className="preview-dots">
                  <span />
                  <span />
                  <span />
                </span>
                <span className="preview-url">niagaku.app/dashboard</span>
              </div>
              <div className="preview-body">
                <div className="preview-top">
                  <div>
                    <span className="preview-kicker">Hasil caption</span>
                    <strong>Keripik Tempe Bu Sri</strong>
                  </div>
                  <span className="chip">3 caption</span>
                </div>

                <div className="preview-caption">
                  <div className="preview-caption-head">
                    <span className="preview-platform">
                      <Icon name="instagram" size={14} />
                      Instagram
                    </span>
                    <span className="preview-copy">Salin</span>
                  </div>
                  <p>
                    Halo, kak! 👋
                    <br />
                    Keripik Tempe Bu Sri sudah ready lagi, nih! ✨
                    <br />
                    <br />
                    ✅ Renyah tiap gigitan
                    <br />
                    ✅ Tanpa pengawet
                    <br />
                    <br />
                    Harga cuma <strong>Rp12.000</strong>.
                    <br />
                    Cocok banget buat anak kos. 😊
                  </p>
                </div>

                <div className="preview-mini-row">
                  <span className="preview-mini is-wa">
                    <Icon name="whatsapp" size={14} /> WhatsApp
                  </span>
                  <span className="preview-mini is-tt">
                    <Icon name="tiktok" size={14} /> TikTok
                  </span>
                  <span className="preview-mini is-done">
                    <Icon name="check" size={13} /> Siap
                  </span>
                </div>
              </div>
            </div>

            <div className="float-card float-quota">
              <span>Sisa kuota</span>
              <strong>3×</strong>
              <small>generate</small>
            </div>

            <div className="float-card float-caption">
              <span className="float-caption-icon">
                <Icon name="check" size={17} />
              </span>
              <div>
                <strong>3 caption</strong>
                <small>IG · WA · TikTok</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="masalah">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Masalah &amp; solusi</span>
            <h2>Jualan sudah jalan. Caption masih makan waktu?</h2>
            <p>
              Niagaku bukan pengganti kreativitasmu. Ini alat bantu supaya kamu
              tidak mulai dari halaman kosong setiap kali mau promosi.
            </p>
          </div>

          <div className="split-grid">
            <article className="panel panel--masalah">
              <span className="panel-icon panel-icon--merah">
                <Icon name="x" size={22} />
              </span>
              <h3>Kalau bikin caption manual</h3>
              <ul className="list-cross">
                {masalah.map((item) => (
                  <li key={item}>
                    <Icon name="x" size={17} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>

            <article className="panel panel--solusi">
              <span className="panel-icon panel-icon--kuning">
                <Icon name="sparkles" size={22} />
              </span>
              <h3>Dengan Niagaku</h3>
              <ul className="list-check">
                {solusi.map((item) => (
                  <li key={item}>
                    <Icon name="check" size={17} />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </article>
          </div>
        </div>
      </section>

      <section className="section section--soft" id="cara-kerja">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Cara kerja</span>
            <h2>Tiga langkah, caption siap dipakai.</h2>
            <p>
              Tidak ada setup rumit. Kamu hanya perlu tahu produk yang mau
              dijual.
            </p>
          </div>

          <div className="steps">
            {langkah.map((item) => (
              <article className="step" key={item.nomor}>
                <span className="step-num" aria-hidden="true">
                  {item.nomor}
                </span>
                <span className="step-icon">
                  <Icon name={item.ikon} size={21} />
                </span>
                <h3>{item.judul}</h3>
                <p>{item.teks}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="contoh">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Contoh hasil</span>
            <h2>Lihat sendiri bentuk captionnya.</h2>
            <p>
              Ini hasil dari data produk contoh. Tanpa testimoni karangan — kamu
              bisa membaca dan menilai captionnya langsung.
            </p>
          </div>
          <ExampleCaptions />
        </div>
      </section>

      <section className="section section--soft" id="fitur">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Fitur</span>
            <h2>Yang kamu dapat di setiap generate.</h2>
            <p>
              Fokus pada hal yang benar-benar dipakai saat jualan, bukan fitur
              yang membingungkan.
            </p>
          </div>

          <div className="feature-grid">
            {fitur.map((item) => (
              <article className="feature-card" key={item.judul}>
                <span className="feature-icon">
                  <Icon name={item.ikon} size={20} />
                </span>
                <h3>{item.judul}</h3>
                <p>{item.teks}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="harga">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Harga</span>
            <h2>Sederhana, jelas, sekali bayar.</h2>
            <p>
              Mulai gratis untuk mencoba. Kalau cocok, paket UMKM memberi 30
              kali generate tanpa tagihan bulanan.
            </p>
          </div>

          <PricingCards sumber="landing" />

          <p className="pricing-note">
            <Icon name="shield" size={16} />
            Satu kali generate selalu menghasilkan 3 caption. Harga tidak
            berubah diam-diam.
          </p>
        </div>
      </section>

      <section className="section section--soft" id="faq">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">FAQ</span>
            <h2>Pertanyaan yang sering muncul.</h2>
            <p>Belum ketemu jawabannya? Buka halaman harga untuk detail paket.</p>
          </div>
          <FaqList items={faqLanding} />
        </div>
      </section>

      <section className="section section--cta">
        <div className="container">
          <div className="cta-band">
            <div>
              <span className="cta-kicker">Mulai dari gratis</span>
              <h2>Siap membuat caption pertamamu?</h2>
              <p>
                3 generate gratis sudah cukup untuk mencoba. Tanpa kartu kredit.
              </p>
            </div>
            <div className="cta-actions">
              <Link href="/daftar" className="btn btn--yellow btn--lg">
                Coba gratis sekarang
                <Icon name="arrow-right" size={19} />
              </Link>
              <Link href="/harga" className="btn btn--ghost-light btn--lg">
                Lihat harga
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

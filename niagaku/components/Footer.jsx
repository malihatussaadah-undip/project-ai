import Link from "next/link";
import Logo from "./Logo";

export default function Footer() {
  const tahun = new Date().getFullYear();

  return (
    <footer className="site-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <Logo />
          <p>
            Alat bantu membuat caption promosi untuk UMKM Indonesia. Isi data
            jualan, dapatkan tiga caption siap tempel.
          </p>
          <span className="footer-badge">
            <span className="dot" aria-hidden="true" />
            Akun aman · data tersimpan di server
          </span>
        </div>

        <div className="footer-col">
          <h3>Produk</h3>
          <Link href="/#fitur">Fitur</Link>
          <Link href="/#contoh">Contoh caption</Link>
          <Link href="/harga">Harga</Link>
          <Link href="/dashboard">Dashboard</Link>
        </div>

        <div className="footer-col">
          <h3>Akun</h3>
          <Link href="/masuk">Masuk</Link>
          <Link href="/daftar">Daftar gratis</Link>
          <Link href="/transaksi">Status transaksi</Link>
          <Link href="/#faq">Bantuan</Link>
        </div>

        <div className="footer-col">
          <h3>Paket</h3>
          <p className="footer-small">Gratis · 3 generate</p>
          <p className="footer-small">UMKM · Rp15.000 / 30 generate</p>
          <p className="footer-small">1 generate = 3 caption</p>
        </div>
      </div>

      <div className="container footer-bottom">
        <p>© {tahun} Niagaku. Dibuat untuk UMKM Indonesia.</p>
        <p>Tanpa testimoni palsu. Fokus pada hasil yang bisa kamu coba.</p>
      </div>
    </footer>
  );
}

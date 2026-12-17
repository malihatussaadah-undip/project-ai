import Link from "next/link";
import Logo from "@/components/Logo";
import { Icon } from "@/components/Icons";

export default function NotFound() {
  return (
    <main className="notfound">
      <Logo />
      <span className="eyebrow">404</span>
      <h1>Halaman ini tidak ada.</h1>
      <p>
        Mungkin tautannya salah atau halaman sudah dipindahkan. Kamu bisa
        kembali ke beranda atau membuka dashboard.
      </p>
      <div className="gate-actions">
        <Link href="/" className="btn btn--primary">
          Kembali ke beranda
          <Icon name="arrow-right" size={18} />
        </Link>
        <Link href="/dashboard" className="btn btn--secondary">
          Buka dashboard
        </Link>
      </div>
    </main>
  );
}

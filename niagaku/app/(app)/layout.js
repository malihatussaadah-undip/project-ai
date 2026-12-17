import Link from "next/link";
import AppHeader from "@/components/AppHeader";

export default function AppLayout({ children }) {
  return (
    <div className="app-shell">
      <AppHeader />
      <main className="app-main">{children}</main>
      <footer className="app-footer">
        <div className="container app-footer-inner">
          <p>
            © {new Date().getFullYear()} Niagaku · Alat bantu caption untuk UMKM
          </p>
          <p>
            <Link href="/#faq">FAQ</Link>
            <span aria-hidden="true">·</span>
            <Link href="/harga">Harga</Link>
            <span aria-hidden="true">·</span>
            <span>Akun aman · Supabase</span>
          </p>
        </div>
      </footer>
    </div>
  );
}

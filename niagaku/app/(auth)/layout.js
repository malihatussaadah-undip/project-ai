import Link from "next/link";
import Logo from "@/components/Logo";

export default function AuthLayout({ children }) {
  return (
    <div className="auth-layout">
      <header className="auth-top">
        <Logo />
        <Link href="/" className="back-link">
          <span aria-hidden="true">←</span>
          Kembali ke beranda
        </Link>
      </header>
      <main className="auth-main">{children}</main>
      <p className="auth-foot">
        © {new Date().getFullYear()} Niagaku · Akun aman, data tersimpan di
        server
      </p>
    </div>
  );
}

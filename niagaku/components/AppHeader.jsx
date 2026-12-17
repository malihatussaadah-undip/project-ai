"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "./Logo";
import { Icon } from "./Icons";
import { useNiagaku } from "@/lib/use-niagaku";
import { inisial } from "@/lib/format";

const tautan = [
  { href: "/dashboard", label: "Dashboard", cocok: ["/dashboard"] },
  { href: "/transaksi", label: "Transaksi", cocok: ["/transaksi"] },
  { href: "/harga", label: "Harga", cocok: ["/harga"] },
];

export default function AppHeader() {
  const { user, state, ready } = useNiagaku();
  const pathname = usePathname();

  async function logout() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } finally {
      window.location.assign("/");
    }
  }

  return (
    <header className="app-header">
      <div className="container app-header-inner">
        <Logo href={user ? "/dashboard" : "/"} />

        <nav className="app-nav" aria-label="Navigasi aplikasi">
          {tautan.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`app-nav-link${
                item.cocok.some((awal) => pathname.startsWith(awal))
                  ? " is-active"
                  : ""
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="app-header-actions">
          {ready && user ? (
            <>
              <Link
                href={state.quota > 0 ? "/dashboard" : "/pembayaran?paket=umkm"}
                className={`quota-pill${state.quota === 0 ? " quota-pill--habis" : ""}`}
                title="Sisa kuota generate"
              >
                <Icon name="bolt" size={15} />
                Sisa {state.quota} generate
              </Link>

              <div className="user-chip">
                <span className="avatar" aria-hidden="true">
                  {inisial(user.nama)}
                </span>
                <span className="user-chip-name">{user.nama}</span>
              </div>

              <button
                type="button"
                className="icon-button"
                onClick={logout}
                title="Keluar"
                aria-label="Keluar dari akun"
              >
                <Icon name="logout" size={19} />
              </button>
            </>
          ) : (
            <>
              <Link href="/masuk" className="nav-link">
                Masuk
              </Link>
              <Link href="/daftar" className="btn btn--primary btn--sm">
                Daftar
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

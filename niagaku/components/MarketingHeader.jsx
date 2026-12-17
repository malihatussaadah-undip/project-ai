"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "./Logo";
import { Icon } from "./Icons";
import { useNiagaku } from "@/lib/use-niagaku";

const menu = [
  { href: "/#fitur", label: "Fitur" },
  { href: "/#cara-kerja", label: "Cara kerja" },
  { href: "/#contoh", label: "Contoh hasil" },
  { href: "/harga", label: "Harga" },
  { href: "/#faq", label: "FAQ" },
];

export default function MarketingHeader() {
  const [buka, setBuka] = useState(false);
  const pathname = usePathname();
  const { user, ready } = useNiagaku();

  useEffect(() => {
    setBuka(false);
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = buka ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [buka]);

  return (
    <header className="site-header">
      <div className="container header-inner">
        <Logo />

        <nav className="nav-desktop" aria-label="Navigasi utama">
          {menu.map((item) => (
            <Link key={item.href} href={item.href} className="nav-link">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="header-actions">
          {ready && user ? (
            <Link href="/dashboard" className="btn btn--primary btn--sm">
              <Icon name="grid" size={16} />
              Dashboard
            </Link>
          ) : (
            <>
              <Link href="/masuk" className="nav-link nav-link--masuk">
                Masuk
              </Link>
              <Link href="/daftar" className="btn btn--primary btn--sm">
                Coba gratis
              </Link>
            </>
          )}

          <button
            type="button"
            className="menu-button"
            aria-expanded={buka}
            aria-controls="menu-seluler"
            aria-label={buka ? "Tutup menu" : "Buka menu"}
            onClick={() => setBuka((nilai) => !nilai)}
          >
            <Icon name={buka ? "x" : "menu"} size={22} />
          </button>
        </div>
      </div>

      {buka && (
        <div className="mobile-menu" id="menu-seluler">
          <nav aria-label="Navigasi seluler">
            {menu.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="mobile-link"
                onClick={() => setBuka(false)}
              >
                {item.label}
                <Icon name="arrow-right" size={18} />
              </Link>
            ))}
          </nav>
          <div className="mobile-menu-actions">
            {ready && user ? (
              <Link
                href="/dashboard"
                className="btn btn--primary btn--block"
                onClick={() => setBuka(false)}
              >
                Buka dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/masuk"
                  className="btn btn--secondary btn--block"
                  onClick={() => setBuka(false)}
                >
                  Masuk
                </Link>
                <Link
                  href="/daftar"
                  className="btn btn--primary btn--block"
                  onClick={() => setBuka(false)}
                >
                  Coba gratis
                </Link>
              </>
            )}
          </div>
          <p className="mobile-menu-note">
            3 generate gratis · 3 caption setiap generate
          </p>
        </div>
      )}
    </header>
  );
}

import Link from "next/link";

export default function Logo({ href = "/", ringkas = false, terang = false }) {
  return (
    <Link
      href={href}
      className={`brand${terang ? " brand--terang" : ""}`}
      aria-label="Niagaku — beranda"
    >
      <span className="brand-mark" aria-hidden="true">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <path
            d="M7 17V7l10 10V7"
            stroke="white"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="18.6" cy="5.4" r="1.9" fill="#ffd23f" />
        </svg>
      </span>
      {!ringkas && <span className="brand-name">Niagaku</span>}
    </Link>
  );
}

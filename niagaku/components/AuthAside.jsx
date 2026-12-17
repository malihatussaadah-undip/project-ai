import { Icon } from "./Icons";

const poin = [
  "3 caption siap tempel dalam sekali generate",
  "Versi Instagram, WhatsApp, dan TikTok",
  "Sisa kuota dan riwayat di satu dashboard",
  "Mulai gratis tanpa kartu kredit",
];

export default function AuthAside({ mode = "masuk" }) {
  return (
    <aside className="auth-aside">
      <span className="auth-aside-badge">
        <span className="dot" aria-hidden="true" />
        Niagaku untuk UMKM
      </span>

      <h2>
        {mode === "masuk"
          ? "Lanjutkan caption yang tertunda."
          : "Caption rapi, jualan lebih konsisten."}
      </h2>

      <p className="auth-aside-sub">
        {mode === "masuk"
          ? "Semua hasil generate dan sisa kuotamu menunggu di dashboard."
          : "Isi data jualan sekali, dapatkan tiga caption yang tinggal disalin ke media sosial."}
      </p>

      <ul className="auth-benefits">
        {poin.map((item) => (
          <li key={item}>
            <span className="auth-check">
              <Icon name="check" size={14} />
            </span>
            {item}
          </li>
        ))}
      </ul>

      <div className="auth-prinsip">
        <Icon name="shield" size={18} />
        <p>
          <strong>Akun aman.</strong> Login memakai Supabase Auth. Kuota dan
          riwayat diproses di server, bukan disimpan di browser.
        </p>
      </div>

      <div className="auth-aside-deco" aria-hidden="true">
        <span />
        <span />
      </div>
    </aside>
  );
}

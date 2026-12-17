"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useNiagaku } from "@/lib/use-niagaku";
import { GAYA_BAHASA } from "@/lib/captions";
import { formatTanggal } from "@/lib/format";
import { Icon } from "./Icons";
import CopyButton from "./CopyButton";

const FORM_AWAL = {
  nama: "",
  harga: "",
  unggul: "",
  target: "",
  gaya: "Santai",
};

function StatCard({ label, value, sub, ikon, children }) {
  return (
    <div className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        <span className="stat-icon">
          <Icon name={ikon} size={18} />
        </span>
      </div>
      <strong className="stat-value">{value}</strong>
      {sub && <span className="stat-sub">{sub}</span>}
      {children}
    </div>
  );
}

function CaptionItem({ caption }) {
  return (
    <article className="caption-card">
      <div className="caption-card-head">
        <span className={`platform platform--${caption.id}`}>
          <span className="platform-icon">
            <Icon name={caption.icon} size={16} />
          </span>
          {caption.platform}
        </span>
        <CopyButton text={caption.text} small />
      </div>
      <p className="caption-text">{caption.text}</p>
    </article>
  );
}

function HistoryItem({ entri }) {
  return (
    <details className="history-item">
      <summary className="history-summary">
        <span className="history-mark" aria-hidden="true">
          {entri.input.nama.slice(0, 2).toUpperCase()}
        </span>
        <span className="history-main">
          <strong>{entri.input.nama}</strong>
          <span className="history-meta">
            {entri.input.harga && <span>{entri.input.harga}</span>}
            <span className="chip chip--kecil">{entri.input.gaya}</span>
            <span>{formatTanggal(entri.createdAt)}</span>
          </span>
        </span>
        <span className="history-count">3 caption</span>
        <span className="history-chevron" aria-hidden="true">
          <Icon name="chevron-down" size={18} />
        </span>
      </summary>
      <div className="history-body">
        {entri.captions.map((caption) => (
          <CaptionItem key={caption.id} caption={caption} />
        ))}
      </div>
    </details>
  );
}

export default function DashboardClient() {
  const { ready, user, state, error: galatAkun, refresh } = useNiagaku();
  const [form, setForm] = useState(FORM_AWAL);
  const [hasil, setHasil] = useState(null);
  const [galat, setGalat] = useState("");
  const [info, setInfo] = useState("");
  const [memproses, setMemproses] = useState(false);
  const hasilRef = useRef(null);

  const totalCaption = useMemo(
    () => state.history.reduce((jumlah, item) => jumlah + item.captions.length, 0),
    [state.history],
  );
  const persenKuota = Math.max(0, Math.min(100, (state.quota / (state.plan === "free" ? 3 : 30)) * 100));

  useEffect(() => {
    if (!info) return;
    const timer = setTimeout(() => setInfo(""), 3500);
    return () => clearTimeout(timer);
  }, [info]);

  function ubah(field, value) {
    setForm((sebelumnya) => ({ ...sebelumnya, [field]: value }));
  }

  async function buat(event) {
    event.preventDefault();
    if (memproses) return;

    setGalat("");
    setInfo("");

    if (!user) {
      setGalat("Kamu perlu masuk dulu untuk membuat caption.");
      return;
    }
    if (!form.nama.trim()) {
      setGalat("Isi nama produk terlebih dahulu.");
      return;
    }
    if (!form.harga.trim()) {
      setGalat("Isi harga produk, ya.");
      return;
    }
    if (!form.unggul.trim()) {
      setGalat("Ceritakan minimal satu keunggulan produk.");
      return;
    }
    if (state.quota < 1) {
      setGalat("Kuota generate kamu habis. Beli paket UMKM untuk lanjut.");
      return;
    }

    setMemproses(true);
    const kontrol = new AbortController();
    const batas = setTimeout(() => kontrol.abort(), 60000);

    try {
      const respons = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
        signal: kontrol.signal,
      });

      const data = await respons.json().catch(() => null);

      if (!respons.ok) {
        setGalat(
          data?.error ||
            "Gagal membuat caption. Coba lagi sebentar lagi.",
        );
        return;
      }

      const captions = data?.captions;
      if (!Array.isArray(captions) || captions.length !== 3 || !data?.entri) {
        setGalat(
          "Hasil caption dari Gemini tidak lengkap. Coba lagi sebentar lagi.",
        );
        return;
      }

      // Server sudah memotong kuota secara atomik setelah caption berhasil
      // dibuat dan disimpan. Browser hanya menampilkan data terbaru.
      setHasil(data.entri);
      setInfo("3 caption berhasil dibuat oleh Gemini. Kuota berkurang 1.");
      await refresh();
      setTimeout(() => {
        hasilRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 80);
    } catch (error) {
      if (error?.name === "AbortError") {
        setGalat(
          "Permintaan terlalu lama. Periksa koneksi internet lalu coba lagi.",
        );
      } else {
        setGalat(
          "Tidak dapat menghubungi server. Periksa koneksi internet lalu coba lagi.",
        );
      }
    } finally {
      clearTimeout(batas);
      setMemproses(false);
    }
  }

  if (!ready) {
    return (
      <div className="container dashboard">
        <div className="skeleton skeleton--judul" />
        <div className="stat-grid">
          <div className="skeleton skeleton--kartu" />
          <div className="skeleton skeleton--kartu" />
          <div className="skeleton skeleton--kartu" />
        </div>
        <div className="skeleton skeleton--besar" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container app-page">
        <div className="gate-card">
          <span className="gate-icon">
            <Icon name="lock" size={26} />
          </span>
          <span className="eyebrow">Perlu masuk</span>
          <h1>Masuk dulu untuk membuka dashboard.</h1>
          <p>
            Dashboard berisi form caption, sisa kuota, hasil generate, dan
            riwayat yang tersimpan di akunmu.
          </p>
          {galatAkun && (
            <p className="form-error" role="alert">
              <Icon name="alert" size={17} />
              {galatAkun}
            </p>
          )}
          <div className="gate-actions">
            <Link href="/masuk" className="btn btn--primary">
              Masuk
              <Icon name="arrow-right" size={18} />
            </Link>
            <Link href="/daftar" className="btn btn--secondary">
              Daftar gratis
            </Link>
          </div>
          <p className="demo-note">
            <Icon name="shield" size={15} />
            Akun dan data tersimpan aman di server
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="container dashboard">
      <div className="welcome-row">
        <div>
          <span className="eyebrow">Dashboard</span>
          <h1>Halo, {user.nama.split(" ")[0]} 👋</h1>
          <p>Isi data jualanmu, lalu dapatkan 3 caption siap tempel.</p>
        </div>
        <Link href="/pembayaran?paket=umkm" className="btn btn--secondary btn--sm">
          <Icon name="wallet" size={17} />
          Top up kuota
        </Link>
      </div>

      {info && (
        <p className="toast" role="status">
          <Icon name="check" size={17} />
          {info}
        </p>
      )}

      <div className="stat-grid">
        <StatCard
          label="Sisa kuota generate"
          value={`${state.quota}×`}
          sub={
            state.plan === "free"
              ? "Paket gratis · 3 caption per generate"
              : "Paket UMKM aktif · 3 caption per generate"
          }
          ikon="bolt"
        >
          <div className="progress" aria-hidden="true">
            <span style={{ width: `${persenKuota}%` }} />
          </div>
          {state.quota === 0 && (
            <Link href="/pembayaran?paket=umkm" className="stat-link">
              Kuota habis — top up 30 generate <Icon name="arrow-right" size={15} />
            </Link>
          )}
        </StatCard>

        <StatCard
          label="Total caption dibuat"
          value={totalCaption}
          sub={`${state.history.length} kali generate`}
          ikon="sparkles"
        />

        <StatCard
          label="Paket aktif"
          value={state.plan === "free" ? "Gratis" : "UMKM"}
          sub={
            state.plan === "free"
              ? "Bisa upgrade kapan saja"
              : "Sekali bayar · tanpa langganan"
          }
          ikon="wallet"
        >
          <Link href="/harga" className="stat-link">
            Lihat paket <Icon name="arrow-right" size={15} />
          </Link>
        </StatCard>
      </div>

      <div className="dashboard-grid">
        <section className="card generator-card" aria-labelledby="judul-form">
          <div className="card-head">
            <div>
              <span className="card-kicker">
                <Icon name="edit" size={15} /> Buat caption
              </span>
              <h2 id="judul-form">Data jualanmu</h2>
            </div>
            <span className="chip">Gemini · 3 caption</span>
          </div>

          <form className="generator-form" onSubmit={buat}>
            <label className="field">
              <span>Nama produk</span>
              <input
                type="text"
                name="nama"
                autoComplete="off"
                placeholder="Contoh: Keripik Tempe Bu Sri"
                value={form.nama}
                onChange={(event) => ubah("nama", event.target.value)}
                required
              />
            </label>

            <div className="field-row">
              <label className="field">
                <span>Harga</span>
                <input
                  type="text"
                  name="harga"
                  inputMode="numeric"
                  placeholder="Contoh: 12000"
                  value={form.harga}
                  onChange={(event) => ubah("harga", event.target.value)}
                  required
                />
              </label>
              <label className="field">
                <span>Gaya bahasa</span>
                <select
                  name="gaya"
                  value={form.gaya}
                  onChange={(event) => ubah("gaya", event.target.value)}
                >
                  {GAYA_BAHASA.map((gaya) => (
                    <option key={gaya} value={gaya}>
                      {gaya}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="field">
              <span>Keunggulan produk</span>
              <textarea
                name="unggul"
                rows={3}
                placeholder="Contoh: Renyah, tanpa pengawet, dibuat fresh setiap hari"
                value={form.unggul}
                onChange={(event) => ubah("unggul", event.target.value)}
                required
              />
              <small>Pisahkan dengan koma atau baris baru. Maksimal 3 poin.</small>
            </label>

            <label className="field">
              <span>Target pembeli <em>(opsional)</em></span>
              <input
                type="text"
                name="target"
                placeholder="Contoh: anak kos dan pekerja kantoran"
                value={form.target}
                onChange={(event) => ubah("target", event.target.value)}
              />
            </label>

            {galat && (
              <p className="form-error" role="alert">
                <Icon name="alert" size={17} />
                {galat}
              </p>
            )}

            {state.quota < 1 ? (
              <div className="quota-warning">
                <div>
                  <strong>Kuota generate habis</strong>
                  <p>Dapatkan 30 generate tambahan seharga Rp15.000.</p>
                </div>
                <Link href="/pembayaran?paket=umkm" className="btn btn--primary btn--sm">
                  Beli paket
                </Link>
              </div>
            ) : (
              <button
                type="submit"
                className="btn btn--primary btn--block"
                disabled={memproses}
                aria-busy={memproses}
              >
                {memproses ? (
                  <>
                    <span className="spinner" aria-hidden="true" />
                    Gemini menulis...
                  </>
                ) : (
                  <>
                    <Icon name="sparkles" size={18} />
                    Buat 3 caption
                    <span className="btn-note">1 kuota</span>
                  </>
                )}
              </button>
            )}
          </form>
        </section>

        <section className="card result-card" aria-labelledby="judul-hasil" ref={hasilRef}>
          <div className="card-head">
            <div>
              <span className="card-kicker">
                <Icon name="sparkles" size={15} /> Hasil
              </span>
              <h2 id="judul-hasil">Caption siap tempel</h2>
            </div>
            {hasil && (
              <button
                type="button"
                className="text-button"
                onClick={() => setHasil(null)}
              >
                Tutup hasil
              </button>
            )}
          </div>

          {hasil ? (
            <div className="hasil-list">
              <p className="hasil-meta">
                Dibuat {formatTanggal(hasil.createdAt)} · {hasil.input.nama} ·{" "}
                {hasil.input.gaya}
              </p>
              {hasil.captions.map((caption) => (
                <CaptionItem key={caption.id} caption={caption} />
              ))}
              <div className="hasil-actions">
                <CopyButton
                  text={hasil.captions
                    .map((caption) => `— ${caption.platform} —\n${caption.text}`)
                    .join("\n\n")}
                  label="Salin semua"
                />
                <Link href="/pembayaran?paket=umkm" className="text-button">
                  Butuh lebih banyak kuota?
                </Link>
              </div>
            </div>
          ) : (
            <div className="results-empty">
              <span className="empty-illustration" aria-hidden="true">
                <Icon name="sparkles" size={30} />
              </span>
              <h3>Hasil caption muncul di sini</h3>
              <p>
                Setelah kamu mengisi data produk dan menekan tombol buat, Gemini
                akan menulis tiga versi caption di halaman ini.
              </p>
              <div className="empty-chips">
                <span className="chip">
                  <Icon name="instagram" size={14} /> Instagram
                </span>
                <span className="chip">
                  <Icon name="whatsapp" size={14} /> WhatsApp
                </span>
                <span className="chip">
                  <Icon name="tiktok" size={14} /> TikTok
                </span>
              </div>
            </div>
          )}
        </section>
      </div>

      <section className="history-section" id="riwayat" aria-labelledby="judul-riwayat">
        <div className="section-head section-head--row">
          <div>
            <span className="eyebrow">Riwayat</span>
            <h2 id="judul-riwayat">Caption yang pernah dibuat</h2>
          </div>
          <span className="chip">{state.history.length} riwayat</span>
        </div>

        {state.history.length === 0 ? (
          <div className="card empty-state">
            <span className="empty-illustration" aria-hidden="true">
              <Icon name="history" size={26} />
            </span>
            <h3>Belum ada riwayat</h3>
            <p>
              Setiap caption yang kamu buat akan tersimpan di sini, jadi kamu
              bisa mengambilnya lagi kapan saja.
            </p>
          </div>
        ) : (
          <div className="history-list">
            {state.history.map((entri) => (
              <HistoryItem key={entri.id} entri={entri} />
            ))}
          </div>
        )}
      </section>

      <div className="dashboard-foot">
        <p>
          <Icon name="shield" size={15} />
          Caption dibuat oleh Gemini. Akun, kuota, dan riwayat tersimpan di
          database Supabase dan hanya bisa diubah lewat server.
        </p>
        <p>
          Butuh bantuan? <Link href="/#faq">Baca FAQ</Link>
        </p>
      </div>
    </div>
  );
}

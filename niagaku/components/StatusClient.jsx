"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useNiagaku } from "@/lib/use-niagaku";
import { formatRupiah } from "@/lib/plans";
import { formatTanggal } from "@/lib/format";
import { Icon } from "./Icons";

const CLIENT_KEY = String(
  process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || "",
).trim();

let janjiSnap = null;

function muatSnap(clientKey) {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Snap hanya tersedia di browser."));
  }

  if (window.snap) return Promise.resolve(window.snap);
  if (janjiSnap) return janjiSnap;

  janjiSnap = new Promise((resolve, reject) => {
    let script = document.querySelector("script[data-midtrans-snap]");

    if (!script) {
      script = document.createElement("script");
      script.src = "https://app.sandbox.midtrans.com/snap/snap.js";
      script.setAttribute("data-client-key", clientKey);
      script.setAttribute("data-midtrans-snap", "true");
      script.async = true;
      document.body.appendChild(script);
    }

    const selesai = () => {
      if (window.snap) resolve(window.snap);
      else reject(new Error("Snap gagal dimuat."));
    };

    if (script.dataset.loaded === "true") {
      selesai();
      return;
    }

    script.addEventListener(
      "load",
      () => {
        script.dataset.loaded = "true";
        selesai();
      },
      { once: true },
    );

    script.addEventListener(
      "error",
      () => {
        janjiSnap = null;
        reject(new Error("Snap gagal dimuat."));
      },
      { once: true },
    );
  });

  return janjiSnap;
}

export default function StatusClient() {
  const params = useParams();
  const id = decodeURIComponent(String(params?.id || ""));
  const { ready, user, state, error: galatAkun, refresh } = useNiagaku();
  const [memproses, setMemproses] = useState(false);
  const [galat, setGalat] = useState("");
  const [info, setInfo] = useState("");

  const transaksi = state.transactions.find((item) => item.id === id);
  const transaksiId = transaksi?.id || "";
  const lunas = transaksi?.status === "lunas";

  // Muat ulang data akun saat halaman dibuka supaya transaksi yang baru
  // dibuat langsung terlihat.
  useEffect(() => {
    refresh();
  }, [refresh, id]);

  // Status pembayaran berubah lewat webhook Midtrans, bukan dari browser.
  // Polling ringan membuat halaman ikut memperbarui kuota tanpa reload.
  useEffect(() => {
    if (!transaksiId || lunas) return;

    const timer = setInterval(() => {
      refresh();
    }, 5000);

    const saatFokus = () => refresh();
    window.addEventListener("focus", saatFokus);

    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", saatFokus);
    };
  }, [transaksiId, lunas, refresh]);

  async function bayar() {
    setGalat("");
    setInfo("");

    if (!transaksi?.snapToken) {
      setGalat(
        "Token pembayaran tidak tersedia. Buat pesanan baru dari halaman pembayaran.",
      );
      return;
    }

    if (!CLIENT_KEY) {
      setGalat(
        "NEXT_PUBLIC_MIDTRANS_CLIENT_KEY belum diisi. Tambahkan client key Midtrans Sandbox lalu jalankan ulang server.",
      );
      return;
    }

    setMemproses(true);

    try {
      const snap = await muatSnap(CLIENT_KEY);

      snap.pay(transaksi.snapToken, {
        onSuccess: async () => {
          setInfo(
            "Pembayaran diterima Midtrans. Menunggu server menambahkan kuota…",
          );
          await refresh();
        },
        onPending: async () => {
          setInfo("Pembayaran masih menunggu penyelesaian.");
          await refresh();
        },
        onError: () => {
          setGalat("Pembayaran gagal diproses Midtrans. Coba lagi.");
        },
        onClose: () => {
          setInfo(
            "Jendela pembayaran ditutup. Transaksi tetap menunggu sampai kamu menyelesaikan pembayaran.",
          );
        },
      });
    } catch {
      setGalat(
        "Jendela pembayaran Midtrans tidak dapat dibuka. Periksa koneksi internet lalu coba lagi.",
      );
    } finally {
      setMemproses(false);
    }
  }

  if (!ready) {
    return (
      <div className="container app-page">
        <div className="skeleton skeleton--judul" />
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
          <h1>Masuk untuk melihat transaksi.</h1>
          <p>Status pembayaran terhubung dengan akun yang membuat pesanan.</p>
          {galatAkun && (
            <p className="form-error" role="alert">
              <Icon name="alert" size={17} />
              {galatAkun}
            </p>
          )}
          <div className="gate-actions">
            <Link
              href={`/masuk?next=${encodeURIComponent(`/transaksi/${id}`)}`}
              className="btn btn--primary"
            >
              Masuk
              <Icon name="arrow-right" size={18} />
            </Link>
            <Link href="/harga" className="btn btn--secondary">
              Lihat paket
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!transaksi) {
    return (
      <div className="container app-page">
        <div className="gate-card">
          <span className="gate-icon">
            <Icon name="receipt" size={26} />
          </span>
          <span className="eyebrow">Transaksi</span>
          <h1>Transaksi tidak ditemukan.</h1>
          <p>
            Kode transaksi <strong>{id || "-"}</strong> tidak ditemukan di
            akunmu. Pastikan kamu membuka tautan dari akun yang sama.
          </p>
          <div className="gate-actions">
            <Link href="/transaksi" className="btn btn--primary">
              Lihat semua transaksi
            </Link>
            <Link href="/harga" className="btn btn--secondary">
              Kembali ke harga
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container app-page status-page">
      <Link href="/transaksi" className="back-link">
        <Icon name="arrow-right" size={15} className="back-icon" />
        Semua transaksi
      </Link>

      <div className={`status-hero card${lunas ? " status-hero--lunas" : " status-hero--menunggu"}`}>
        <span className="status-icon" aria-hidden="true">
          <Icon name={lunas ? "check" : "clock"} size={30} />
        </span>
        <div className="status-hero-copy">
          <span className="eyebrow">Status transaksi</span>
          <h1>{lunas ? "Pembayaran berhasil." : "Menunggu pembayaran."}</h1>
          <p>
            {lunas
              ? `Kuota ${transaksi.jumlahGenerate} generate sudah ditambahkan ke akunmu.`
              : "Buka pembayaran QRIS Midtrans, lalu selesaikan pembayaran. Halaman ini memperbarui status otomatis."}
          </p>
        </div>
        <span className={`status-badge ${lunas ? "status-badge--lunas" : "status-badge--menunggu"}`}>
          <span className="dot" aria-hidden="true" />
          {lunas ? "Lunas" : "Menunggu"}
        </span>
      </div>

      <div className="payment-grid">
        <div className="payment-main">
          <section className="card">
            <div className="card-head">
              <div>
                <span className="card-kicker">Detail pesanan</span>
                <h2>{transaksi.namaPaket}</h2>
              </div>
              <span className="chip">{transaksi.id}</span>
            </div>

            <dl className="detail-list">
              <div>
                <dt>Kode transaksi</dt>
                <dd className="mono">{transaksi.id}</dd>
              </div>
              <div>
                <dt>Paket</dt>
                <dd>
                  {transaksi.namaPaket} · {transaksi.jumlahGenerate} generate
                </dd>
              </div>
              <div>
                <dt>Total caption</dt>
                <dd>{transaksi.jumlahGenerate * 3} caption</dd>
              </div>
              <div>
                <dt>Nominal</dt>
                <dd>
                  <strong>{formatRupiah(transaksi.nominal)}</strong>
                </dd>
              </div>
              <div>
                <dt>Metode</dt>
                <dd>{transaksi.metodePembayaran || "QRIS"}</dd>
              </div>
              <div>
                <dt>Dibuat</dt>
                <dd>{formatTanggal(transaksi.dibuatPada)}</dd>
              </div>
            </dl>

            <ol className="timeline">
              <li className="is-done">
                <span className="timeline-dot" aria-hidden="true" />
                <div>
                  <strong>Pesanan dibuat</strong>
                  <span>{formatTanggal(transaksi.dibuatPada)}</span>
                </div>
              </li>
              <li className={lunas ? "is-done" : "is-current"}>
                <span className="timeline-dot" aria-hidden="true" />
                <div>
                  <strong>{lunas ? "Pembayaran diterima" : "Menunggu pembayaran"}</strong>
                  <span>
                    {lunas
                      ? formatTanggal(transaksi.dibayarPada)
                      : "Menunggu notifikasi sukses dari Midtrans"}
                  </span>
                </div>
              </li>
              <li className={lunas ? "is-done" : ""}>
                <span className="timeline-dot" aria-hidden="true" />
                <div>
                  <strong>Kuota ditambahkan</strong>
                  <span>
                    {lunas
                      ? `+${transaksi.jumlahGenerate} generate`
                      : "Otomatis setelah notifikasi Midtrans diverifikasi"}
                  </span>
                </div>
              </li>
            </ol>
          </section>
        </div>

        <aside className="payment-main">
          {lunas ? (
            <div className="card success-card">
              <span className="success-icon">
                <Icon name="check" size={26} />
              </span>
              <h2>Kuota siap dipakai</h2>
              <p>
                {transaksi.jumlahGenerate} generate telah masuk. Setiap generate
                menghasilkan 3 caption, jadi ada{" "}
                <strong>{transaksi.jumlahGenerate * 3} caption</strong> yang bisa
                kamu buat.
              </p>
              <Link href="/dashboard" className="btn btn--primary btn--block">
                Buat caption sekarang
                <Icon name="arrow-right" size={18} />
              </Link>
              <Link href="/harga" className="btn btn--secondary btn--block">
                Lihat paket
              </Link>
              <p className="demo-note">
                <Icon name="shield" size={15} />
                Pembayaran diverifikasi oleh Midtrans dan diproses di server.
              </p>
            </div>
          ) : (
            <div className="card">
              <div className="card-head">
                <div>
                  <span className="card-kicker">Pembayaran</span>
                  <h2>QRIS</h2>
                </div>
              </div>

              <div className="pay-instruction">
                <div className="qr-wrap">
                  <span className="empty-illustration" aria-hidden="true">
                    <Icon name="qr" size={30} />
                  </span>
                  <div className="qr-copy">
                    <span className="qr-brand">Midtrans Snap · Sandbox</span>
                    <strong>Bayar dengan QRIS</strong>
                    <p>
                      Tekan tombol di bawah untuk membuka halaman pembayaran
                      Midtrans, lalu pindai kode QRIS.
                    </p>
                  </div>
                </div>
              </div>

              {info && (
                <p className="toast" role="status">
                  <Icon name="check" size={17} />
                  {info}
                </p>
              )}

              {galat && (
                <p className="form-error" role="alert">
                  <Icon name="alert" size={17} />
                  {galat}
                </p>
              )}

              {!transaksi.snapToken && (
                <p className="form-error" role="alert">
                  <Icon name="alert" size={17} />
                  Token pembayaran tidak tersedia. Buat pesanan baru dari
                  halaman pembayaran.
                </p>
              )}

              {!CLIENT_KEY && (
                <p className="form-error" role="alert">
                  <Icon name="alert" size={17} />
                  NEXT_PUBLIC_MIDTRANS_CLIENT_KEY belum diisi di environment.
                </p>
              )}

              <button
                type="button"
                className="btn btn--primary btn--block"
                onClick={bayar}
                disabled={memproses || !transaksi.snapToken || !CLIENT_KEY}
              >
                <Icon name="qr" size={18} />
                {memproses ? "Membuka Midtrans…" : "Bayar dengan QRIS"}
              </button>

              {transaksi.snapRedirectUrl && (
                <a
                  href={transaksi.snapRedirectUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-button status-fallback-link"
                >
                  Buka halaman pembayaran Midtrans
                </a>
              )}

              <p className="pay-note">
                Status dan kuota diproses di server. Jangan tutup halaman ini
                sampai pembayaran selesai. Kuota ditambahkan hanya sekali
                setelah notifikasi Midtrans lolos verifikasi signature dan
                nominal.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

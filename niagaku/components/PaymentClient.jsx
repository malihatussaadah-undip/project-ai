"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useNiagaku } from "@/lib/use-niagaku";
import { getPlan, formatRupiah, CAPTIONS_PER_GENERATE } from "@/lib/plans";
import { Icon } from "./Icons";

export default function PaymentClient({ paket = "umkm" }) {
  const { ready, user, error: galatAkun, refresh } = useNiagaku();
  const router = useRouter();
  const rencana = getPlan(paket);
  const plan = rencana.id === "free" ? getPlan("umkm") : rencana;
  const [proses, setProses] = useState(false);
  const [galat, setGalat] = useState("");

  async function lanjut() {
    setGalat("");
    if (!user) {
      setGalat("Silakan masuk dulu sebelum membuat pesanan.");
      return;
    }

    setProses(true);

    try {
      const respons = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paket: plan.id }),
      });
      const data = await respons.json().catch(() => null);

      if (!respons.ok || !data?.transaction?.id) {
        setGalat(
          data?.error || "Pesanan gagal dibuat. Coba masuk ulang lalu ulangi.",
        );
        return;
      }

      // Pastikan halaman status langsung memuat transaksi yang baru dibuat.
      await refresh();
      router.push(`/transaksi/${data.transaction.id}`);
    } catch {
      setGalat(
        "Tidak dapat menghubungi server. Periksa koneksi internet lalu coba lagi.",
      );
    } finally {
      setProses(false);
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
          <h1>Masuk dulu untuk membeli paket.</h1>
          <p>
            Pesanan dan kuota akan tersimpan di akunmu setelah kamu masuk.
          </p>
          {galatAkun && (
            <p className="form-error" role="alert">
              <Icon name="alert" size={17} />
              {galatAkun}
            </p>
          )}
          <div className="gate-actions">
            <Link
              href={`/masuk?next=${encodeURIComponent(`/pembayaran?paket=${plan.id}`)}`}
              className="btn btn--primary"
            >
              Masuk
              <Icon name="arrow-right" size={18} />
            </Link>
            <Link href="/harga" className="btn btn--secondary">
              Kembali ke harga
            </Link>
          </div>
          <p className="demo-note">
            <Icon name="shield" size={15} />
            Pembayaran QRIS diproses oleh Midtrans Sandbox.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="container app-page payment-page">
      <div className="page-head">
        <div>
          <Link href="/harga" className="back-link">
            <Icon name="arrow-right" size={15} className="back-icon" />
            Kembali ke harga
          </Link>
          <span className="eyebrow">Pembayaran</span>
          <h1>Selesaikan pesananmu.</h1>
          <p>
            Sekali bayar untuk {plan.quota} kali generate. Setiap generate
            menghasilkan {CAPTIONS_PER_GENERATE} caption.
          </p>
        </div>
      </div>

      <div className="payment-grid">
        <div className="payment-main">
          <section className="card">
            <div className="card-head">
              <div>
                <span className="card-kicker">Langkah 1</span>
                <h2>Ringkasan paket</h2>
              </div>
              <span className="plan-tag plan-tag--yellow">Paket UMKM</span>
            </div>
            <div className="order-line">
              <div>
                <strong>{plan.name}</strong>
                <p>
                  {plan.quota} generate × {CAPTIONS_PER_GENERATE} caption ={" "}
                  {plan.quota * CAPTIONS_PER_GENERATE} caption
                </p>
              </div>
              <strong>{formatRupiah(plan.price)}</strong>
            </div>
            <ul className="price-list price-list--ringkas">
              {plan.features.slice(0, 4).map((fitur) => (
                <li key={fitur}>
                  <Icon name="check" size={17} />
                  <span>{fitur}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="card">
            <div className="card-head">
              <div>
                <span className="card-kicker">Langkah 2</span>
                <h2>Pembayaran QRIS</h2>
              </div>
            </div>

            <div className="method-grid method-grid--single">
              <div className="method-card is-active">
                <span className="method-icon">
                  <Icon name="qr" size={22} />
                </span>
                <span>
                  <strong>QRIS</strong>
                  <small>Scan dari e-wallet atau m-banking</small>
                </span>
                <span className="radio-dot" aria-hidden="true" />
              </div>
            </div>

            <ol className="pay-steps">
              <li>Tekan tombol buat pesanan untuk mendapatkan kode QRIS.</li>
              <li>Jendela Midtrans terbuka, lalu pindai QRIS dengan aplikasi pembayaranmu.</li>
              <li>Kuota 30 generate otomatis masuk setelah pembayaran terverifikasi.</li>
            </ol>
          </section>

          {galat && (
            <p className="form-error" role="alert">
              <Icon name="alert" size={17} />
              {galat}
            </p>
          )}

          <div className="pay-actions">
            <button
              type="button"
              className="btn btn--primary btn--block"
              onClick={lanjut}
              disabled={proses}
            >
              {proses ? "Membuat pesanan…" : "Buat pesanan & lanjut bayar"}
              {!proses && <Icon name="arrow-right" size={18} />}
            </button>
            <p>
              Kamu akan diarahkan ke halaman status untuk membuka pembayaran
              QRIS Midtrans.
            </p>
          </div>
        </div>

        <aside className="order-card card">
          <span className="card-kicker">Total pesanan</span>
          <div className="order-total">
            <strong>{formatRupiah(plan.price)}</strong>
            <span>sekali bayar</span>
          </div>
          <div className="order-detail">
            <div>
              <span>Paket</span>
              <strong>{plan.name}</strong>
            </div>
            <div>
              <span>Kuota</span>
              <strong>{plan.quota} generate</strong>
            </div>
            <div>
              <span>Caption</span>
              <strong>{plan.quota * CAPTIONS_PER_GENERATE} caption</strong>
            </div>
            <div>
              <span>Metode</span>
              <strong>QRIS</strong>
            </div>
          </div>
          <div className="demo-box">
            <Icon name="shield" size={17} />
            <p>
              <strong>Midtrans Sandbox.</strong> Pembayaran diproses oleh
              Midtrans Snap. Kuota hanya ditambahkan setelah notifikasi
              pembayaran sukses diverifikasi di server.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}

"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useNiagaku } from "@/lib/use-niagaku";
import { formatRupiah } from "@/lib/plans";
import { formatTanggal } from "@/lib/format";
import { Icon } from "./Icons";

export default function TransactionsClient() {
  const { ready, user, state, error: galatAkun, refresh } = useNiagaku();

  useEffect(() => {
    refresh();
  }, [refresh]);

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
            <Icon name="receipt" size={26} />
          </span>
          <span className="eyebrow">Transaksi</span>
          <h1>Masuk untuk melihat transaksi.</h1>
          <p>
            Riwayat pembelian paket dan statusnya tersimpan di akunmu.
          </p>
          {galatAkun && (
            <p className="form-error" role="alert">
              <Icon name="alert" size={17} />
              {galatAkun}
            </p>
          )}
          <div className="gate-actions">
            <Link
              href={`/masuk?next=${encodeURIComponent("/transaksi")}`}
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

  return (
    <div className="container app-page">
      <div className="page-head page-head--row">
        <div>
          <span className="eyebrow">Transaksi</span>
          <h1>Riwayat pembelian.</h1>
          <p>Semua pesanan paket dan status pembayarannya ada di sini.</p>
        </div>
        <Link href="/pembayaran?paket=umkm" className="btn btn--primary btn--sm">
          <Icon name="wallet" size={17} />
          Beli paket
        </Link>
      </div>

      {state.transactions.length === 0 ? (
        <div className="card empty-state empty-state--lebar">
          <span className="empty-illustration" aria-hidden="true">
            <Icon name="receipt" size={27} />
          </span>
          <h2>Belum ada transaksi</h2>
          <p>
            Saat kamu membeli paket UMKM, pesanan dan status pembayarannya akan
            muncul di halaman ini.
          </p>
          <Link href="/harga" className="btn btn--primary btn--sm">
            Lihat paket UMKM
            <Icon name="arrow-right" size={17} />
          </Link>
        </div>
      ) : (
        <div className="transaction-list">
          {state.transactions.map((transaksi) => {
            const lunas = transaksi.status === "lunas";
            return (
              <Link
                key={transaksi.id}
                href={`/transaksi/${transaksi.id}`}
                className="transaction-item"
              >
                <span className={`transaction-icon${lunas ? " is-lunas" : ""}`}>
                  <Icon name={lunas ? "check" : "clock"} size={21} />
                </span>
                <span className="transaction-main">
                  <strong>{transaksi.namaPaket}</strong>
                  <span className="transaction-meta">
                    <span className="mono">{transaksi.id}</span>
                    <span>{formatTanggal(transaksi.dibuatPada)}</span>
                  </span>
                </span>
                <span className="transaction-amount">
                  <strong>{formatRupiah(transaksi.nominal)}</strong>
                  <span
                    className={`status-badge status-badge--kecil ${
                      lunas ? "status-badge--lunas" : "status-badge--menunggu"
                    }`}
                  >
                    {lunas ? "Lunas" : "Menunggu"}
                  </span>
                </span>
                <span className="transaction-arrow" aria-hidden="true">
                  <Icon name="arrow-right" size={18} />
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

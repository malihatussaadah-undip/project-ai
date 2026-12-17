"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";

function stateKosong() {
  return {
    quota: 0,
    plan: "free",
    history: [],
    transactions: [],
  };
}

const SNAPSHOT_AWAL = {
  ready: false,
  user: null,
  state: stateKosong(),
  error: "",
};

// Satu sumber data untuk semua komponen (navbar, dashboard, transaksi).
// Saat dashboard melakukan refresh setelah generate, navbar ikut ter-update
// tanpa menunggu request terpisah.
let snapshot = SNAPSHOT_AWAL;
let permintaanAktif = null;
const pelanggan = new Set();

function beritahu() {
  pelanggan.forEach((daftar) => daftar());
}

function simpanSnapshot(berikutnya) {
  snapshot = berikutnya;
  beritahu();
}

function subscribe(daftar) {
  pelanggan.add(daftar);
  return () => pelanggan.delete(daftar);
}

function getSnapshot() {
  return snapshot;
}

function getServerSnapshot() {
  return SNAPSHOT_AWAL;
}

async function muatAkun() {
  if (permintaanAktif) return permintaanAktif;

  permintaanAktif = (async () => {
    try {
      const respons = await fetch("/api/account", { cache: "no-store" });
      const hasil = await respons.json().catch(() => null);

      if (respons.status === 401) {
        simpanSnapshot({
          ready: true,
          user: null,
          state: stateKosong(),
          error: "",
        });
        return null;
      }

      if (!respons.ok) {
        throw new Error(hasil?.error || "Gagal membaca data akun.");
      }

      const berikutnya = {
        ready: true,
        user: hasil.user,
        state: {
          ...stateKosong(),
          ...hasil.profile,
          history: Array.isArray(hasil.history) ? hasil.history : [],
          transactions: Array.isArray(hasil.transactions)
            ? hasil.transactions
            : [],
        },
        error: "",
      };

      simpanSnapshot(berikutnya);
      return berikutnya;
    } catch (error) {
      simpanSnapshot({
        ...snapshot,
        ready: true,
        error: error?.message || "Gagal menghubungi server.",
      });
      return null;
    } finally {
      permintaanAktif = null;
    }
  })();

  return permintaanAktif;
}

/**
 * Membaca akun, kuota, riwayat, dan transaksi dari server Supabase.
 * Semua pemakai hook berbagi snapshot yang sama supaya angka kuota di navbar
 * dan kartu dashboard selalu identik.
 */
export function useNiagaku() {
  const data = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const refresh = useCallback(() => muatAkun(), []);

  useEffect(() => {
    if (!snapshot.ready && !permintaanAktif) {
      muatAkun();
    }
  }, []);

  return { ...data, refresh };
}

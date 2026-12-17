"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "./Icons";

function tujuanAman(nextPath) {
  if (
    typeof nextPath === "string" &&
    nextPath.startsWith("/") &&
    !nextPath.startsWith("//")
  ) {
    return nextPath;
  }
  return "/dashboard";
}

export default function AuthForm({
  mode = "masuk",
  nextPath = "/dashboard",
  pesanAwal = "",
}) {
  const router = useRouter();
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [sandi, setSandi] = useState("");
  const [lihatSandi, setLihatSandi] = useState(false);
  const [galat, setGalat] = useState(pesanAwal);
  const [sukses, setSukses] = useState("");
  const [proses, setProses] = useState(false);

  const tujuan = tujuanAman(nextPath);
  const halamanLain =
    mode === "masuk"
      ? `/daftar${tujuan !== "/dashboard" ? `?next=${encodeURIComponent(tujuan)}` : ""}`
      : `/masuk${tujuan !== "/dashboard" ? `?next=${encodeURIComponent(tujuan)}` : ""}`;

  async function kirim(event) {
    event.preventDefault();
    setGalat("");
    setSukses("");

    const emailBersih = email.trim();
    if (mode === "daftar" && nama.trim().length < 2) {
      setGalat("Nama minimal 2 karakter, ya.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailBersih)) {
      setGalat("Masukkan alamat email yang valid.");
      return;
    }
    if (sandi.length < 6) {
      setGalat("Kata sandi minimal 6 karakter.");
      return;
    }

    setProses(true);

    try {
      const respons = await fetch(`/api/auth/${mode === "masuk" ? "login" : "register"}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: emailBersih,
          sandi,
          nama: mode === "daftar" ? nama.trim() : undefined,
          next: tujuan,
        }),
      });

      const data = await respons.json().catch(() => null);

      if (!respons.ok) {
        setGalat(data?.error || "Terjadi kesalahan. Coba lagi sebentar lagi.");
        return;
      }

      if (data?.needsConfirmation) {
        setSukses(data.message);
        return;
      }

      router.push(tujuan);
      router.refresh();
    } catch {
      setGalat(
        "Tidak dapat menghubungi server. Periksa koneksi internet lalu coba lagi.",
      );
    } finally {
      setProses(false);
    }
  }

  return (
    <div className="auth-form-wrap">
      <div className="auth-heading">
        <span className="eyebrow">
          {mode === "masuk" ? "Masuk akun" : "Daftar gratis"}
        </span>
        <h1>
          {mode === "masuk"
            ? "Lanjutkan membuat caption."
            : "Mulai caption pertamamu."}
        </h1>
        <p>
          {mode === "masuk"
            ? "Masukkan email dan kata sandi untuk membuka dashboard."
            : "Cukup 30 detik. Tanpa kartu kredit, langsung dapat 3 generate gratis."}
        </p>
      </div>

      <form className="auth-form" onSubmit={kirim} noValidate>
        {mode === "daftar" && (
          <label className="field">
            <span>Nama kamu / nama toko</span>
            <span className="field-control">
              <Icon name="user" size={18} />
              <input
                type="text"
                name="nama"
                autoComplete="name"
                placeholder="Contoh: Bu Sri"
                value={nama}
                onChange={(event) => setNama(event.target.value)}
                required
              />
            </span>
          </label>
        )}

        <label className="field">
          <span>Email</span>
          <span className="field-control">
            <Icon name="mail" size={18} />
            <input
              type="email"
              name="email"
              autoComplete="email"
              placeholder="nama@email.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </span>
        </label>

        <label className="field">
          <span>Kata sandi</span>
          <span className="field-control">
            <Icon name="lock" size={18} />
            <input
              type={lihatSandi ? "text" : "password"}
              name="sandi"
              autoComplete={mode === "masuk" ? "current-password" : "new-password"}
              placeholder="Minimal 6 karakter"
              value={sandi}
              onChange={(event) => setSandi(event.target.value)}
              required
            />
            <button
              type="button"
              className="field-toggle"
              onClick={() => setLihatSandi((nilai) => !nilai)}
              aria-label={lihatSandi ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
            >
              {lihatSandi ? "Sembunyikan" : "Lihat"}
            </button>
          </span>
        </label>

        {galat && (
          <p className="form-error" role="alert">
            <Icon name="alert" size={17} />
            {galat}
          </p>
        )}

        {sukses && (
          <p className="form-success" role="status">
            <Icon name="check" size={17} />
            {sukses}
          </p>
        )}

        <button
          type="submit"
          className="btn btn--primary btn--block"
          disabled={proses}
        >
          {proses
            ? "Memproses..."
            : mode === "masuk"
              ? "Masuk ke dashboard"
              : "Buat akun & mulai"}
          {!proses && <Icon name="arrow-right" size={18} />}
        </button>
      </form>

      <p className="auth-switch">
        {mode === "masuk" ? "Belum punya akun? " : "Sudah punya akun? "}
        <Link href={halamanLain}>
          {mode === "masuk" ? "Daftar gratis" : "Masuk di sini"}
        </Link>
      </p>

      <p className="demo-note">
        <Icon name="shield" size={15} />
        Kata sandi dikelola Supabase Auth. Kuota dan riwayat tersimpan di
        akunmu, bukan di browser.
      </p>
    </div>
  );
}

import { NextResponse } from "next/server";
import { buatKlienServer } from "@/lib/supabase/server";

const pesanKonfigurasi =
  "Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, dan SUPABASE_SERVICE_ROLE_KEY di .env.local, lalu jalankan ulang server.";

function tujuanAman(nilai) {
  if (typeof nilai === "string" && nilai.startsWith("/") && !nilai.startsWith("//")) {
    return nilai;
  }
  return "/dashboard";
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Data permintaan tidak valid." },
      { status: 400 },
    );
  }

  const nama = String(body?.nama || "").trim().slice(0, 80);
  const email = String(body?.email || "").trim().toLowerCase();
  const sandi = String(body?.sandi || "");
  const next = tujuanAman(body?.next);

  if (nama.length < 2) {
    return NextResponse.json(
      { error: "Nama minimal 2 karakter, ya." },
      { status: 400 },
    );
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { error: "Masukkan alamat email yang valid." },
      { status: 400 },
    );
  }
  if (sandi.length < 6) {
    return NextResponse.json(
      { error: "Kata sandi minimal 6 karakter." },
      { status: 400 },
    );
  }

  const supabase = await buatKlienServer();
  if (!supabase) {
    return NextResponse.json({ error: pesanKonfigurasi }, { status: 503 });
  }

  const origin = String(
    process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin,
  ).replace(/\/+$/, "");

  const { data, error } = await supabase.auth.signUp({
    email,
    password: sandi,
    options: {
      data: { full_name: nama },
      emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) {
    const pesan = String(error.message || "").toLowerCase();
    return NextResponse.json(
      {
        error: pesan.includes("already registered")
          ? "Email ini sudah terdaftar. Coba masuk atau gunakan email lain."
          : "Pendaftaran gagal. Periksa data lalu coba lagi.",
      },
      { status: 400 },
    );
  }

  // Bila konfirmasi email aktif, Supabase tidak memberi sesi sampai user
  // mengeklik tautan di email.
  if (!data.session) {
    return NextResponse.json({
      ok: true,
      needsConfirmation: true,
      message:
        "Akun berhasil dibuat. Cek kotak masuk email untuk mengonfirmasi, lalu masuk ke dashboard.",
    });
  }

  return NextResponse.json({ ok: true, needsConfirmation: false });
}

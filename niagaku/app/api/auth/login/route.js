import { NextResponse } from "next/server";
import { buatKlienServer } from "@/lib/supabase/server";

const pesanKonfigurasi =
  "Supabase belum dikonfigurasi. Isi NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, dan SUPABASE_SERVICE_ROLE_KEY di .env.local, lalu jalankan ulang server.";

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

  const email = String(body?.email || "").trim().toLowerCase();
  const sandi = String(body?.sandi || "");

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

  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: sandi,
  });

  if (error) {
    const pesan = String(error.message || "").toLowerCase();
    const emailBelumKonfirmasi =
      pesan.includes("email not confirmed") ||
      pesan.includes("email not verified") ||
      error.code === "email_not_confirmed";

    return NextResponse.json(
      {
        error: emailBelumKonfirmasi
          ? "Email kamu belum dikonfirmasi. Buka tautan konfirmasi di kotak masuk email, lalu masuk lagi."
          : "Email atau kata sandi salah. Periksa lalu coba lagi.",
      },
      { status: 401 },
    );
  }

  return NextResponse.json({
    ok: true,
    user: {
      id: data.user?.id,
      email: data.user?.email,
      nama:
        data.user?.user_metadata?.full_name ||
        String(data.user?.email || "").split("@")[0],
    },
  });
}

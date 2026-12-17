import { NextResponse } from "next/server";
import { buatKlienServer } from "@/lib/supabase/server";

function tujuanAman(nilai) {
  if (typeof nilai === "string" && nilai.startsWith("/") && !nilai.startsWith("//")) {
    return nilai;
  }
  return "/dashboard";
}

export async function GET(request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type");
  const next = tujuanAman(url.searchParams.get("next"));

  const supabase = await buatKlienServer();
  if (!supabase) {
    return NextResponse.redirect(
      new URL("/masuk?error=konfigurasi", url.origin),
    );
  }

  let error = null;

  if (code) {
    const hasil = await supabase.auth.exchangeCodeForSession(code);
    error = hasil.error;
  } else if (tokenHash && type) {
    const hasil = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });
    error = hasil.error;
  } else {
    error = new Error("Tautan konfirmasi tidak lengkap.");
  }

  if (error) {
    const target = new URL("/masuk", url.origin);
    target.searchParams.set(
      "error",
      "Tautan konfirmasi tidak valid atau sudah kedaluwarsa. Coba masuk atau kirim ulang konfirmasi.",
    );
    return NextResponse.redirect(target);
  }

  return NextResponse.redirect(new URL(next, url.origin));
}

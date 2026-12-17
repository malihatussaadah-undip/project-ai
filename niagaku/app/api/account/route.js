import { NextResponse } from "next/server";
import { ambilUserServer, buatKlienAdmin } from "@/lib/supabase/server";
import { ambilDataAkun } from "@/lib/supabase/account";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const sesi = await ambilUserServer();
  if (sesi.error) {
    return NextResponse.json(
      { error: sesi.pesan },
      { status: sesi.error === "sesi" ? 401 : 503 },
    );
  }

  const admin = buatKlienAdmin();
  if (!admin) {
    return NextResponse.json(
      {
        error:
          "SUPABASE_SERVICE_ROLE_KEY belum diisi. Tambahkan kunci service role di .env.local (hanya untuk server), lalu jalankan ulang server.",
      },
      { status: 503 },
    );
  }

  try {
    const data = await ambilDataAkun(admin, sesi.user);
    return NextResponse.json(data);
  } catch (error) {
    console.error("[account] Gagal membaca data akun:", error);
    return NextResponse.json(
      {
        error:
          "Gagal membaca data akun dari Supabase. Pastikan file supabase/schema.sql dan supabase/midtrans.sql sudah dijalankan di project Supabase.",
      },
      { status: 500 },
    );
  }
}

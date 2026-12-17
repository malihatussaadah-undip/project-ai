import { NextResponse } from "next/server";
import { buatCaptionGemini, GeminiError, validasiInput } from "@/lib/gemini";
import { ambilUserServer, buatKlienAdmin } from "@/lib/supabase/server";
import { ambilProfil, mapRiwayat } from "@/lib/supabase/account";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Data permintaan tidak valid. Muat ulang halaman lalu coba lagi." },
      { status: 400 },
    );
  }

  const sesi = await ambilUserServer();
  if (sesi.error) {
    return NextResponse.json(
      { error: sesi.pesan, code: "BELUM_MASUK" },
      { status: sesi.error === "sesi" ? 401 : 503 },
    );
  }

  const admin = buatKlienAdmin();
  if (!admin) {
    return NextResponse.json(
      {
        error:
          "SUPABASE_SERVICE_ROLE_KEY belum diisi. Tambahkan kunci service role di .env.local (hanya untuk server), lalu jalankan ulang server.",
        code: "KONFIGURASI_SUPABASE",
      },
      { status: 503 },
    );
  }

  let input;
  try {
    // Validasi dulu supaya input yang salah tidak memotong kuota.
    input = validasiInput(body);
  } catch (error) {
    if (error instanceof GeminiError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }
    throw error;
  }

  let kuotaDikurangi = false;

  try {
    await ambilProfil(admin, sesi.user);

    // Pengurangan kuota dilakukan atomik di database, bukan di browser.
    const { data: sisaKuota, error: galatKuota } = await admin.rpc(
      "kurangi_kuota",
      { p_user_id: sesi.user.id },
    );

    if (galatKuota) {
      console.error("[generate] Gagal mengurangi kuota:", galatKuota);
      return NextResponse.json(
        {
          error:
            "Kuota tidak dapat diperiksa di server. Pastikan file supabase/schema.sql sudah dijalankan.",
          code: "GALAT_KUOTA",
        },
        { status: 500 },
      );
    }

    if (sisaKuota === null || sisaKuota === undefined) {
      return NextResponse.json(
        {
          error:
            "Kuota generate kamu habis. Beli paket UMKM untuk mendapatkan 30 generate lagi.",
          code: "KUOTA_HABIS",
        },
        { status: 402 },
      );
    }

    kuotaDikurangi = true;

    const captions = await buatCaptionGemini(input);

    const { data: baris, error: galatSimpan } = await admin
      .from("captions")
      .insert({
        user_id: sesi.user.id,
        product_name: input.nama,
        price: input.harga,
        advantages: input.unggul,
        target: input.target,
        tone: input.gaya,
        captions,
      })
      .select(
        "id, product_name, price, advantages, target, tone, captions, created_at",
      )
      .single();

    if (galatSimpan) {
      console.error("[generate] Gagal menyimpan caption:", galatSimpan);
      throw new GeminiError(
        "Caption berhasil dibuat, tetapi gagal disimpan ke akun. Kuota tidak dipotong. Coba lagi.",
        { status: 500, code: "GAGAL_SIMPAN" },
      );
    }

    return NextResponse.json({
      captions,
      entri: mapRiwayat([baris])[0],
      quota: Number(sisaKuota),
    });
  } catch (error) {
    if (kuotaDikurangi) {
      const { error: galatKembali } = await admin.rpc("kembalikan_kuota", {
        p_user_id: sesi.user.id,
      });
      if (galatKembali) {
        console.error("[generate] Gagal mengembalikan kuota:", galatKembali);
      }
    }

    if (error instanceof GeminiError) {
      return NextResponse.json(
        { error: error.message, code: error.code },
        { status: error.status },
      );
    }

    console.error("[generate] Kesalahan tak terduga:", error);
    return NextResponse.json(
      {
        error:
          "Terjadi kesalahan tak terduga saat membuat caption. Coba lagi sebentar lagi.",
        code: "TAK_TERDUGA",
      },
      { status: 500 },
    );
  }
}

import { NextResponse } from "next/server";
import { getPlan } from "@/lib/plans";
import { ambilUserServer, buatKlienAdmin } from "@/lib/supabase/server";
import { mapTransaksi } from "@/lib/supabase/account";
import { buatTokenSnap, MidtransError } from "@/lib/midtrans";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const KOLOM_TRANSAKSI =
  "id, plan, plan_name, generate_count, amount, method, status, created_at, paid_at, snap_token, snap_redirect_url, payment_type";

function urlAplikasi(request) {
  const dariEnv = String(process.env.NEXT_PUBLIC_APP_URL || "")
    .trim()
    .replace(/\/+$/, "");

  if (dariEnv) return dariEnv;

  try {
    return new URL(request.url).origin;
  } catch {
    return "http://localhost:3000";
  }
}

function namaDepan(nama) {
  return String(nama || "").trim().split(/\s+/)[0] || "Pengguna";
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Data pesanan tidak valid." },
      { status: 400 },
    );
  }

  const paket = String(body?.paket || "").trim();
  const plan = getPlan(paket);
  if (!paket || plan.id === "free") {
    return NextResponse.json(
      { error: "Paket yang dipilih tidak tersedia." },
      { status: 400 },
    );
  }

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
          "SUPABASE_SERVICE_ROLE_KEY belum diisi. Tambahkan kunci service role di .env.local (hanya untuk server).",
      },
      { status: 503 },
    );
  }

  const { data: awal, error } = await admin
    .from("transactions")
    .insert({
      user_id: sesi.user.id,
      plan: plan.id,
      plan_name: plan.name,
      generate_count: plan.quota,
      amount: plan.price,
      method: "qris",
      status: "menunggu",
    })
    .select("id, created_at")
    .single();

  if (error || !awal?.id) {
    console.error("[transactions] Gagal membuat pesanan:", error);
    return NextResponse.json(
      {
        error:
          "Pesanan gagal dibuat. Pastikan file supabase/schema.sql dan supabase/midtrans.sql sudah dijalankan, lalu coba lagi.",
      },
      { status: 500 },
    );
  }

  let snap;
  try {
    snap = await buatTokenSnap({
      orderId: awal.id,
      grossAmount: plan.price,
      planName: plan.name,
      customerName: namaDepan(sesi.user.user_metadata?.full_name),
      customerEmail: sesi.user.email,
      finishUrl: `${urlAplikasi(request)}/transaksi/${awal.id}`,
    });
  } catch (galatMidtrans) {
    // Jangan tinggalkan transaksi pending tanpa token pembayaran.
    await admin.from("transactions").delete().eq("id", awal.id);

    if (galatMidtrans instanceof MidtransError) {
      return NextResponse.json(
        { error: galatMidtrans.message, code: galatMidtrans.code },
        { status: galatMidtrans.status },
      );
    }

    console.error("[transactions] Kesalahan Midtrans tak terduga:", galatMidtrans);
    return NextResponse.json(
      { error: "Pembayaran tidak dapat dibuat. Coba lagi sebentar lagi." },
      { status: 502 },
    );
  }

  const { data: transaksi, error: galatSimpan } = await admin
    .from("transactions")
    .update({
      snap_token: snap.token,
      snap_redirect_url: snap.redirectUrl,
    })
    .eq("id", awal.id)
    .select(KOLOM_TRANSAKSI)
    .single();

  if (galatSimpan || !transaksi) {
    console.error("[transactions] Gagal menyimpan token Snap:", galatSimpan);
    await admin.from("transactions").delete().eq("id", awal.id);
    return NextResponse.json(
      {
        error:
          "Token pembayaran gagal disimpan. Pastikan file supabase/midtrans.sql sudah dijalankan, lalu coba lagi.",
      },
      { status: 500 },
    );
  }

  return NextResponse.json({
    transaction: mapTransaksi([transaksi])[0],
    snapToken: snap.token,
    snapRedirectUrl: snap.redirectUrl,
  });
}

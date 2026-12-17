import { NextResponse } from "next/server";
import { buatKlienAdmin } from "@/lib/supabase/server";
import {
  getMidtransConfig,
  verifikasiSignatureMidtrans,
} from "@/lib/midtrans";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const POLA_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function statusSukses(transactionStatus, fraudStatus) {
  if (transactionStatus === "settlement") return true;

  // Kartu kredit memakai capture + fraud_status accept. QRIS memakai
  // settlement, tetapi pemeriksaan ini membuat handler tetap aman.
  return transactionStatus === "capture" && fraudStatus === "accept";
}

export async function POST(request) {
  let body;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Notifikasi tidak valid." },
      { status: 400 },
    );
  }

  const orderId = String(body?.order_id || "");
  const statusCode = String(body?.status_code || "");
  const grossAmount = String(body?.gross_amount || "");
  const signatureKey = String(body?.signature_key || "");
  const transactionStatus = String(body?.transaction_status || "");
  const fraudStatus = String(body?.fraud_status || "");
  const paymentType = String(body?.payment_type || "");

  const { signatureConfigured } = getMidtransConfig();
  if (!signatureConfigured) {
    console.error("[midtrans] MIDTRANS_SIGNATURE_KEY belum diisi.");
    return NextResponse.json(
      { error: "Konfigurasi signature Midtrans belum lengkap." },
      { status: 503 },
    );
  }

  const signatureValid = verifikasiSignatureMidtrans({
    orderId,
    statusCode,
    grossAmount,
    signatureKey,
  });

  if (!signatureValid) {
    console.warn("[midtrans] Signature notifikasi tidak valid:", orderId);
    return NextResponse.json(
      { error: "Signature notifikasi tidak valid." },
      { status: 401 },
    );
  }

  if (!POLA_UUID.test(orderId)) {
    return NextResponse.json(
      { error: "Order ID tidak dikenal." },
      { status: 404 },
    );
  }

  const admin = buatKlienAdmin();
  if (!admin) {
    console.error("[midtrans] SUPABASE_SERVICE_ROLE_KEY belum diisi.");
    return NextResponse.json(
      { error: "Konfigurasi server belum lengkap." },
      { status: 503 },
    );
  }

  const { data: transaksi, error } = await admin
    .from("transactions")
    .select("id, amount, status")
    .eq("id", orderId)
    .maybeSingle();

  if (error) {
    console.error("[midtrans] Gagal membaca transaksi:", error);
    return NextResponse.json(
      { error: "Gagal membaca transaksi." },
      { status: 500 },
    );
  }

  if (!transaksi) {
    return NextResponse.json(
      { error: "Transaksi tidak ditemukan." },
      { status: 404 },
    );
  }

  const nominal = Number(grossAmount);
  if (!Number.isFinite(nominal) || nominal !== Number(transaksi.amount)) {
    console.warn("[midtrans] Nominal tidak cocok:", {
      orderId,
      grossAmount,
      expected: transaksi.amount,
    });
    return NextResponse.json(
      { error: "Nominal pembayaran tidak cocok." },
      { status: 400 },
    );
  }

  // Notifikasi selain pembayaran sukses tetap diakui agar Midtrans tidak
  // mengirim ulang, tetapi kuota tidak ditambahkan.
  if (statusCode !== "200" || !statusSukses(transactionStatus, fraudStatus)) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const { data, error: galatKonfirmasi } = await admin.rpc(
    "konfirmasi_transaksi_midtrans",
    {
      p_transaction_id: orderId,
      p_amount: Number(transaksi.amount),
      p_payment_type: paymentType || null,
    },
  );

  if (galatKonfirmasi) {
    console.error(
      "[midtrans] Gagal mengonfirmasi transaksi:",
      galatKonfirmasi,
    );
    return NextResponse.json(
      { error: "Gagal menambahkan kuota." },
      { status: 500 },
    );
  }

  if (!data) {
    return NextResponse.json(
      { error: "Transaksi tidak ditemukan." },
      { status: 404 },
    );
  }

  return NextResponse.json({ ok: true });
}

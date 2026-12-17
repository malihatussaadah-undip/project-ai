import crypto from "node:crypto";

const SNAP_SANDBOX_URL =
  "https://app.sandbox.midtrans.com/snap/v1/transactions";

export class MidtransError extends Error {
  constructor(message, { status = 502, code = "MIDTRANS" } = {}) {
    super(message);
    this.name = "MidtransError";
    this.status = status;
    this.code = code;
  }
}

export function getMidtransConfig() {
  const serverKey = String(process.env.MIDTRANS_SERVER_KEY || "").trim();
  const signatureKey = String(
    process.env.MIDTRANS_SIGNATURE_KEY || process.env.MIDTRANS_SERVER_KEY || "",
  ).trim();
  const clientKey = String(
    process.env.NEXT_PUBLIC_MIDTRANS_CLIENT_KEY || "",
  ).trim();

  return {
    serverKey,
    signatureKey,
    clientKey,
    configured: Boolean(serverKey),
    signatureConfigured: Boolean(signatureKey),
    clientConfigured: Boolean(clientKey),
  };
}

/**
 * Membuat token Snap Sandbox dari server. Server key tidak pernah dikirim ke
 * browser; browser hanya menerima token pembayaran.
 */
export async function buatTokenSnap({
  orderId,
  grossAmount,
  planName,
  customerName,
  customerEmail,
  finishUrl,
}) {
  const { serverKey } = getMidtransConfig();

  if (!serverKey) {
    throw new MidtransError(
      "MIDTRANS_SERVER_KEY belum diisi. Tambahkan kunci server Midtrans Sandbox di .env.local lalu jalankan ulang server.",
      { status: 503, code: "KONFIGURASI_MIDTRANS" },
    );
  }

  const otorisasi = Buffer.from(`${serverKey}:`).toString("base64");

  let respons;
  try {
    respons = await fetch(SNAP_SANDBOX_URL, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Basic ${otorisasi}`,
      },
      body: JSON.stringify({
        transaction_details: {
          order_id: orderId,
          gross_amount: grossAmount,
        },
        item_details: [
          {
            id: "umkm",
            price: grossAmount,
            quantity: 1,
            name: planName,
          },
        ],
        customer_details: {
          first_name: customerName || "Pengguna Niagaku",
          email: customerEmail || undefined,
        },
        enabled_payments: ["other_qris"],
        callbacks: {
          finish: finishUrl,
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(20000),
    });
  } catch (error) {
    console.error("[midtrans] Gagal menghubungi Snap:", error);
    throw new MidtransError(
      "Tidak dapat menghubungi Midtrans. Periksa koneksi server lalu coba lagi.",
    );
  }

  const hasil = await respons.json().catch(() => null);

  if (!respons.ok || !hasil?.token) {
    console.error("[midtrans] Snap menolak permintaan:", {
      status: respons.status,
      hasil,
    });
    throw new MidtransError(
      hasil?.error_messages?.join(" ") ||
        "Midtrans gagal membuat token pembayaran. Periksa konfigurasi Midtrans Sandbox.",
    );
  }

  return {
    token: hasil.token,
    redirectUrl: hasil.redirect_url || "",
  };
}

/**
 * Midtrans mengirim signature_key = SHA512(order_id + status_code +
 * gross_amount + signature key). Nilai gross_amount harus memakai string asli
 * dari notifikasi, bukan hasil parsing.
 */
export function verifikasiSignatureMidtrans({
  orderId,
  statusCode,
  grossAmount,
  signatureKey,
}) {
  const { signatureKey: kunci } = getMidtransConfig();
  if (!kunci) return false;

  const diharapkan = crypto
    .createHash("sha512")
    .update(`${orderId}${statusCode}${grossAmount}${kunci}`, "utf8")
    .digest("hex");

  const diterima = String(signatureKey || "").toLowerCase();
  if (!diterima || diterima.length !== diharapkan.length) return false;

  try {
    return crypto.timingSafeEqual(
      Buffer.from(diharapkan, "utf8"),
      Buffer.from(diterima, "utf8"),
    );
  } catch {
    return false;
  }
}

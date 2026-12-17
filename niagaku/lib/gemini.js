import { GAYA_BAHASA } from "./captions.js";
import { formatRupiah } from "./plans.js";

const BASE_URL = "https://generativelanguage.googleapis.com/v1beta/models";
const MODEL_BAWAAN = "gemini-4-hydrogen";
const BATAS_WAKTU_MS = 45000;

const SISTEM =
  "Kamu adalah copywriter berpengalaman untuk UMKM Indonesia. Kamu menulis caption promosi yang jujur, ramah, mudah dipahami, dan siap tempel di media sosial. Kamu tidak pernah mengarang klaim, testimoni, nomor telepon, alamat, atau promo yang tidak diberikan. Kamu selalu mengikuti format output yang diminta.";

export class GeminiError extends Error {
  constructor(pesan, { status = 502, code = "GEMINI_GAGAL" } = {}) {
    super(pesan);
    this.name = "GeminiError";
    this.status = status;
    this.code = code;
  }
}

function teks(nilai) {
  return String(nilai ?? "").replace(/\r\n/g, "\n").trim();
}

function galatInput(pesan) {
  return new GeminiError(pesan, { status: 400, code: "INPUT_TIDAK_VALID" });
}

/**
 * Membersihkan dan memvalidasi data dari form. Dipakai di server supaya
 * route handler tidak pernah mengirim data sembarangan ke Gemini.
 */
export function validasiInput(input) {
  if (!input || typeof input !== "object") {
    throw galatInput("Data produk tidak ditemukan. Isi form lalu coba lagi.");
  }

  const nama = teks(input.nama).slice(0, 80);
  if (!nama) throw galatInput("Nama produk wajib diisi.");

  const harga = teks(input.harga).slice(0, 40);
  if (!harga) throw galatInput("Harga produk wajib diisi.");

  const unggul = teks(input.unggul).slice(0, 500);
  if (!unggul) throw galatInput("Ceritakan minimal satu keunggulan produk.");

  const target = teks(input.target).slice(0, 160);
  const gaya = GAYA_BAHASA.includes(input.gaya) ? input.gaya : "Santai";

  let hargaTampil = harga;
  if (/^[\d.\s]+$/.test(harga)) {
    const angka = Number(harga.replace(/[.\s]/g, ""));
    if (!Number.isNaN(angka) && angka > 0) hargaTampil = formatRupiah(angka);
  }

  return { nama, harga, hargaTampil, unggul, target, gaya };
}

export function susunPrompt(data) {
  return `Buat 3 caption promosi untuk produk UMKM berikut.

Data produk:
- Nama produk: ${data.nama}
- Harga: ${data.hargaTampil}
- Keunggulan: ${data.unggul.replace(/\n+/g, "; ")}
- Target pembeli: ${data.target || "pembeli umum"}
- Gaya bahasa: ${data.gaya}

Aturan:
1. Tulis dalam bahasa Indonesia yang natural, persuasif, dan tidak berlebihan.
2. Instagram: caption yang menarik perhatian, boleh memakai emoji secukupnya, dan akhiri dengan 3-5 hashtag relevan.
3. WhatsApp: siap dipakai untuk broadcast atau balasan chat, ringkas, tanpa hashtag.
4. TikTok: singkat dan catchy, buka dengan hook di kalimat pertama, tutup dengan ajakan bertindak, lalu 3-5 hashtag relevan.
5. Gunakan hanya fakta dari data produk di atas. Jangan mengarang testimoni, klaim kesehatan, nomor telepon, alamat, atau potongan harga.
6. Jangan memakai format markdown (tanpa **, tanpa tabel, tanpa blok kode).
7. Balas HANYA dengan format berikut, tanpa kalimat pembuka atau penutup:

===INSTAGRAM===
(caption Instagram)
===WHATSAPP===
(caption WhatsApp)
===TIKTOK===
(caption TikTok)`;
}

function bersihkanBlok(blok) {
  return String(blok || "")
    .replace(/^\s*```[a-zA-Z]*\s*\n?/, "")
    .replace(/\n?\s*```\s*$/, "")
    .replace(/^\s*[-–—]\s*/, "")
    .trim();
}

function bagiPerPenanda(teksUtuh, pola) {
  const cocok = [...teksUtuh.matchAll(pola)];
  if (!cocok.length) return {};

  const hasil = {};
  cocok.forEach((item, indeks) => {
    const mulai = item.index + item[0].length;
    const akhir =
      indeks + 1 < cocok.length ? cocok[indeks + 1].index : teksUtuh.length;
    const kunci = item[1].toUpperCase();
    if (!hasil[kunci]) {
      hasil[kunci] = bersihkanBlok(teksUtuh.slice(mulai, akhir));
    }
  });
  return hasil;
}

/**
 * Mengubah teks balasan Gemini menjadi 3 caption terstruktur.
 * Penanda utama: ===INSTAGRAM===, ===WHATSAPP===, ===TIKTOK===.
 * Ada fallback untuk balasan yang memakai label "Instagram:" dan sejenisnya.
 */
export function parseCaption(balasan) {
  const teksUtuh = String(balasan || "").replace(/\r\n/g, "\n").trim();
  if (!teksUtuh) {
    throw new GeminiError("Gemini mengembalikan jawaban kosong. Coba lagi.", {
      status: 502,
      code: "JAWABAN_KOSONG",
    });
  }

  let bagian = bagiPerPenanda(
    teksUtuh,
    /===+\s*(INSTAGRAM|WHATSAPP|TIKTOK)\s*===+/gi,
  );

  if (!bagian.INSTAGRAM || !bagian.WHATSAPP || !bagian.TIKTOK) {
    const cadangan = bagiPerPenanda(
      teksUtuh,
      /(?:^|\n)[ \t]*(?:#{1,6}[ \t]*|\*\*)?(Instagram|WhatsApp|TikTok)(?:\*\*)?[ \t]*[:\-–—][ \t]*/gi,
    );
    bagian = { ...cadangan, ...bagian };
  }

  const platform = [
    { id: "instagram", platform: "Instagram", icon: "instagram" },
    { id: "whatsapp", platform: "WhatsApp", icon: "whatsapp" },
    { id: "tiktok", platform: "TikTok", icon: "tiktok" },
  ];

  const kurang = platform
    .filter((item) => !bagian[item.id.toUpperCase()])
    .map((item) => item.platform);

  if (kurang.length) {
    throw new GeminiError(
      `Gemini tidak mengembalikan caption ${kurang.join(", ")}. Coba lagi sebentar lagi.`,
      { status: 502, code: "FORMAT_TIDAK_LENGKAP" },
    );
  }

  return platform.map((item) => ({
    ...item,
    text: bagian[item.id.toUpperCase()].slice(0, 3000),
  }));
}

function pesanDariStatus(status, detail) {
  const d = String(detail || "").toLowerCase();

  if (
    status === 401 ||
    status === 403 ||
    (status === 400 &&
      (d.includes("api key") ||
        d.includes("api_key") ||
        d.includes("api-key") ||
        d.includes("unauthenticated") ||
        d.includes("permission")))
  ) {
    return new GeminiError(
      "Kunci API Gemini tidak valid atau tidak punya akses. Periksa GEMINI_API_KEY di file .env.local, lalu jalankan ulang server.",
      { status: 502, code: "KUNCI_API" },
    );
  }

  if (status === 404) {
    return new GeminiError(
      "Model Gemini tidak ditemukan. Periksa nilai GEMINI_MODEL di .env.local atau gunakan model default gemini-4-hydrogen.",
      { status: 502, code: "MODEL_TIDAK_DITEMUKAN" },
    );
  }

  if (status === 429) {
    return new GeminiError(
      "Kuota atau batas permintaan Gemini sedang tercapai. Tunggu sebentar, lalu coba lagi.",
      { status: 429, code: "BATAS_GEMINI" },
    );
  }

  if (status >= 500) {
    return new GeminiError(
      `Layanan Gemini sedang bermasalah (HTTP ${status}). Coba lagi beberapa saat lagi.`,
      { status: 502, code: "GEMINI_DOWN" },
    );
  }

  if (status === 400) {
    return new GeminiError(
      "Permintaan ke Gemini ditolak. Periksa kembali data produk, lalu coba lagi.",
      { status: 502, code: "PERMINTAAN_DITOLAK" },
    );
  }

  return new GeminiError(
    `Gagal membuat caption dari Gemini (HTTP ${status}). Coba lagi sebentar lagi.`,
    { status: 502, code: "GEMINI_GAGAL" },
  );
}

function ambilTeksKandidat(data) {
  const kandidat = data?.candidates?.[0];
  const alasanBlokir =
    data?.promptFeedback?.blockReason || kandidat?.promptFeedback?.blockReason;

  if (alasanBlokir) {
    throw new GeminiError(
      "Permintaan ditolak oleh filter keamanan Gemini. Ubah sedikit deskripsi produkmu, lalu coba lagi.",
      { status: 422, code: "DIBLOKIR_KEAMANAN" },
    );
  }

  if (!kandidat) {
    throw new GeminiError(
      "Gemini tidak mengembalikan hasil. Coba lagi sebentar lagi.",
      { status: 502, code: "TANPA_KANDIDAT" },
    );
  }

  const bagian = Array.isArray(kandidat.content?.parts)
    ? kandidat.content.parts
        .filter((part) => part && part.thought !== true && typeof part.text === "string")
        .map((part) => part.text)
        .join("")
        .trim()
    : "";

  if (bagian) return bagian;

  const alasan = kandidat.finishReason;
  if (alasan === "SAFETY" || alasan === "PROHIBITED_CONTENT") {
    throw new GeminiError(
      "Permintaan ditolak oleh filter keamanan Gemini. Ubah sedikit deskripsi produkmu, lalu coba lagi.",
      { status: 422, code: "DIBLOKIR_KEAMANAN" },
    );
  }

  if (alasan === "MAX_TOKENS") {
    throw new GeminiError(
      "Jawaban Gemini terpotong sebelum selesai. Coba lagi dengan deskripsi yang lebih singkat.",
      { status: 502, code: "TERPOTONG" },
    );
  }

  throw new GeminiError(
    "Gemini tidak mengembalikan teks caption. Coba lagi sebentar lagi.",
    { status: 502, code: "TANPA_TEKS" },
  );
}

/**
 * Memanggil Gemini API dari server. Jangan pernah mengimpor modul ini dari
 * komponen client supaya GEMINI_API_KEY tidak ikut ke browser.
 */
export async function buatCaptionGemini(input) {
  const data = validasiInput(input);
  const apiKey = String(process.env.GEMINI_API_KEY || "").trim();

  if (!apiKey) {
    throw new GeminiError(
      "Gemini belum dikonfigurasi. Isi GEMINI_API_KEY di file .env.local, lalu jalankan ulang server (npm run dev).",
      { status: 503, code: "KONFIGURASI" },
    );
  }

  const model =
    String(process.env.GEMINI_MODEL || MODEL_BAWAAN).trim() || MODEL_BAWAAN;
  const url = `${BASE_URL}/${encodeURIComponent(model)}:generateContent`;

  let respons;
  try {
    respons = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SISTEM }] },
        contents: [{ role: "user", parts: [{ text: susunPrompt(data) }] }],
        generationConfig: {
          maxOutputTokens: 4096,
          thinkingConfig: { thinkingLevel: "low" },
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(BATAS_WAKTU_MS),
    });
  } catch (error) {
    if (error?.name === "TimeoutError" || error?.name === "AbortError") {
      throw new GeminiError(
        "Gemini terlalu lama merespons. Periksa koneksi internet, lalu coba lagi.",
        { status: 504, code: "TIMEOUT" },
      );
    }
    throw new GeminiError(
      "Tidak dapat terhubung ke layanan Gemini. Periksa koneksi internet, lalu coba lagi.",
      { status: 502, code: "JARINGAN" },
    );
  }

  const mentah = await respons.text();
  let hasil = null;
  try {
    hasil = mentah ? JSON.parse(mentah) : null;
  } catch {
    hasil = null;
  }

  if (!respons.ok) {
    const detail = hasil?.error?.message || "";
    if (detail) {
      console.error(
        `[gemini] HTTP ${respons.status}: ${String(detail).slice(0, 300)}`,
      );
    }
    throw pesanDariStatus(respons.status, detail);
  }

  const balasan = ambilTeksKandidat(hasil);
  return parseCaption(balasan);
}

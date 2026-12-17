// Chatbot pelanggan (POST /api/chat) TANPA AI: jawaban dari aturan kata kunci, gratis dan tanpa API key.
// - Harga TIDAK dihitung di sini: bot memanggil buatPenawaran(), perhitungan resmi yang sama dengan /api/quote.
// - Bot tidak punya akses ke data mitra, bagi hasil, pesanan, atau pembayaran.
import harga from '../public/data/harga.json' with { type: 'json' };
import usaha from '../public/data/usaha.json' with { type: 'json' };
import { InputError } from './errors.js';
import { validasiPenawaran } from './validate.js';
import { cariArea, daftarNamaArea } from './distance.js';

const MAKS_RIWAYAT = 12; // pesan terakhir yang dibaca
const MAKS_KARAKTER = 500; // per pesan pelanggan
const BATAS_PER_IP = { pesan: 60, menit: 10 }; // pembatas sederhana per isolate Worker

const rupiah = (n) => `Rp${Number(n).toLocaleString('id-ID')}`;
const KODE_UKURAN = Object.keys(harga.ukuran);

/* ---------- Tombol saran (quick reply) ---------- */

const S = {
  harga: 'Cek harga',
  ukuran: 'Ukuran mana yang cocok?',
  bayar: 'Cara bayar',
  area: 'Area layanan',
  batal: 'Ganti jadwal / batal',
  akun: 'Perlu akun?',
  wa: 'Chat admin',
};
const SARAN_AWAL = [S.harga, S.ukuran, S.bayar, S.area, S.wa];

/* ---------- Pengenalan maksud ---------- */

const normal = (s) => ` ${String(s).toLowerCase().replace(/->|→|–|—/g, ' ke ').replace(/[^a-z0-9]+/g, ' ').trim()} `;
const ada = (teks, kata) => kata.some((k) => teks.includes(` ${k} `));

const MAKSUD = [
  ['terima_kasih', ['makasih', 'terima kasih', 'trims', 'thanks', 'thank you', 'tengkyu', 'oke makasih']],
  ['wa', ['wa', 'whatsapp', 'admin', 'kontak', 'hubungi', 'cs', 'telepon', 'telpon', 'nomor']],
  ['batal', ['batal', 'cancel', 'ganti jadwal', 'reschedule', 'undur', 'refund', 'dibatalkan', 'pindah jadwal']],
  ['akun', ['akun', 'daftar', 'login', 'masuk', 'register', 'password', 'sandi', 'kata sandi']],
  ['bayar', ['bayar', 'pembayaran', 'qris', 'transfer', 'va', 'virtual account', 'e wallet', 'ewallet', 'gopay', 'ovo', 'dana', 'shopeepay', 'dp', 'bayar muka', 'lunas', 'cash', 'tunai']],
  ['tenaga', ['tenaga', 'kuli', 'angkat', 'lantai', 'tangga', 'lift', 'bantu angkat']],
  ['harga', ['harga', 'biaya', 'tarif', 'ongkos', 'berapa', 'mahal', 'murah', 'cek harga', 'estimasi', 'pricelist']],
  ['ukuran', ['ukuran', 'kasur', 'lemari', 'kulkas', 'meja', 'kursi', 'rak', 'dus', 'kardus', 'koper', 'muat', 'barang', 'kipas', 'tv', 'mesin cuci', 'kamar']],
  ['jam', ['jam', 'buka', 'tutup', 'operasional', 'libur', 'hari minggu']],
  ['area', ['area', 'wilayah', 'daerah', 'kecamatan', 'jangkauan', 'luar kota', 'melayani', 'layanan']],
  ['sapaan', ['halo', 'hallo', 'hai', 'hi', 'hello', 'pagi', 'siang', 'sore', 'malam', 'permisi', 'assalamualaikum', 'misi', 'p']],
];

function kenaliMaksud(teks) {
  for (const [nama, kata] of MAKSUD) if (ada(teks, kata)) return nama;
  return null;
}

/** Cari rute "X ke Y" yang kedua areanya dikenali. */
function cariRute(teksAsli) {
  const teks = normal(teksAsli);
  const pemisah = [' ke ', ' sampai ', ' menuju ', ' tujuan '];
  for (const p of pemisah) {
    let i = teks.indexOf(p);
    while (i !== -1) {
      const asal = cariArea(teks.slice(0, i));
      const tujuan = cariArea(teks.slice(i + p.length));
      if (asal && tujuan) return { asal, tujuan };
      i = teks.indexOf(p, i + 1);
    }
  }
  return null;
}

function cariUkuran(teks) {
  for (const kode of KODE_UKURAN) {
    if (ada(teks, [kode, harga.ukuran[kode].label.toLowerCase()])) return kode;
  }
  return null;
}

/* ---------- Jawaban ---------- */

function jawabUkuran() {
  const daftar = KODE_UKURAN.map((k) => `• ${harga.ukuran[k].label} (${harga.ukuran[k].keterangan}): mulai ${rupiah(harga.ukuran[k].harga_dasar)}`).join('\n');
  return {
    balasan: `Panduan memilih ukuran (perkiraan):\n${daftar}\n\nBarang sedikit, muat 1 dus atau koper: Kecil.\nIsi kamar kos tanpa lemari atau kasur besar (beberapa dus, rak, kasur lipat, kipas): Sedang.\nIsi kamar lengkap dengan kasur, lemari, meja, atau kulkas: Besar.\n\nKalau ragu di antara dua ukuran, pilih yang lebih besar atau tanya admin lewat WhatsApp.`,
    saran: [S.harga, S.bayar, S.wa],
  };
}

function jawabBiayaTambahan() {
  const t = harga.tenaga_angkut;
  const l = harga.lantai_tanpa_lift;
  return {
    balasan: `Biaya tambahan (opsional):\n• Tenaga angkut: ${rupiah(t.tarif_per_orang)} per orang, maksimal ${t.maksimal_orang} orang.\n• Lantai tanpa lift: ${rupiah(l.tarif_per_lantai)} per lantai (total lantai di asal dan tujuan).\n\nKeduanya bisa dipilih di Form Pesan, totalnya langsung muncul.`,
    saran: [S.harga, S.ukuran],
  };
}

function jawabAwalHarga() {
  const j = harga.jarak;
  return {
    balasan: `Harga = harga dasar ukuran + biaya jarak (${j.batas_minimum_km} km pertama gratis, selanjutnya ${rupiah(j.tarif_per_km)}/km) + tenaga angkut dan lantai (opsional).\n\nBiar aku hitungkan, tulis rute dan ukurannya, contoh:\n"Tembalang ke Banyumanik sedang"`,
    saran: ['Tembalang ke Banyumanik sedang', 'Banyumanik ke Gunungpati kecil', S.ukuran],
  };
}

async function jawabHarga(rute, ukuran, buatPenawaran, env) {
  const alamat = (area) => `Kecamatan ${area.nama}, Semarang`;
  const hitung = (kode) => buatPenawaran(
    validasiPenawaran({ asal: alamat(rute.asal), tujuan: alamat(rute.tujuan), ukuran: kode, tenaga: 0, lantai: 0 }, harga),
    env,
  );

  if (ukuran) {
    const p = await hitung(ukuran);
    const rincian = p.rincian.map((r) => `• ${r.label}: ${rupiah(r.jumlah)}`).join('\n');
    return {
      balasan: `Estimasi ${p.area_asal} → ${p.area_tujuan} (±${p.jarak_km} km), ukuran ${harga.ukuran[ukuran].label}:\n${rincian}\n\nTotal ${rupiah(p.total)}\nBayar muka sekarang ${rupiah(p.bayar_muka)}, sisa ${rupiah(p.sisa)} saat barang sampai.\n\nBelum termasuk tenaga angkut dan lantai tanpa lift. Angka final tampil di form sebelum bayar.`,
      saran: [S.bayar, 'Biaya tenaga angkut', S.wa],
      isi_form: { asal: alamat(rute.asal), tujuan: alamat(rute.tujuan), ukuran },
    };
  }

  const hasil = [];
  for (const kode of KODE_UKURAN) hasil.push([kode, await hitung(kode)]);
  const p0 = hasil[0][1];
  const daftar = hasil.map(([kode, p]) => `• ${harga.ukuran[kode].label}: total ${rupiah(p.total)} (bayar muka ${rupiah(p.bayar_muka)})`).join('\n');
  const nama = (a) => a.nama;
  return {
    balasan: `Estimasi ${p0.area_asal} → ${p0.area_tujuan} (±${p0.jarak_km} km):\n${daftar}\n\nBelum termasuk tenaga angkut dan lantai tanpa lift. Mau pakai ukuran yang mana?`,
    saran: KODE_UKURAN.map((k) => `${nama(rute.asal)} ke ${nama(rute.tujuan)} ${k}`).concat(S.ukuran),
  };
}

function jawabStatis(maksud) {
  const j = harga.jarak;
  switch (maksud) {
    case 'sapaan':
      return { balasan: `Halo! Aku asisten ${usaha.nama_usaha}. Mau cek harga pindahan, tanya ukuran barang, atau cara bayar? Pilih tombol di bawah atau ketik pertanyaanmu.`, saran: SARAN_AWAL };
    case 'terima_kasih':
      return { balasan: 'Sama-sama! Kalau sudah siap, langsung isi Form Pesan ya. Semoga pindahannya lancar 🙌', saran: [S.harga, S.wa] };
    case 'ukuran':
      return jawabUkuran();
    case 'tenaga':
      return jawabBiayaTambahan();
    case 'bayar':
      return {
        balasan: `Pembayarannya dua tahap:\n1. Bayar muka ${harga.bayar_muka_persen}% saat pesan, lewat QRIS, virtual account bank, atau e-wallet (jendela Midtrans muncul setelah klik "Bayar Muka").\n2. Sisanya dibayar langsung ke tim saat barang sudah sampai.\n\nSetelah bayar muka, kamu dapat kode pesanan dan tombol untuk kirim detail ke WhatsApp admin.`,
        saran: [S.akun, S.batal, S.harga],
      };
    case 'akun':
      return {
        balasan: 'Cek harga bisa tanpa akun. Untuk bayar muka, kamu perlu daftar sekali dengan email dan kata sandi (menu "Masuk" di atas). Semua pesananmu tersimpan di menu "Pesanan saya".\n\nJangan pernah kirim kata sandi lewat chat ya.',
        saran: [S.harga, S.bayar],
      };
    case 'batal':
      return {
        balasan: 'Untuk ganti jadwal atau batal, hubungi admin lewat WhatsApp secepatnya dan sebutkan kode pesananmu. Kebijakan pengembalian bayar muka dijelaskan langsung oleh admin.',
        saran: [S.wa, S.bayar],
      };
    case 'area':
      return {
        balasan: `Kami melayani pindahan di Kota Semarang: ${daftarNamaArea().join(', ')}.\n\nJarak diestimasi dari kecamatan asal dan tujuan. ${j.batas_minimum_km} km pertama sudah termasuk harga dasar.`,
        saran: [S.harga, S.wa],
      };
    case 'jam':
      return { balasan: `Jam layanan: ${usaha.jam_layanan}. Pesanan online bisa dibuat kapan saja, jadwal angkut dikonfirmasi admin lewat WhatsApp.`, saran: [S.harga, S.wa] };
    case 'wa':
      return {
        balasan: `Admin bisa dihubungi lewat WhatsApp di wa.me/${usaha.whatsapp} (atau tombol "Chat WhatsApp" di bagian bawah halaman).`,
        saran: [S.harga, S.ukuran],
      };
    case 'harga':
      return jawabAwalHarga();
    default:
      return {
        balasan: 'Maaf, aku belum paham pertanyaan itu 🙏 Aku bisa bantu cek harga (contoh: "Tembalang ke Banyumanik sedang"), memilih ukuran barang, cara bayar, dan area layanan. Untuk hal lain, chat admin lewat WhatsApp ya.',
        saran: SARAN_AWAL,
      };
  }
}

/* ---------- Validasi riwayat dari browser ---------- */

/** Ambil teks pesan pelanggan (terbaru di akhir). Riwayat hanya teks. */
export function validasiRiwayat(body) {
  const daftar = Array.isArray(body && body.pesan) ? body.pesan.slice(-MAKS_RIWAYAT) : [];
  const pesanUser = [];
  for (const p of daftar) {
    if (!p || p.peran !== 'user' || typeof p.teks !== 'string') continue;
    const teks = p.teks.trim();
    if (!teks) continue;
    if (teks.length > MAKS_KARAKTER) throw new InputError(`Pesan maksimal ${MAKS_KARAKTER} karakter.`, 'pesan');
    pesanUser.push(teks);
  }
  const terakhir = daftar.length ? daftar[daftar.length - 1] : null;
  if (!pesanUser.length || !terakhir || terakhir.peran !== 'user') throw new InputError('Tulis pertanyaan dulu.', 'pesan');
  return pesanUser;
}

/* ---------- Pembatas sederhana per IP ---------- */

const pemakaian = new Map();
export function cekBatas(ip, now = Date.now()) {
  const jendela = BATAS_PER_IP.menit * 60 * 1000;
  const catatan = pemakaian.get(ip);
  if (!catatan || now - catatan.mulai > jendela) {
    pemakaian.set(ip, { mulai: now, jumlah: 1 });
    if (pemakaian.size > 5000) pemakaian.clear();
    return true;
  }
  catatan.jumlah += 1;
  return catatan.jumlah <= BATAS_PER_IP.pesan;
}

/* ---------- Handler ---------- */

/**
 * @returns {Promise<{status: number, data: {balasan: string, saran: string[], isi_form: object|null}}>}
 */
export async function handleChat(body, env, buatPenawaran, ip = 'tanpa-ip') {
  if (!cekBatas(ip)) return { status: 429, data: { error: 'Terlalu banyak pesan. Coba lagi beberapa menit lagi atau chat WhatsApp kami.' } };

  const pesanUser = validasiRiwayat(body);
  const terbaru = pesanUser[pesanUser.length - 1];
  const teks = normal(terbaru);

  // Rute di pesan terbaru menang; ukuran boleh disebut di pesan sebelumnya.
  const rute = cariRute(terbaru);
  let hasil;
  if (rute) {
    let ukuran = cariUkuran(teks);
    if (!ukuran) {
      for (let i = pesanUser.length - 2; i >= 0 && i >= pesanUser.length - 3 && !ukuran; i -= 1) ukuran = cariUkuran(normal(pesanUser[i]));
    }
    hasil = await jawabHarga(rute, ukuran, buatPenawaran, env);
  } else {
    let maksud = kenaliMaksud(teks);
    // "sedang"/"besar" saja setelah bertanya harga: pakai rute dari pesan sebelumnya.
    const ukuran = cariUkuran(teks);
    if (ukuran && (!maksud || maksud === 'harga' || maksud === 'ukuran')) {
      for (let i = pesanUser.length - 2; i >= 0 && i >= pesanUser.length - 4; i -= 1) {
        const r = cariRute(pesanUser[i]);
        if (r) { hasil = await jawabHarga(r, ukuran, buatPenawaran, env); break; }
      }
    }
    if (!hasil) {
      // Satu area saja disebut: minta tujuannya.
      if (!maksud && cariArea(teks)) maksud = 'harga';
      hasil = jawabStatis(maksud);
    }
  }

  return {
    status: 200,
    data: { balasan: hasil.balasan, saran: hasil.saran || [], isi_form: hasil.isi_form || null },
  };
}

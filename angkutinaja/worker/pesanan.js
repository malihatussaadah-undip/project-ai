// Pesanan, pembayaran, dan halaman admin/mitra. Semua nominal dihitung & disimpan oleh server.
import harga from '../public/data/harga.json' with { type: 'json' };
import dataMitra from './data/mitra.json' with { type: 'json' };
import { InputError } from './errors.js';
import { hitungHarga, hitungBagiHasil } from './pricing.js';
import { estimasiJarak } from './distance.js';
import { validasiPesanan } from './validate.js';
import { buatTransaksiSnap, cekStatusTransaksi, statusSederhana, verifikasiNotifikasi } from './midtrans.js';
import { db, eq } from './supabase.js';
import { AksesError } from './auth.js';

export const POLA_ORDER_ID = /^PKS-\d{8}-[A-Z2-9]{6}$/;
const POLA_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Kolom yang boleh dilihat pelanggan: tanpa mitra_id dan tanpa bagi hasil.
const KOLOM_PELANGGAN = 'id,status,nama,whatsapp,asal,tujuan,area_asal,area_tujuan,jarak_km,tanggal,jam,ukuran_label,'
  + 'tenaga,lantai,catatan,rincian,total,bayar_muka,sisa,metode_bayar,dibuat,dibayar,selesai';

export function catatLog(jenis, data) {
  console.log(JSON.stringify({ log: jenis, waktu: new Date().toISOString(), ...data }));
}

/** Order ID unik: PKS-YYYYMMDD-XXXXXX (6 karakter acak, ~1 miliar kombinasi per hari). */
export function buatOrderId(now = Date.now()) {
  const tgl = new Date(now + 7 * 3600 * 1000).toISOString().slice(0, 10).replace(/-/g, '');
  const huruf = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const acak = crypto.getRandomValues(new Uint8Array(6));
  return `PKS-${tgl}-${[...acak].map((b) => huruf[b % huruf.length]).join('')}`;
}

/** Hitung penawaran: jarak (server) + harga (server). */
export async function buatPenawaran(input, env) {
  const jarak = await estimasiJarak(input.asal, input.tujuan, env);
  const h = hitungHarga(harga, { ukuran: input.ukuran, jarakKm: jarak.km, tenaga: input.tenaga, lantai: input.lantai });
  return {
    jarak_km: jarak.km,
    jarak_sumber: jarak.sumber,
    area_asal: jarak.area_asal,
    area_tujuan: jarak.area_tujuan,
    ...h,
  };
}

function cekOrderId(id) {
  if (!POLA_ORDER_ID.test(id)) throw new InputError('Kode pesanan tidak valid.');
  return id;
}

async function ambilPesanan(env, id, kolom = '*') {
  const [row] = await db(env, 'GET', `pesanan?select=${kolom}&id=${eq(cekOrderId(id))}`);
  return row || null;
}

/** Ringkasan untuk browser pelanggan (format sama seperti sebelumnya). */
function ringkasanPelanggan(r) {
  return {
    order_id: r.id,
    status: r.status,
    nama: r.nama,
    whatsapp: r.whatsapp,
    asal: r.asal,
    tujuan: r.tujuan,
    area_asal: r.area_asal,
    area_tujuan: r.area_tujuan,
    jarak_km: Number(r.jarak_km),
    tanggal: r.tanggal,
    jam: r.jam,
    ukuran: r.ukuran_label,
    tenaga: r.tenaga,
    lantai: r.lantai,
    catatan: r.catatan,
    rincian: r.rincian,
    total: r.total,
    bayar_muka: r.bayar_muka,
    sisa: r.sisa,
    metode: r.metode_bayar || null,
    dibuat: r.dibuat,
    dibayar: r.dibayar || null,
    selesai: r.selesai || null,
  };
}

/* ---------- Checkout (wajib login) ---------- */

export async function handleCheckout(body, env, profil) {
  const pesanan = validasiPesanan(body, harga);
  const penawaran = await buatPenawaran(pesanan, env);
  const u = harga.ukuran[pesanan.ukuran];
  const id = buatOrderId();

  const [row] = await db(env, 'POST', 'pesanan', {
    id,
    pelanggan_id: profil.id,
    status: 'menunggu',
    nama: pesanan.nama,
    whatsapp: pesanan.whatsapp,
    asal: pesanan.asal,
    tujuan: pesanan.tujuan,
    area_asal: penawaran.area_asal,
    area_tujuan: penawaran.area_tujuan,
    jarak_km: penawaran.jarak_km,
    tanggal: pesanan.tanggal,
    jam: pesanan.jam,
    ukuran: pesanan.ukuran,
    ukuran_label: `${u.label} (${u.keterangan})`,
    tenaga: pesanan.tenaga,
    lantai: pesanan.lantai,
    catatan: pesanan.catatan,
    rincian: penawaran.rincian,
    total: penawaran.total,
    bayar_muka: penawaran.bayar_muka,
    sisa: penawaran.sisa,
  });

  const potong = (s, n) => String(s).slice(0, n);
  let snap;
  try {
    snap = await buatTransaksiSnap(env, {
      transaction_details: { order_id: id, gross_amount: penawaran.bayar_muka },
      item_details: [{
        id: `DP-${pesanan.ukuran}`,
        price: penawaran.bayar_muka,
        quantity: 1,
        name: potong(`Bayar muka ${penawaran.bayar_muka_persen}% angkut ${u.label}`, 50),
      }],
      customer_details: { first_name: potong(pesanan.nama, 50), phone: pesanan.whatsapp, email: profil.email || undefined },
    });
  } catch (err) {
    await db(env, 'PATCH', `pesanan?id=${eq(id)}`, { status: 'gagal' }).catch(() => {});
    throw err;
  }

  catatLog('PESANAN_DIBUAT', { order_id: id, pelanggan_id: profil.id, total: penawaran.total, bayar_muka: penawaran.bayar_muka });
  return { token: snap.token, pesanan: { ...ringkasanPelanggan(row), bayar_muka_persen: penawaran.bayar_muka_persen } };
}

/* ---------- Sinkron status dengan Midtrans ---------- */

/**
 * Terapkan status Midtrans ke baris pesanan. Status hanya bergerak maju:
 * menunggu/gagal -> lunas | gagal | dibatalkan; lunas -> dibatalkan (refund). 'selesai' tidak diubah.
 */
async function sinkronStatus(env, row, tx) {
  const s = statusSederhana(tx);
  const dibayar = Math.round(Number(tx.gross_amount));
  let baru = null;
  if (s === 'lunas' && (row.status === 'menunggu' || row.status === 'gagal')) {
    if (dibayar !== row.bayar_muka) {
      catatLog('NOMINAL_TIDAK_COCOK', { order_id: row.id, tercatat: row.bayar_muka, dibayar: tx.gross_amount });
      return row.status;
    }
    baru = { status: 'lunas', dibayar: new Date().toISOString(), metode_bayar: tx.payment_type || null };
  } else if ((s === 'gagal' || s === 'dibatalkan') && row.status === 'menunggu') {
    baru = { status: s };
  } else if (s === 'dibatalkan' && row.status === 'lunas') {
    baru = { status: 'dibatalkan' };
  }
  if (!baru) return row.status;
  // Filter status lama mencegah dua notifikasi bersamaan menimpa satu sama lain.
  const hasil = await db(env, 'PATCH', `pesanan?id=${eq(row.id)}&status=${eq(row.status)}`, baru);
  if (hasil.length) catatLog(baru.status === 'lunas' ? 'PESANAN_LUNAS' : 'STATUS_PEMBAYARAN', { order_id: row.id, status: baru.status, metode: tx.payment_type });
  return hasil.length ? baru.status : (await ambilPesanan(env, row.id, 'status')).status;
}

export async function handleStatus(id, env, profil) {
  const row = await ambilPesanan(env, id);
  // Pesanan orang lain dianggap tidak ada (tidak membocorkan kode yang valid).
  if (!row || (row.pelanggan_id !== profil.id && profil.peran !== 'admin')) throw new AksesError('Pesanan tidak ditemukan.', 404);
  let status = row.status;
  if (status === 'menunggu' || status === 'gagal') status = await sinkronStatus(env, row, await cekStatusTransaksi(env, row.id));
  return { order_id: row.id, status, metode: row.metode_bayar || null };
}

export async function handleNotifikasi(n, env) {
  if (!(await verifikasiNotifikasi(env, n))) {
    catatLog('NOTIFIKASI_DITOLAK', { order_id: n && n.order_id });
    return { status: 403, data: { ok: false } };
  }
  const row = POLA_ORDER_ID.test(n.order_id) ? await ambilPesanan(env, n.order_id) : null;
  if (!row) {
    catatLog('NOTIFIKASI_TANPA_PESANAN', { order_id: n.order_id });
    return { status: 200, data: { ok: true } };
  }
  // Jangan percaya isi notifikasi begitu saja: cek ulang ke API Midtrans.
  await sinkronStatus(env, row, await cekStatusTransaksi(env, row.id));
  return { status: 200, data: { ok: true } };
}

/* ---------- Pelanggan ---------- */

export async function handlePesananSaya(env, profil) {
  const rows = await db(env, 'GET', `pesanan?select=${KOLOM_PELANGGAN}&pelanggan_id=${eq(profil.id)}&order=dibuat.desc&limit=50`);
  return { pesanan: rows.map(ringkasanPelanggan) };
}

/* ---------- Admin ---------- */

function persenMitra(m) {
  return m && Number.isInteger(m.mitra_persen) ? m.mitra_persen : dataMitra.bagi_hasil_default.mitra_persen;
}

async function daftarMitra(env) {
  return db(env, 'GET', 'profiles?select=id,email,nama,whatsapp,mitra_persen&peran=eq.mitra&order=nama.asc');
}

const STATUS = ['menunggu', 'lunas', 'gagal', 'dibatalkan', 'selesai'];

export async function handleAdminPesanan(url, env) {
  const status = url.searchParams.get('status') || '';
  if (status && !STATUS.includes(status)) throw new InputError('Status tidak dikenal.');
  const filter = status ? `&status=${eq(status)}` : '';
  const [rows, mitra] = await Promise.all([
    db(env, 'GET', `pesanan?select=*${filter}&order=dibuat.desc&limit=200`),
    daftarMitra(env),
  ]);
  const petaMitra = new Map(mitra.map((m) => [m.id, m]));
  return {
    bagi_hasil_default: dataMitra.bagi_hasil_default,
    mitra: mitra.map((m) => ({ ...m, mitra_persen: persenMitra(m) })),
    pesanan: rows.map((r) => {
      const m = r.mitra_id ? petaMitra.get(r.mitra_id) : null;
      return {
        ...ringkasanPelanggan(r),
        mitra: m ? { id: m.id, nama: m.nama, whatsapp: m.whatsapp } : null,
        bagi_hasil: hitungBagiHasil(r.total, r.sisa, persenMitra(m)),
      };
    }),
  };
}

export async function handleAdminTugaskan(id, body, env) {
  const row = await ambilPesanan(env, id, 'id,status');
  if (!row) throw new AksesError('Pesanan tidak ditemukan.', 404);
  if (!['menunggu', 'lunas'].includes(row.status)) throw new InputError('Mitra hanya bisa diatur untuk pesanan menunggu atau lunas.');
  let mitraId = null;
  if (body.mitra_id) {
    if (!POLA_UUID.test(String(body.mitra_id))) throw new InputError('Mitra tidak valid.');
    const [m] = await db(env, 'GET', `profiles?select=id&peran=eq.mitra&id=${eq(body.mitra_id)}`);
    if (!m) throw new InputError('Mitra tidak ditemukan.');
    mitraId = m.id;
  }
  await db(env, 'PATCH', `pesanan?id=${eq(row.id)}`, { mitra_id: mitraId });
  catatLog('MITRA_DITUGASKAN', { order_id: row.id, mitra_id: mitraId });
  return { ok: true };
}

export async function handleAdminStatus(id, body, env) {
  const row = await ambilPesanan(env, id, 'id,status');
  if (!row) throw new AksesError('Pesanan tidak ditemukan.', 404);
  const ke = body.status;
  const boleh = { selesai: ['lunas'], dibatalkan: ['menunggu', 'lunas'] };
  if (!boleh[ke]) throw new InputError('Status hanya bisa diubah ke selesai atau dibatalkan.');
  if (!boleh[ke].includes(row.status)) throw new InputError(`Pesanan berstatus ${row.status} tidak bisa diubah ke ${ke}.`);
  const ubah = { status: ke };
  if (ke === 'selesai') ubah.selesai = new Date().toISOString();
  const hasil = await db(env, 'PATCH', `pesanan?id=${eq(row.id)}&status=${eq(row.status)}`, ubah);
  if (!hasil.length) throw new InputError('Status pesanan baru saja berubah. Muat ulang halaman.');
  catatLog('STATUS_DIUBAH_ADMIN', { order_id: row.id, dari: row.status, ke });
  return { ok: true };
}

export async function handleAdminPengguna(url, env) {
  const q = (url.searchParams.get('q') || '').trim().toLowerCase().slice(0, 100);
  // Karakter khusus PostgREST dibuang supaya pencarian tidak bisa mengubah filter.
  const aman = q.replace(/[^a-z0-9@._+-]/g, '');
  const filter = aman ? `&email=ilike.${encodeURIComponent(`*${aman}*`)}` : '';
  const rows = await db(env, 'GET', `profiles?select=id,email,nama,whatsapp,peran,mitra_persen${filter}&order=dibuat.desc&limit=100`);
  return { pengguna: rows };
}

export async function handleAdminPeran(body, env, admin) {
  const email = String(body.email || '').trim().toLowerCase();
  if (!email || email.length > 254) throw new InputError('Isi email akun.', 'email');
  const peran = body.peran;
  if (!['pelanggan', 'mitra', 'admin'].includes(peran)) throw new InputError('Peran tidak dikenal.', 'peran');
  let mitraPersen = null;
  if (peran === 'mitra' && body.mitra_persen !== '' && body.mitra_persen !== undefined && body.mitra_persen !== null) {
    mitraPersen = Number(body.mitra_persen);
    if (!Number.isInteger(mitraPersen) || mitraPersen < 0 || mitraPersen > 100) throw new InputError('Persen mitra harus 0–100.', 'mitra_persen');
  }
  const [p] = await db(env, 'GET', `profiles?select=id,email,peran&email=${eq(email)}`);
  if (!p) throw new InputError('Akun dengan email itu belum terdaftar. Minta orangnya daftar dulu di website.', 'email');
  if (p.id === admin.id && peran !== 'admin') throw new InputError('Kamu tidak bisa mencabut peran admin akunmu sendiri.', 'peran');
  await db(env, 'PATCH', `profiles?id=${eq(p.id)}`, { peran, mitra_persen: peran === 'mitra' ? mitraPersen : null });
  catatLog('PERAN_DIUBAH', { oleh: admin.id, akun: p.id, dari: p.peran, ke: peran });
  return { ok: true };
}

/* ---------- Mitra ---------- */

export async function handleMitraTugas(env, mitra) {
  const rows = await db(env, 'GET', 'pesanan?select=id,status,nama,whatsapp,asal,tujuan,area_asal,area_tujuan,jarak_km,'
    + `tanggal,jam,ukuran_label,tenaga,lantai,catatan,total,sisa&mitra_id=${eq(mitra.id)}`
    + '&status=in.(lunas,selesai)&order=tanggal.asc&limit=100');
  const persen = persenMitra(mitra);
  return {
    tugas: rows.map((r) => {
      const b = hitungBagiHasil(r.total, r.sisa, persen);
      return {
        order_id: r.id,
        status: r.status,
        pelanggan: { nama: r.nama, whatsapp: r.whatsapp },
        asal: r.asal,
        tujuan: r.tujuan,
        jarak_km: Number(r.jarak_km),
        tanggal: r.tanggal,
        jam: r.jam,
        ukuran: r.ukuran_label,
        tenaga: r.tenaga,
        lantai: r.lantai,
        catatan: r.catatan,
        tagih_tunai: r.sisa,
        bagian_mitra: b.bagian_mitra,
        mitra_persen: b.mitra_persen,
        transfer_pemilik_ke_mitra: b.transfer_pemilik_ke_mitra,
      };
    }),
  };
}

export async function handleMitraSelesai(id, env, mitra) {
  const hasil = await db(env, 'PATCH', `pesanan?id=${eq(cekOrderId(id))}&mitra_id=${eq(mitra.id)}&status=eq.lunas`, {
    status: 'selesai', selesai: new Date().toISOString(),
  });
  if (!hasil.length) throw new InputError('Tugas tidak ditemukan atau sudah selesai.');
  catatLog('TUGAS_SELESAI', { order_id: id, mitra_id: mitra.id });
  return { ok: true };
}

// Sesi login lewat cookie HttpOnly: token Supabase tidak bisa dibaca JavaScript di browser.
import { InputError } from './errors.js';
import {
  AuthError, daftarAkun, masukAkun, segarkanSesi, userDariToken, keluarAkun, db, eq,
} from './supabase.js';
import { normalisasiWhatsapp } from './validate.js';

const COOKIE_AKSES = 'ak_akses';
const COOKIE_SEGAR = 'ak_segar';
const UMUR_SEGAR = 30 * 24 * 3600; // 30 hari

function bacaCookie(request) {
  const hasil = {};
  for (const bagian of (request.headers.get('Cookie') || '').split(';')) {
    const i = bagian.indexOf('=');
    if (i > 0) hasil[bagian.slice(0, i).trim()] = decodeURIComponent(bagian.slice(i + 1).trim());
  }
  return hasil;
}

function cookie(nama, nilai, umur, aman) {
  return `${nama}=${encodeURIComponent(nilai)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${umur}${aman ? '; Secure' : ''}`;
}

export function cookieSesi(sesi, aman) {
  return [
    cookie(COOKIE_AKSES, sesi.access_token, Math.max(60, sesi.expires_in - 60), aman),
    cookie(COOKIE_SEGAR, sesi.refresh_token, UMUR_SEGAR, aman),
  ];
}

export function cookieHapus(aman) {
  return [cookie(COOKIE_AKSES, '', 0, aman), cookie(COOKIE_SEGAR, '', 0, aman)];
}

async function profilDari(env, user) {
  const [p] = await db(env, 'GET', `profiles?select=id,email,nama,whatsapp,peran,mitra_persen&id=${eq(user.id)}`);
  // Trigger di database membuat profil; kalau belum ada (misalnya SQL belum dijalankan), buat di sini.
  if (p) return p;
  const [baru] = await db(env, 'POST', 'profiles', {
    id: user.id,
    email: user.email || '',
    nama: String((user.user_metadata && user.user_metadata.nama) || '').slice(0, 60),
    whatsapp: String((user.user_metadata && user.user_metadata.whatsapp) || '').slice(0, 20),
  });
  return baru;
}

/**
 * Baca sesi dari cookie. Token yang kedaluwarsa disegarkan otomatis.
 * ctx.cookies diisi cookie baru yang harus dikirim balik ke browser.
 * Mengembalikan profil { id, email, nama, whatsapp, peran, mitra_persen } atau null.
 */
export async function bacaSesi(request, env, ctx) {
  if (ctx.sesiDibaca) return ctx.profil;
  ctx.sesiDibaca = true;
  ctx.profil = null;
  const c = bacaCookie(request);
  let user = null;
  if (c[COOKIE_AKSES]) {
    user = await userDariToken(env, c[COOKIE_AKSES]);
    if (user) ctx.tokenAkses = c[COOKIE_AKSES];
  }
  if (!user && c[COOKIE_SEGAR]) {
    const sesi = await segarkanSesi(env, c[COOKIE_SEGAR]);
    if (sesi) {
      ctx.cookies.push(...cookieSesi(sesi, ctx.aman));
      ctx.tokenAkses = sesi.access_token;
      user = sesi.user || (await userDariToken(env, sesi.access_token));
    } else {
      ctx.cookies.push(...cookieHapus(ctx.aman));
    }
  }
  if (!user) return null;
  ctx.profil = await profilDari(env, user);
  return ctx.profil;
}

export class AksesError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

/** Wajib login (dan, kalau diberikan, salah satu peran). */
export async function wajibMasuk(request, env, ctx, ...peran) {
  const profil = await bacaSesi(request, env, ctx);
  if (!profil) throw new AksesError('Kamu belum masuk. Silakan masuk dulu.', 401);
  if (peran.length && !peran.includes(profil.peran)) throw new AksesError('Halaman ini bukan untuk akunmu.', 403);
  return profil;
}

export function akunPublik(p) {
  // Data yang aman ditampilkan ke pemilik akun. mitra_persen hanya untuk mitra/admin.
  const a = { email: p.email, nama: p.nama, whatsapp: p.whatsapp, peran: p.peran };
  if (p.peran !== 'pelanggan') a.mitra_persen = p.mitra_persen;
  return a;
}

/* ---------- Validasi isian akun ---------- */

const teks = (v) => (typeof v === 'string' ? v.trim().replace(/\s+/g, ' ') : '');

function validasiEmail(v) {
  const email = teks(v).toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new InputError('Alamat email tidak valid.', 'email');
  return email;
}

function validasiSandi(v, baru) {
  const sandi = typeof v === 'string' ? v : '';
  if (baru && (sandi.length < 8 || sandi.length > 72)) throw new InputError('Kata sandi 8–72 karakter.', 'sandi');
  if (!sandi || sandi.length > 72) throw new InputError('Isi kata sandi.', 'sandi');
  return sandi;
}

/* ---------- Handler /api/auth/* ---------- */

export async function handleDaftar(body, env, ctx, origin) {
  const nama = teks(body.nama);
  if (nama.length < 2 || nama.length > 60) throw new InputError('Nama 2–60 karakter.', 'nama');
  const whatsapp = normalisasiWhatsapp(body.whatsapp);
  if (!whatsapp) throw new InputError('Nomor WhatsApp tidak valid. Contoh: 081234567890.', 'whatsapp');
  const email = validasiEmail(body.email);
  const sandi = validasiSandi(body.sandi, true);

  const { sesi } = await daftarAkun(env, { email, sandi, nama, whatsapp, redirectTo: `${origin}/masuk.html` });
  if (!sesi) return { perlu_konfirmasi: true };
  ctx.cookies.push(...cookieSesi(sesi, ctx.aman));
  const profil = await profilDari(env, sesi.user);
  return { akun: akunPublik(profil) };
}

export async function handleMasuk(body, env, ctx) {
  const email = validasiEmail(body.email);
  const sandi = validasiSandi(body.sandi, false);
  const sesi = await masukAkun(env, { email, sandi });
  ctx.cookies.push(...cookieSesi(sesi, ctx.aman));
  const profil = await profilDari(env, sesi.user);
  return { akun: akunPublik(profil) };
}

/** Setelah klik link konfirmasi email, Supabase mengarahkan ke /masuk.html#access_token=...; token dipindah ke cookie. */
export async function handleSesiDariLink(body, env, ctx) {
  const akses = typeof body.access_token === 'string' ? body.access_token : '';
  const segar = typeof body.refresh_token === 'string' ? body.refresh_token : '';
  if (!akses || !segar || akses.length > 4096 || segar.length > 512) throw new InputError('Link login tidak valid.');
  const user = await userDariToken(env, akses);
  if (!user) throw new AuthError('Link sudah kedaluwarsa. Silakan masuk dengan email dan kata sandi.', 400);
  const expiresIn = Math.min(3600, Math.max(60, Number(body.expires_in) || 3600));
  ctx.cookies.push(...cookieSesi({ access_token: akses, refresh_token: segar, expires_in: expiresIn }, ctx.aman));
  const profil = await profilDari(env, user);
  return { akun: akunPublik(profil) };
}

export async function handleKeluar(request, env, ctx) {
  const c = bacaCookie(request);
  if (c[COOKIE_AKSES]) await keluarAkun(env, c[COOKIE_AKSES]);
  ctx.cookies.push(...cookieHapus(ctx.aman));
  return { ok: true };
}

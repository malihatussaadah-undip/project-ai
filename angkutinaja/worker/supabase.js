// Akses Supabase dari Worker lewat REST (tanpa SDK).
// - Auth (daftar, masuk, cek sesi) memakai kunci publik: SUPABASE_ANON_KEY (anon / publishable).
// - Database memakai SUPABASE_SERVICE_ROLE_KEY (service_role / secret). Kunci ini HANYA ada di
//   server (secret Cloudflare / .dev.vars) dan tidak pernah dikirim ke browser.
import { InputError } from './errors.js';

function urlDasar(env) {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('SUPABASE_URL / SUPABASE_ANON_KEY / SUPABASE_SERVICE_ROLE_KEY belum diisi (lihat README).');
  }
  return env.SUPABASE_URL.replace(/\/+$/, '');
}

export function supabaseSiap(env) {
  return Boolean(env.SUPABASE_URL && env.SUPABASE_ANON_KEY && env.SUPABASE_SERVICE_ROLE_KEY);
}

/** Kunci gaya lama (JWT "eyJ...") boleh dikirim sebagai Bearer; kunci baru (sb_...) hanya lewat header apikey. */
function headerKunci(kunci) {
  const h = { apikey: kunci };
  if (kunci.startsWith('eyJ')) h.Authorization = `Bearer ${kunci}`;
  return h;
}

/** Error dari Supabase Auth -> pesan untuk pengguna. */
export class AuthError extends Error {
  constructor(message, status = 400) {
    super(message);
    this.status = status;
  }
}

function pesanAuth(status, data) {
  const kode = data.error_code || data.code || data.error || '';
  const teks = String(data.msg || data.message || data.error_description || '').toLowerCase();
  if (status === 429 || /rate_limit/.test(kode)) return new AuthError('Terlalu banyak percobaan. Coba lagi beberapa menit lagi.', 429);
  if (kode === 'email_not_confirmed' || teks.includes('not confirmed')) {
    return new AuthError('Email belum dikonfirmasi. Buka link konfirmasi yang dikirim ke emailmu.', 400);
  }
  if (kode === 'invalid_credentials' || kode === 'invalid_grant' || teks.includes('invalid login')) {
    return new AuthError('Email atau kata sandi salah.', 400);
  }
  if (kode === 'user_already_exists' || kode === 'email_exists' || teks.includes('already registered')) {
    return new AuthError('Email sudah terdaftar. Silakan masuk.', 400);
  }
  if (kode === 'weak_password') return new AuthError('Kata sandi terlalu lemah. Pakai minimal 8 karakter campuran huruf dan angka.', 400);
  if (kode === 'email_address_invalid' || kode === 'validation_failed') return new AuthError('Alamat email tidak valid.', 400);
  if (kode === 'signup_disabled') return new AuthError('Pendaftaran sedang ditutup.', 403);
  return null;
}

async function panggilAuth(env, path, { method = 'POST', body, token } = {}) {
  const dasar = urlDasar(env);
  const headers = { apikey: env.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${dasar}/auth/v1${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const data = res.status === 204 ? {} : await res.json().catch(() => ({}));
  return { res, data };
}

function sesiDari(data) {
  if (!data || !data.access_token || !data.refresh_token) return null;
  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_in: Number(data.expires_in) || 3600,
    user: data.user,
  };
}

/** Daftar akun. Mengembalikan { sesi } (konfirmasi email mati) atau { sesi: null } (perlu konfirmasi email). */
export async function daftarAkun(env, { email, sandi, nama, whatsapp, redirectTo }) {
  const q = redirectTo ? `?redirect_to=${encodeURIComponent(redirectTo)}` : '';
  const { res, data } = await panggilAuth(env, `/signup${q}`, {
    body: { email, password: sandi, data: { nama, whatsapp } },
  });
  if (!res.ok) throw pesanAuth(res.status, data) || new Error(`Supabase signup gagal (${res.status})`);
  return { sesi: sesiDari(data) };
}

export async function masukAkun(env, { email, sandi }) {
  const { res, data } = await panggilAuth(env, '/token?grant_type=password', { body: { email, password: sandi } });
  if (!res.ok) throw pesanAuth(res.status, data) || new Error(`Supabase login gagal (${res.status})`);
  const sesi = sesiDari(data);
  if (!sesi) throw new Error('Supabase login: sesi kosong');
  return sesi;
}

/** Tukar refresh token dengan sesi baru; null kalau refresh token sudah tidak berlaku. */
export async function segarkanSesi(env, refreshToken) {
  const { res, data } = await panggilAuth(env, '/token?grant_type=refresh_token', { body: { refresh_token: refreshToken } });
  if (res.status >= 500) throw new Error(`Supabase refresh gagal (${res.status})`);
  return res.ok ? sesiDari(data) : null;
}

/** User dari access token; null kalau token tidak berlaku. */
export async function userDariToken(env, accessToken) {
  const { res, data } = await panggilAuth(env, '/user', { method: 'GET', token: accessToken });
  if (res.status >= 500) throw new Error(`Supabase user gagal (${res.status})`);
  return res.ok && data && data.id ? data : null;
}

export async function keluarAkun(env, accessToken) {
  // Gagal logout di Supabase tidak menghalangi: cookie di browser tetap dihapus.
  try { await panggilAuth(env, '/logout', { token: accessToken }); } catch { /* abaikan */ }
}

/* ---------- Database (PostgREST) dengan service role ---------- */

/**
 * db(env, 'GET', 'pesanan?select=*&id=eq.X')
 * db(env, 'POST', 'pesanan', { ... })
 * db(env, 'PATCH', 'pesanan?id=eq.X', { status: 'lunas' })
 * Selalu mengembalikan array baris.
 */
export async function db(env, method, path, body) {
  const dasar = urlDasar(env);
  const headers = { ...headerKunci(env.SUPABASE_SERVICE_ROLE_KEY), Accept: 'application/json' };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    headers.Prefer = 'return=representation';
  }
  const res = await fetch(`${dasar}/rest/v1/${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (data && data.code === '23505') throw new InputError('Data sudah ada.');
    throw new Error(`Supabase DB ${method} ${path.split('?')[0]} gagal (${res.status}): ${data && (data.message || data.code)}`);
  }
  return Array.isArray(data) ? data : data ? [data] : [];
}

/** Nilai untuk filter PostgREST (eq.<nilai>), aman untuk dipakai di query string. */
export const eq = (v) => `eq.${encodeURIComponent(String(v))}`;

// Cloudflare Worker: API harga, login (Supabase), checkout Midtrans Snap, status bayar,
// halaman admin & mitra. File statis di public/ dilayani oleh Cloudflare Static Assets;
// request yang tidak cocok dengan file statis (misalnya /api/...) masuk ke sini.
import harga from '../public/data/harga.json' with { type: 'json' };
import { InputError } from './errors.js';
import { validasiPenawaran } from './validate.js';
import { urlMidtrans } from './midtrans.js';
import { handleChat } from './chat.js';
import { AuthError, supabaseSiap } from './supabase.js';
import {
  AksesError, bacaSesi, wajibMasuk, akunPublik, handleDaftar, handleMasuk, handleSesiDariLink, handleKeluar,
} from './auth.js';
import {
  catatLog, buatOrderId, buatPenawaran, handleCheckout, handleStatus, handleNotifikasi, handlePesananSaya,
  handleAdminPesanan, handleAdminTugaskan, handleAdminStatus, handleAdminPengguna, handleAdminPeran,
  handleMitraTugas, handleMitraSelesai,
} from './pesanan.js';

export { buatOrderId };

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

async function bacaJson(request) {
  try {
    return (await request.json()) || {};
  } catch {
    throw new InputError('Format data tidak valid.');
  }
}

/** Tambahkan cookie sesi (kalau ada) ke respons. */
function denganCookie(res, cookies) {
  if (!cookies.length) return res;
  const headers = [...res.headers].filter(([k]) => k.toLowerCase() !== 'set-cookie');
  for (const c of cookies) headers.push(['Set-Cookie', c]);
  return new Response(res.body, { status: res.status, headers });
}

async function rute(request, env, url, ctx) {
  const path = url.pathname;
  const m = request.method;
  const body = m === 'POST' ? await bacaJson(request) : null;

  if (path === '/api/config' && m === 'GET') {
    if (!env.MIDTRANS_CLIENT_KEY) throw new Error('MIDTRANS_CLIENT_KEY belum diisi (lihat README).');
    return json({ clientKey: env.MIDTRANS_CLIENT_KEY, snapJs: urlMidtrans(env).snapJs });
  }
  if (path === '/api/quote' && m === 'POST') {
    return json(await buatPenawaran(validasiPenawaran(body, harga), env));
  }
  if (path === '/api/chat' && m === 'POST') {
    const ip = request.headers.get('CF-Connecting-IP') || 'tanpa-ip';
    const hasil = await handleChat(body, env, buatPenawaran, ip);
    // Hanya jumlah token yang dicatat, bukan isi chat pelanggan.
    if (hasil.log) catatLog('CHAT', { token: hasil.log });
    return json(hasil.data, hasil.status);
  }
  // Semua rute di bawah ini butuh Supabase (login & database).
  if (!supabaseSiap(env)) {
    if (path === '/api/akun') return json({ masuk: false, aktif: false });
    throw new AksesError('Login & pemesanan belum aktif (Supabase belum diatur). Hubungi kami lewat WhatsApp.', 503);
  }

  if (path === '/api/midtrans/notification' && m === 'POST') {
    const hasil = await handleNotifikasi(body, env);
    return json(hasil.data, hasil.status);
  }

  // ---- Akun ----
  if (path === '/api/akun' && m === 'GET') {
    const profil = await bacaSesi(request, env, ctx);
    return json(profil ? { masuk: true, akun: akunPublik(profil) } : { masuk: false });
  }
  if (path === '/api/auth/daftar' && m === 'POST') return json(await handleDaftar(body, env, ctx, url.origin));
  if (path === '/api/auth/masuk' && m === 'POST') return json(await handleMasuk(body, env, ctx));
  if (path === '/api/auth/sesi' && m === 'POST') return json(await handleSesiDariLink(body, env, ctx));
  if (path === '/api/auth/keluar' && m === 'POST') return json(await handleKeluar(request, env, ctx));

  // ---- Pelanggan (wajib login) ----
  if (path === '/api/checkout' && m === 'POST') {
    const profil = await wajibMasuk(request, env, ctx);
    return json(await handleCheckout(body, env, profil));
  }
  const st = path.match(/^\/api\/order\/([^/]+)\/status$/);
  if (st && m === 'GET') {
    const profil = await wajibMasuk(request, env, ctx);
    return json(await handleStatus(decodeURIComponent(st[1]), env, profil));
  }
  if (path === '/api/pesanan-saya' && m === 'GET') {
    return json(await handlePesananSaya(env, await wajibMasuk(request, env, ctx)));
  }

  // ---- Admin ----
  if (path.startsWith('/api/admin/')) {
    const admin = await wajibMasuk(request, env, ctx, 'admin');
    if (path === '/api/admin/pesanan' && m === 'GET') return json(await handleAdminPesanan(url, env));
    const a = path.match(/^\/api\/admin\/pesanan\/([^/]+)\/(mitra|status)$/);
    if (a && m === 'POST') {
      const id = decodeURIComponent(a[1]);
      return json(a[2] === 'mitra' ? await handleAdminTugaskan(id, body, env) : await handleAdminStatus(id, body, env));
    }
    if (path === '/api/admin/pengguna' && m === 'GET') return json(await handleAdminPengguna(url, env));
    if (path === '/api/admin/pengguna/peran' && m === 'POST') return json(await handleAdminPeran(body, env, admin));
  }

  // ---- Mitra ----
  if (path.startsWith('/api/mitra/')) {
    const mitra = await wajibMasuk(request, env, ctx, 'mitra');
    if (path === '/api/mitra/tugas' && m === 'GET') return json(await handleMitraTugas(env, mitra));
    const t = path.match(/^\/api\/mitra\/tugas\/([^/]+)\/selesai$/);
    if (t && m === 'POST') return json(await handleMitraSelesai(decodeURIComponent(t[1]), env, mitra));
  }

  return json({ error: 'Endpoint tidak ditemukan.' }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (!path.startsWith('/api/')) return env.ASSETS.fetch(request);

    const ctx = { cookies: [], aman: url.protocol === 'https:' };
    let res;
    try {
      if (request.method === 'POST' && path !== '/api/midtrans/notification') {
        // Perlindungan CSRF: hanya terima JSON dari halaman kita sendiri.
        const asal = request.headers.get('Origin');
        if (asal && asal !== url.origin) return json({ error: 'Asal permintaan tidak diizinkan.' }, 403);
        if (!(request.headers.get('Content-Type') || '').toLowerCase().startsWith('application/json')) {
          return json({ error: 'Format data harus JSON.' }, 415);
        }
      }
      res = await rute(request, env, url, ctx);
    } catch (err) {
      if (err instanceof InputError) res = json({ error: err.message, field: err.field || null }, 400);
      else if (err instanceof AksesError) res = json({ error: err.message, perlu_masuk: err.status === 401 }, err.status);
      else if (err instanceof AuthError) res = json({ error: err.message }, err.status);
      else {
        console.error(JSON.stringify({ log: 'ERROR', path, pesan: String(err && err.message) }));
        res = json({ error: 'Terjadi gangguan di server. Coba lagi beberapa saat atau hubungi kami lewat WhatsApp.' }, 500);
      }
    }
    return denganCookie(res, ctx.cookies);
  },
};

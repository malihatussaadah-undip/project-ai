// Halaman masuk & daftar. Kata sandi dikirim ke Worker kita, diteruskan ke Supabase Auth;
// sesi disimpan sebagai cookie HttpOnly oleh server.
import { $, ambilJson, statusAkun, tujuanAman, keluar, NAMA_PERAN } from './akun.js';

const q = new URLSearchParams(location.search);
const pesan = $('#pesan');

function tampil(teks, jenis = 'galat') {
  pesan.textContent = teks;
  pesan.className = jenis === 'info' ? 'pesan pesan--info' : 'pesan';
  pesan.hidden = !teks;
}

function tujuan(akun) {
  const cadangan = akun && akun.peran === 'admin' ? '/admin.html' : akun && akun.peran === 'mitra' ? '/mitra.html' : '/';
  return tujuanAman(q.get('lanjut'), cadangan);
}

function pilihTab(mode) {
  const daftar = mode === 'daftar';
  $('#form-masuk').hidden = daftar;
  $('#form-daftar').hidden = !daftar;
  $('#tab-masuk').setAttribute('aria-selected', String(!daftar));
  $('#tab-daftar').setAttribute('aria-selected', String(daftar));
  $('#judul').textContent = daftar ? 'Daftar akun' : 'Masuk';
  document.title = `${daftar ? 'Daftar' : 'Masuk'} – Angkutinaja`;
}

function validasiBrowser(form) {
  for (const el of form.elements) {
    if (el.willValidate && !el.checkValidity()) {
      tampil(`${el.labels[0].textContent.trim()}: ${el.validationMessage}`);
      el.focus();
      return false;
    }
  }
  return true;
}

async function kirim(form, url) {
  tampil('');
  if (!validasiBrowser(form)) return null;
  const tombol = form.querySelector('[type=submit]');
  tombol.disabled = true;
  try {
    return await ambilJson(url, { method: 'POST', body: Object.fromEntries(new FormData(form)) });
  } catch (err) {
    tampil(err.message);
    if (err.field && form.elements[err.field]) form.elements[err.field].focus();
    return null;
  } finally {
    tombol.disabled = false;
  }
}

async function masuk(e) {
  e.preventDefault();
  const hasil = await kirim(e.target, '/api/auth/masuk');
  if (hasil) location.href = tujuan(hasil.akun);
}

async function daftar(e) {
  e.preventDefault();
  const hasil = await kirim(e.target, '/api/auth/daftar');
  if (!hasil) return;
  if (hasil.perlu_konfirmasi) {
    e.target.reset();
    pilihTab('masuk');
    tampil('Akun dibuat. Cek emailmu dan klik link konfirmasi, lalu masuk di sini. (Cek folder Spam kalau tidak ada.)', 'info');
    return;
  }
  location.href = tujuan(hasil.akun);
}

/** Link konfirmasi email dari Supabase kembali ke sini dengan token di bagian # URL. */
async function prosesLinkEmail() {
  if (!location.hash.includes('access_token=') && !location.hash.includes('error')) return false;
  const h = new URLSearchParams(location.hash.slice(1));
  history.replaceState(null, '', location.pathname + location.search); // jangan biarkan token di URL
  if (h.get('error')) {
    tampil(`Link tidak berlaku: ${h.get('error_description') || h.get('error')}. Silakan masuk atau minta link baru dengan daftar ulang.`);
    return false;
  }
  try {
    const hasil = await ambilJson('/api/auth/sesi', {
      method: 'POST',
      body: { access_token: h.get('access_token'), refresh_token: h.get('refresh_token'), expires_in: h.get('expires_in') },
    });
    location.replace(tujuan(hasil.akun));
    return true;
  } catch (err) {
    tampil(err.message);
    return false;
  }
}

async function mulai() {
  $('#tab-masuk').addEventListener('click', () => pilihTab('masuk'));
  $('#tab-daftar').addEventListener('click', () => pilihTab('daftar'));
  $('#form-masuk').addEventListener('submit', masuk);
  $('#form-daftar').addEventListener('submit', daftar);
  $('#tombol-keluar').addEventListener('click', keluar);
  pilihTab(q.get('mode') === 'daftar' ? 'daftar' : 'masuk');

  if (await prosesLinkEmail()) return;

  const s = await statusAkun;
  if (s.aktif === false) {
    $('#area-form').hidden = true;
    tampil('Login belum aktif. Pemilik website perlu mengatur Supabase (lihat README).');
    return;
  }
  if (s.masuk) {
    $('#area-form').hidden = true;
    $('#judul').textContent = 'Kamu sudah masuk';
    $('#teks-sudah-masuk').textContent = `Masuk sebagai ${s.akun.email} (${NAMA_PERAN[s.akun.peran]}).`;
    $('#lanjut-sudah-masuk').href = tujuan(s.akun);
    $('#sudah-masuk').hidden = false;
  }
}

mulai();

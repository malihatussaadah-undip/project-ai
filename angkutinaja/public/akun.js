// Fungsi bersama semua halaman: status login, menu akun di kepala halaman, format rupiah.
// Token login disimpan server sebagai cookie HttpOnly, jadi tidak ada token di JavaScript.

export const $ = (sel, akar = document) => akar.querySelector(sel);
export const rupiah = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);

export async function ambilJson(url, opsi = {}) {
  const o = { credentials: 'same-origin', ...opsi };
  if (o.body && typeof o.body !== 'string') {
    o.body = JSON.stringify(o.body);
    o.headers = { 'Content-Type': 'application/json', ...(o.headers || {}) };
  }
  const res = await fetch(url, o);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || `Gagal memuat (${res.status})`);
    err.field = data.field;
    err.status = res.status;
    err.perluMasuk = res.status === 401;
    throw err;
  }
  return data;
}

/** Halaman tujuan setelah login, hanya path di situs ini. */
export function tujuanAman(lanjut, cadangan = '/') {
  return typeof lanjut === 'string' && /^\/(?![/\\])/.test(lanjut) ? lanjut : cadangan;
}

export function urlMasuk(lanjut = location.pathname + location.search + location.hash, mode = '') {
  const q = new URLSearchParams({ lanjut });
  if (mode) q.set('mode', mode);
  return `/masuk.html?${q}`;
}

export const NAMA_PERAN = { pelanggan: 'Pelanggan', mitra: 'Mitra', admin: 'Admin' };

/** Promise status login: { masuk, akun?, aktif? }. Dipakai bersama oleh skrip halaman. */
export const statusAkun = ambilJson('/api/akun').catch(() => ({ masuk: false, galat: true }));

export async function keluar() {
  try { await ambilJson('/api/auth/keluar', { method: 'POST', body: {} }); } catch { /* tetap pindah halaman */ }
  location.href = '/';
}

function tautan(href, teks) {
  const li = document.createElement('li');
  const a = document.createElement('a');
  a.href = href;
  a.textContent = teks;
  li.append(a);
  return li;
}

/** Isi menu akun di <ul id="nav-akun">. */
async function pasangMenu() {
  const ul = document.getElementById('nav-akun');
  if (!ul) return;
  const s = await statusAkun;
  ul.innerHTML = '';
  if (!s.masuk) {
    if (s.aktif === false) return; // Supabase belum diatur: sembunyikan menu login
    ul.append(tautan(urlMasuk(), 'Masuk'), tautan(urlMasuk(undefined, 'daftar'), 'Daftar'));
    return;
  }
  const { peran } = s.akun;
  if (peran === 'admin') ul.append(tautan('/admin.html', 'Admin'));
  if (peran === 'mitra') ul.append(tautan('/mitra.html', 'Tugas saya'));
  ul.append(tautan('/pesanan.html', 'Pesanan saya'));
  const li = document.createElement('li');
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'tombol-teks';
  b.textContent = 'Keluar';
  b.addEventListener('click', keluar);
  li.append(b);
  ul.append(li);
}
pasangMenu();

/** Untuk halaman khusus: pastikan login & peran. Mengembalikan akun, atau null (pesan sudah ditampilkan). */
export async function wajibPeran(wadahPesan, ...peran) {
  const s = await statusAkun;
  if (!s.masuk) {
    if (s.aktif === false) {
      wadahPesan.textContent = 'Login belum aktif. Pemilik website perlu mengatur Supabase (lihat README).';
      wadahPesan.hidden = false;
      return null;
    }
    location.replace(urlMasuk());
    return null;
  }
  if (peran.length && !peran.includes(s.akun.peran)) {
    wadahPesan.textContent = `Halaman ini khusus ${peran.map((p) => NAMA_PERAN[p]).join('/')}. Kamu masuk sebagai ${NAMA_PERAN[s.akun.peran]}.`;
    wadahPesan.hidden = false;
    return null;
  }
  return s.akun;
}

export const NAMA_STATUS = {
  menunggu: 'Menunggu pembayaran',
  lunas: 'Bayar muka lunas',
  gagal: 'Pembayaran gagal',
  dibatalkan: 'Dibatalkan',
  selesai: 'Selesai',
};

export function lencanaStatus(status) {
  const s = document.createElement('span');
  s.className = `lencana lencana--${status}`;
  s.textContent = NAMA_STATUS[status] || status;
  return s;
}

/** Isi <dl> dari pasangan [label, nilai]. */
export function isiDetail(dl, pasangan) {
  dl.innerHTML = '';
  for (const [k, v] of pasangan) {
    if (v === null || v === undefined || v === '') continue;
    const dt = document.createElement('dt');
    dt.textContent = k;
    const dd = document.createElement('dd');
    if (v instanceof Node) dd.append(v); else dd.textContent = v;
    dl.append(dt, dd);
  }
}

export function teksWhatsapp(p, namaUsaha) {
  const baris = [
    `Halo ${namaUsaha}, saya sudah bayar muka pesanan angkut pindahan.`,
    '',
    `Kode pesanan: ${p.order_id}`,
    `Nama: ${p.nama}`,
    `WhatsApp: ${p.whatsapp}`,
    `Alamat asal: ${p.asal}`,
    `Alamat tujuan: ${p.tujuan}`,
    `Jadwal: ${p.tanggal} jam ${p.jam}`,
    `Ukuran barang: ${p.ukuran}`,
    `Tenaga angkut: ${p.tenaga} orang`,
    `Lantai tanpa lift: ${p.lantai}`,
    `Estimasi jarak: ${p.jarak_km} km`,
    `Total: ${rupiah(p.total)}`,
    `Sudah dibayar (bayar muka): ${rupiah(p.bayar_muka)}`,
    `Sisa saat barang sampai: ${rupiah(p.sisa)}`,
  ];
  if (p.catatan) baris.push(`Catatan: ${p.catatan}`);
  return baris.join('\n');
}

export const ambilUsaha = () => ambilJson('/data/usaha.json').catch(() => ({ nama_usaha: 'Angkutinaja', whatsapp: '' }));

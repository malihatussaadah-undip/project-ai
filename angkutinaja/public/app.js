// Frontend vanilla JS. Browser hanya menampilkan angka; semua perhitungan resmi ada di Worker.
import { $, rupiah, ambilJson, statusAkun, urlMasuk, teksWhatsapp } from './akun.js';

const KUNCI_DRAF = 'angkutinaja-draf-pesan';
let akun = null; // null = belum login
let loginAktif = true; // false kalau Supabase belum diatur di server

const form = $('#form-pesan');
const tombolBayar = $('#tombol-bayar');
const pesanForm = $('#pesan-form');

let harga = null;
let usaha = { nama_usaha: 'Angkutinaja', whatsapp: '' };
let penawaranTerakhir = null; // hasil /api/quote yang sedang ditampilkan
let nomorPermintaan = 0; // abaikan jawaban quote yang sudah usang
let pesananAktif = null; // ringkasan dari /api/checkout

/* ---------- Login & draf form ---------- */

function simpanDrafLaluMasuk() {
  try { sessionStorage.setItem(KUNCI_DRAF, JSON.stringify(Object.fromEntries(new FormData(form)))); } catch { /* abaikan */ }
  location.href = urlMasuk('/#pesan');
}

function pulihkanDraf() {
  let d = null;
  try {
    d = JSON.parse(sessionStorage.getItem(KUNCI_DRAF) || 'null');
    sessionStorage.removeItem(KUNCI_DRAF);
  } catch { /* abaikan */ }
  if (!d || typeof d !== 'object') return false;
  for (const [k, v] of Object.entries(d)) {
    const el = form.elements[k];
    if (!el || typeof v !== 'string') continue;
    if (el instanceof RadioNodeList || (el.length && !el.tagName)) {
      for (const r of el) r.checked = r.value === v;
    } else {
      el.value = v;
    }
  }
  return true;
}

function teksTombol() {
  if (!akun) return 'Masuk / daftar untuk bayar muka';
  return penawaranTerakhir ? `Bayar Muka ${rupiah(penawaranTerakhir.bayar_muka)}` : 'Bayar Muka';
}

function terapkanAkun(s) {
  akun = s.masuk ? s.akun : null;
  loginAktif = s.aktif !== false;
  const info = $('#info-akun');
  if (akun) {
    if (!form.elements.nama.value) form.elements.nama.value = akun.nama || '';
    if (!form.elements.whatsapp.value) form.elements.whatsapp.value = akun.whatsapp ? `0${akun.whatsapp.replace(/^62/, '')}` : '';
    info.textContent = `Kamu masuk sebagai ${akun.email}. Pesananmu tersimpan di menu "Pesanan saya".`;
    info.className = 'pesan pesan--info';
  } else {
    info.innerHTML = 'Untuk membayar, kamu perlu <a href="">masuk atau daftar</a> dulu. Harga tetap bisa dicek tanpa akun.';
    info.querySelector('a').href = urlMasuk('/#pesan');
    info.querySelector('a').addEventListener('click', (e) => { e.preventDefault(); simpanDrafLaluMasuk(); });
    info.className = 'pesan pesan--info';
  }
  info.hidden = s.aktif === false;
  tombolBayar.textContent = teksTombol();
}

function tampilPesan(teks, jenis = 'galat') {
  pesanForm.textContent = teks;
  pesanForm.className = jenis === 'info' ? 'pesan pesan--info' : 'pesan';
  pesanForm.hidden = !teks;
}

function tandaiField(nama) {
  form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
  if (!nama) return;
  const el = form.elements[nama];
  const target = el && (el.length && !el.tagName ? el[0] : el);
  if (target) {
    target.setAttribute('aria-invalid', 'true');
    target.focus();
  }
}

/* ---------- Data harga & usaha ---------- */

function renderHarga() {
  $('#tabel-ukuran').innerHTML = '';
  const pilihan = $('#pilihan-ukuran');
  pilihan.innerHTML = '';
  for (const [kode, u] of Object.entries(harga.ukuran)) {
    const tr = document.createElement('tr');
    tr.innerHTML = '<th scope="row"></th><td></td><td></td>';
    tr.children[0].textContent = u.label;
    tr.children[1].textContent = u.keterangan;
    tr.children[2].textContent = rupiah(u.harga_dasar);
    $('#tabel-ukuran').append(tr);

    const label = document.createElement('label');
    label.innerHTML = '<input type="radio" name="ukuran" required><span class="ikon-ukuran" aria-hidden="true"></span><span><strong></strong><small></small></span>';
    label.dataset.ukuran = kode;
    label.querySelector('input').value = kode;
    label.querySelector('strong').textContent = `${u.label} – ${rupiah(u.harga_dasar)}`;
    label.querySelector('small').textContent = u.keterangan;
    pilihan.append(label);
  }

  const j = harga.jarak;
  const t = harga.tenaga_angkut;
  const l = harga.lantai_tanpa_lift;
  const biaya = [
    `Jarak: ${j.batas_minimum_km} km pertama sudah termasuk harga dasar, selanjutnya ${rupiah(j.tarif_per_km)}/km.`,
    `Tenaga angkut (opsional): ${rupiah(t.tarif_per_orang)}/orang, maksimal ${t.maksimal_orang} orang.`,
    `Lantai tanpa lift (opsional): ${rupiah(l.tarif_per_lantai)}/lantai (dihitung total lantai di asal dan tujuan).`,
    `Bayar muka ${harga.bayar_muka_persen}% saat pesan, sisanya dibayar saat barang sampai.`,
  ];
  $('#daftar-biaya').innerHTML = '';
  for (const b of biaya) {
    const li = document.createElement('li');
    li.textContent = b;
    $('#daftar-biaya').append(li);
  }

  const tenaga = $('#tenaga');
  for (let i = 1; i <= t.maksimal_orang; i += 1) tenaga.add(new Option(`${i} orang (+${rupiah(i * t.tarif_per_orang)})`, String(i)));
  const lantai = $('#lantai');
  for (let i = 1; i <= l.maksimal_lantai; i += 1) lantai.add(new Option(`${i} lantai (+${rupiah(i * l.tarif_per_lantai)})`, String(i)));
  $('#persen-muka').textContent = `(${harga.bayar_muka_persen}%)`;
}

function renderUsaha() {
  document.querySelectorAll('[data-usaha="nama"]').forEach((el) => { el.textContent = usaha.nama_usaha; });
  document.querySelectorAll('[data-usaha="jam"]').forEach((el) => { el.textContent = usaha.jam_layanan; });
  if (usaha.whatsapp) $('#link-wa-kaki').href = `https://wa.me/${usaha.whatsapp}`;
}

/* ---------- Penawaran harga (dihitung server) ---------- */

function dataPenawaran() {
  const f = new FormData(form);
  return {
    asal: String(f.get('asal') || ''),
    tujuan: String(f.get('tujuan') || ''),
    ukuran: String(f.get('ukuran') || ''),
    tenaga: Number(f.get('tenaga') || 0),
    lantai: Number(f.get('lantai') || 0),
  };
}

function kosongkanPenawaran(info) {
  penawaranTerakhir = null;
  $('#rincian').innerHTML = '';
  $('#nilai-total').textContent = '–';
  $('#nilai-muka').textContent = '–';
  $('#nilai-sisa').textContent = '–';
  $('#info-jarak').textContent = info;
  tombolBayar.disabled = true;
}

function renderPenawaran(p) {
  penawaranTerakhir = p;
  $('#info-jarak').textContent = `Estimasi jarak ${p.area_asal} → ${p.area_tujuan}: ±${p.jarak_km} km.`;
  const ul = $('#rincian');
  ul.innerHTML = '';
  for (const r of p.rincian) {
    const li = document.createElement('li');
    li.innerHTML = '<span></span><span></span>';
    li.children[0].textContent = r.label;
    li.children[1].textContent = rupiah(r.jumlah);
    ul.append(li);
  }
  $('#nilai-total').textContent = rupiah(p.total);
  $('#nilai-muka').textContent = rupiah(p.bayar_muka);
  $('#nilai-sisa').textContent = rupiah(p.sisa);
  tombolBayar.disabled = false;
  tombolBayar.textContent = teksTombol();
}

async function perbaruiPenawaran({ tegas = false } = {}) {
  const d = dataPenawaran();
  if (d.asal.trim().length < 10 || d.tujuan.trim().length < 10 || !d.ukuran) {
    kosongkanPenawaran('Isi alamat asal, tujuan (minimal 10 karakter), dan ukuran barang untuk melihat harga.');
    if (tegas) tampilPesan('Lengkapi alamat asal, alamat tujuan, dan ukuran barang dulu.');
    return;
  }
  const nomor = ++nomorPermintaan;
  $('#info-jarak').textContent = 'Menghitung jarak dan harga…';
  tombolBayar.disabled = true;
  try {
    const p = await ambilJson('/api/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(d),
    });
    if (nomor !== nomorPermintaan) return;
    tampilPesan('');
    tandaiField(null);
    renderPenawaran(p);
  } catch (err) {
    if (nomor !== nomorPermintaan) return;
    kosongkanPenawaran(err.message);
    if (tegas) {
      tampilPesan(err.message);
      tandaiField(err.field);
    }
  }
}

let jedaKetik;
function jadwalkanPenawaran() {
  clearTimeout(jedaKetik);
  tombolBayar.disabled = true;
  jedaKetik = setTimeout(() => perbaruiPenawaran(), 700);
}

/* ---------- Midtrans Snap ---------- */

let janjiSnap = null;
function muatSnap() {
  if (window.snap) return Promise.resolve();
  if (janjiSnap) return janjiSnap;
  janjiSnap = ambilJson('/api/config').then((cfg) => new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = cfg.snapJs;
    s.dataset.clientKey = cfg.clientKey;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error('Gagal memuat halaman pembayaran. Periksa koneksi internet.'));
    document.head.append(s);
  })).catch((err) => {
    janjiSnap = null;
    throw err;
  });
  return janjiSnap;
}

async function cekStatus(orderId) {
  return ambilJson(`/api/order/${encodeURIComponent(orderId)}/status`);
}

function tampilHasil(p) {
  $('#kode-pesanan').textContent = p.order_id;
  const dl = $('#detail-pesanan');
  dl.innerHTML = '';
  const isi = [
    ['Jadwal', `${p.tanggal}, ${p.jam}`],
    ['Asal', p.asal],
    ['Tujuan', p.tujuan],
    ['Ukuran', p.ukuran],
    ['Total', rupiah(p.total)],
    ['Sudah dibayar', rupiah(p.bayar_muka)],
    ['Sisa', `${rupiah(p.sisa)} (dibayar saat barang sampai)`],
  ];
  for (const [k, v] of isi) {
    const dt = document.createElement('dt');
    dt.textContent = k;
    const dd = document.createElement('dd');
    dd.textContent = v;
    dl.append(dt, dd);
  }
  $('#tombol-wa').href = `https://wa.me/${usaha.whatsapp}?text=${encodeURIComponent(teksWhatsapp(p, usaha.nama_usaha))}`;
  form.hidden = true;
  const hasil = $('#hasil');
  hasil.hidden = false;
  hasil.focus();
  hasil.scrollIntoView({ block: 'start' });
}

async function konfirmasiLunas(p) {
  tampilPesan('Memeriksa status pembayaran…', 'info');
  try {
    const s = await cekStatus(p.order_id);
    if (s.status === 'lunas') {
      tampilPesan('');
      tampilHasil(p);
    } else if (s.status === 'menunggu') {
      tampilPesan(`Pembayaran ${p.order_id} belum diterima. Selesaikan pembayaran, lalu tekan "Bayar Muka" lagi untuk melanjutkan.`, 'info');
    } else {
      tampilPesan(`Pembayaran ${p.order_id} gagal atau dibatalkan. Silakan coba bayar lagi.`);
      pesananAktif = null;
    }
  } catch (err) {
    tampilPesan(`Status pembayaran belum bisa dicek (${err.message}). Simpan kode ${p.order_id} dan hubungi kami lewat WhatsApp.`);
  } finally {
    tombolBayar.disabled = !penawaranTerakhir;
  }
}

function bukaSnap(token, p) {
  window.snap.pay(token, {
    onSuccess: () => konfirmasiLunas(p),
    onPending: () => konfirmasiLunas(p),
    onError: () => {
      tampilPesan('Pembayaran gagal. Silakan coba lagi atau pilih metode lain.');
      pesananAktif = null;
      tombolBayar.disabled = false;
    },
    onClose: () => {
      tampilPesan('Jendela pembayaran ditutup sebelum selesai. Tekan "Bayar Muka" untuk mencoba lagi.', 'info');
      tombolBayar.disabled = false;
    },
  });
}

async function kirimPesanan(e) {
  e.preventDefault();
  tampilPesan('');
  tandaiField(null);
  if (!akun) {
    if (loginAktif) simpanDrafLaluMasuk();
    else tampilPesan('Pemesanan online belum aktif. Silakan pesan lewat WhatsApp kami.');
    return;
  }

  // Validasi bawaan browser dulu (server tetap memvalidasi ulang).
  for (const el of form.elements) {
    if (el.willValidate && !el.checkValidity()) {
      tampilPesan(`${el.labels && el.labels[0] ? el.labels[0].textContent.trim() : 'Isian'}: ${el.validationMessage}`);
      tandaiField(el.name);
      return;
    }
  }

  tombolBayar.disabled = true;
  try {
    await muatSnap();
    // Pesanan menunggu yang belum dibayar: buka lagi jendela bayarnya, jangan buat order baru.
    if (pesananAktif && pesananAktif.kunci === JSON.stringify(Object.fromEntries(new FormData(form)))) {
      bukaSnap(pesananAktif.token, pesananAktif.pesanan);
      return;
    }
    tampilPesan('Menyiapkan pembayaran…', 'info');
    const data = Object.fromEntries(new FormData(form));
    const hasil = await ambilJson('/api/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    pesananAktif = { kunci: JSON.stringify(data), token: hasil.token, pesanan: hasil.pesanan };
    renderPenawaran(hasil.pesanan); // tampilkan angka final dari server
    tampilPesan('');
    bukaSnap(hasil.token, hasil.pesanan);
  } catch (err) {
    if (err.perluMasuk) {
      simpanDrafLaluMasuk(); // sesi habis: masuk lagi, isian form dipulihkan
      return;
    }
    tampilPesan(err.message);
    tandaiField(err.field);
    tombolBayar.disabled = !penawaranTerakhir;
  }
}

function pesananBaru() {
  form.reset();
  pesananAktif = null;
  kosongkanPenawaran('Isi alamat asal, tujuan, dan ukuran barang untuk melihat harga.');
  if (akun) terapkanAkun({ masuk: true, akun });
  tombolBayar.textContent = teksTombol();
  $('#hasil').hidden = true;
  form.hidden = false;
  $('#nama').focus();
}

/* ---------- Mulai ---------- */

function aturTanggal() {
  const wib = new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
  $('#tanggal').min = wib;
}

async function mulai() {
  aturTanggal();
  try {
    [harga, usaha] = await Promise.all([ambilJson('data/harga.json'), ambilJson('data/usaha.json')]);
    renderHarga();
    renderUsaha();
  } catch (err) {
    tampilPesan(`Data harga gagal dimuat: ${err.message}. Muat ulang halaman.`);
    return;
  }

  const adaDraf = pulihkanDraf();
  terapkanAkun(await statusAkun);
  if (adaDraf) perbaruiPenawaran();

  ['asal', 'tujuan'].forEach((n) => form.elements[n].addEventListener('input', jadwalkanPenawaran));
  form.addEventListener('change', (e) => {
    if (['ukuran', 'tenaga', 'lantai'].includes(e.target.name)) perbaruiPenawaran();
  });
  $('#tombol-estimasi').addEventListener('click', () => perbaruiPenawaran({ tegas: true }));
  form.addEventListener('submit', kirimPesanan);
  $('#tombol-baru').addEventListener('click', pesananBaru);

  if (akun) muatSnap().catch(() => { /* dicoba lagi saat bayar */ });
}

mulai();

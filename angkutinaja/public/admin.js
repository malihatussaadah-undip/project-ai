// Halaman admin. Server memeriksa peran admin di setiap permintaan; halaman ini hanya tampilan.
import {
  $, rupiah, ambilJson, wajibPeran, lencanaStatus, isiDetail, NAMA_PERAN,
} from './akun.js';

const pesan = $('#pesan');
let akunSaya = null;
let dataMitra = [];

function tampil(teks, jenis = 'galat') {
  pesan.textContent = teks;
  pesan.className = jenis === 'info' ? 'pesan pesan--info' : 'pesan';
  pesan.hidden = !teks;
  if (teks) pesan.scrollIntoView({ block: 'nearest' });
}

function el(tag, kelas, teks) {
  const e = document.createElement(tag);
  if (kelas) e.className = kelas;
  if (teks !== undefined) e.textContent = teks;
  return e;
}

async function aksi(tombol, url, body, sukses) {
  tombol.disabled = true;
  try {
    await ambilJson(url, { method: 'POST', body });
    tampil(sukses, 'info');
    await muatPesanan();
  } catch (err) {
    tampil(err.message);
    tombol.disabled = false;
  }
}

function kartuPesanan(p) {
  const li = el('li', 'kartu');
  const kepala = el('div', 'kartu__kepala');
  kepala.append(el('span', 'kode kode--kecil', p.order_id), lencanaStatus(p.status));
  li.append(kepala);

  const b = p.bagi_hasil;
  const dl = el('dl', 'detail');
  const wa = el('a', '', p.whatsapp);
  wa.href = `https://wa.me/${p.whatsapp}`;
  wa.target = '_blank';
  wa.rel = 'noopener';
  isiDetail(dl, [
    ['Jadwal', `${p.tanggal}, ${p.jam}`],
    ['Pelanggan', p.nama],
    ['WhatsApp', wa],
    ['Asal', p.asal],
    ['Tujuan', p.tujuan],
    ['Ukuran', `${p.ukuran}, tenaga ${p.tenaga}, lantai ${p.lantai}, ±${p.jarak_km} km`],
    ['Catatan', p.catatan],
    ['Total', rupiah(p.total)],
    ['Bayar muka', `${rupiah(p.bayar_muka)}${p.metode ? ` (${p.metode})` : ''}`],
    ['Sisa tunai', rupiah(p.sisa)],
    ['Bagi hasil', `Mitra ${b.mitra_persen}% ${rupiah(b.bagian_mitra)} · Pemilik ${b.pemilik_persen}% ${rupiah(b.bagian_pemilik)}`],
    ['Penyelesaian', b.transfer_pemilik_ke_mitra >= 0
      ? `Pemilik transfer ${rupiah(b.transfer_pemilik_ke_mitra)} ke mitra`
      : `Mitra setor ${rupiah(-b.transfer_pemilik_ke_mitra)} ke pemilik`],
  ]);
  li.append(dl);

  const baris = el('div', 'baris-aksi');
  if (p.status === 'menunggu' || p.status === 'lunas') {
    const id = `mitra-${p.order_id}`;
    const label = el('label', 'tersembunyi', `Mitra untuk ${p.order_id}`);
    label.htmlFor = id;
    const pilih = el('select', 'pilih');
    pilih.id = id;
    pilih.add(new Option('— Belum ada mitra —', ''));
    for (const m of dataMitra) pilih.add(new Option(`${m.nama || m.email} (${m.mitra_persen}%)`, m.id));
    pilih.value = p.mitra ? p.mitra.id : '';
    const simpan = el('button', 'tombol tombol--garis', 'Simpan mitra');
    simpan.type = 'button';
    simpan.addEventListener('click', () => aksi(simpan, `/api/admin/pesanan/${encodeURIComponent(p.order_id)}/mitra`,
      { mitra_id: pilih.value || null }, `Mitra untuk ${p.order_id} disimpan.`));
    baris.append(label, pilih, simpan);
  } else if (p.mitra) {
    baris.append(el('span', 'petunjuk', `Mitra: ${p.mitra.nama}`));
  }
  if (p.status === 'lunas') {
    const selesai = el('button', 'tombol tombol--utama', 'Tandai selesai');
    selesai.type = 'button';
    selesai.addEventListener('click', () => aksi(selesai, `/api/admin/pesanan/${encodeURIComponent(p.order_id)}/status`,
      { status: 'selesai' }, `${p.order_id} ditandai selesai.`));
    baris.append(selesai);
  }
  if (p.status === 'menunggu' || p.status === 'lunas') {
    const batal = el('button', 'tombol tombol--garis tombol--bahaya', 'Batalkan');
    batal.type = 'button';
    batal.addEventListener('click', () => {
      const catatan = p.status === 'lunas' ? ' Bayar muka sudah masuk: pengembalian dana dilakukan manual di dashboard Midtrans.' : '';
      // eslint-disable-next-line no-alert
      if (window.confirm(`Batalkan pesanan ${p.order_id}?${catatan}`)) {
        aksi(batal, `/api/admin/pesanan/${encodeURIComponent(p.order_id)}/status`, { status: 'dibatalkan' }, `${p.order_id} dibatalkan.`);
      }
    });
    baris.append(batal);
  }
  if (baris.children.length) li.append(baris);
  return li;
}

async function muatPesanan() {
  const status = $('#filter-status').value;
  const data = await ambilJson(`/api/admin/pesanan${status ? `?status=${encodeURIComponent(status)}` : ''}`);
  dataMitra = data.mitra;
  const ul = $('#daftar-pesanan');
  ul.innerHTML = '';
  data.pesanan.forEach((p) => ul.append(kartuPesanan(p)));
  const lunas = data.pesanan.filter((p) => p.status === 'lunas' || p.status === 'selesai');
  const dp = lunas.reduce((s, p) => s + p.bayar_muka, 0);
  $('#ringkasan-admin').textContent = data.pesanan.length
    ? `${data.pesanan.length} pesanan ditampilkan · ${lunas.length} lunas/selesai · bayar muka diterima ${rupiah(dp)} · ${dataMitra.length} mitra terdaftar`
    : `Belum ada pesanan dengan filter ini. ${dataMitra.length} mitra terdaftar.`;
}

async function muatPengguna(q = '') {
  const { pengguna } = await ambilJson(`/api/admin/pengguna${q ? `?q=${encodeURIComponent(q)}` : ''}`);
  const ul = $('#daftar-pengguna');
  ul.innerHTML = '';
  for (const u of pengguna) {
    const li = el('li', 'kartu kartu--rapat');
    const dl = el('dl', 'detail');
    isiDetail(dl, [
      ['Email', u.email],
      ['Nama', u.nama],
      ['WhatsApp', u.whatsapp],
      ['Peran', NAMA_PERAN[u.peran] + (u.peran === 'mitra' && u.mitra_persen !== null ? ` (${u.mitra_persen}%)` : '')],
    ]);
    const ubah = el('button', 'tombol tombol--garis', 'Ubah peran');
    ubah.type = 'button';
    ubah.addEventListener('click', () => {
      const f = $('#form-peran');
      f.elements.email.value = u.email;
      f.elements.peran.value = u.peran === 'pelanggan' ? 'mitra' : u.peran;
      f.elements.mitra_persen.value = u.mitra_persen ?? '';
      aturIsianPersen();
      f.elements.peran.focus();
    });
    li.append(dl, ubah);
    ul.append(li);
  }
  if (!pengguna.length) ul.append(el('li', 'petunjuk', 'Tidak ada akun yang cocok.'));
}

function aturIsianPersen() {
  $('#isian-persen').hidden = $('#peran-peran').value !== 'mitra';
}

async function simpanPeran(e) {
  e.preventDefault();
  const f = e.target;
  const data = Object.fromEntries(new FormData(f));
  if (data.email.trim().toLowerCase() === akunSaya.email && data.peran !== 'admin') {
    tampil('Kamu tidak bisa mencabut peran admin akunmu sendiri.');
    return;
  }
  const tombol = f.querySelector('[type=submit]');
  tombol.disabled = true;
  try {
    await ambilJson('/api/admin/pengguna/peran', { method: 'POST', body: data });
    tampil(`Peran ${data.email} diubah menjadi ${NAMA_PERAN[data.peran]}.`, 'info');
    f.reset();
    aturIsianPersen();
    await Promise.all([muatPengguna($('#cari-email').value), muatPesanan()]);
  } catch (err) {
    tampil(err.message);
  } finally {
    tombol.disabled = false;
  }
}

async function mulai() {
  akunSaya = await wajibPeran(pesan, 'admin');
  if (!akunSaya) return;
  $('#isi-admin').hidden = false;
  $('#filter-status').addEventListener('change', () => muatPesanan().catch((err) => tampil(err.message)));
  $('#form-filter').addEventListener('submit', (e) => e.preventDefault());
  $('#peran-peran').addEventListener('change', aturIsianPersen);
  $('#form-peran').addEventListener('submit', simpanPeran);
  $('#form-cari').addEventListener('submit', (e) => {
    e.preventDefault();
    muatPengguna($('#cari-email').value).catch((err) => tampil(err.message));
  });
  try {
    await Promise.all([muatPesanan(), muatPengguna()]);
  } catch (err) {
    tampil(err.message);
  }
}

mulai();

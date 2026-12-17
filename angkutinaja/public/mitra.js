// Halaman mitra: hanya pesanan yang ditugaskan admin ke akun mitra ini (diperiksa server).
import { $, rupiah, ambilJson, wajibPeran, lencanaStatus, isiDetail } from './akun.js';

const pesan = $('#pesan');

function tampil(teks, jenis = 'galat') {
  pesan.textContent = teks;
  pesan.className = jenis === 'info' ? 'pesan pesan--info' : 'pesan';
  pesan.hidden = !teks;
}

function kartu(t) {
  const li = document.createElement('li');
  li.className = 'kartu';
  const kepala = document.createElement('div');
  kepala.className = 'kartu__kepala';
  const kode = document.createElement('span');
  kode.className = 'kode kode--kecil';
  kode.textContent = t.order_id;
  kepala.append(kode, lencanaStatus(t.status));

  const wa = document.createElement('a');
  wa.href = `https://wa.me/${t.pelanggan.whatsapp}`;
  wa.target = '_blank';
  wa.rel = 'noopener';
  wa.textContent = t.pelanggan.whatsapp;

  const dl = document.createElement('dl');
  dl.className = 'detail';
  isiDetail(dl, [
    ['Jadwal', `${t.tanggal}, ${t.jam}`],
    ['Pelanggan', t.pelanggan.nama],
    ['WhatsApp', wa],
    ['Asal', t.asal],
    ['Tujuan', t.tujuan],
    ['Muatan', `${t.ukuran}, tenaga ${t.tenaga} orang, lantai tanpa lift ${t.lantai}, ±${t.jarak_km} km`],
    ['Catatan', t.catatan],
    ['Tagih tunai', `${rupiah(t.tagih_tunai)} (sisa pelunasan dari pelanggan)`],
    ['Bagianmu', `${rupiah(t.bagian_mitra)} (${t.mitra_persen}%)`],
    ['Penyelesaian', t.transfer_pemilik_ke_mitra >= 0
      ? `Kamu menerima transfer ${rupiah(t.transfer_pemilik_ke_mitra)} dari pemilik`
      : `Kamu setor ${rupiah(-t.transfer_pemilik_ke_mitra)} ke pemilik`],
  ]);
  li.append(kepala, dl);

  if (t.status === 'lunas') {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'tombol tombol--utama';
    b.textContent = 'Tandai selesai (barang sudah sampai)';
    b.addEventListener('click', async () => {
      b.disabled = true;
      try {
        await ambilJson(`/api/mitra/tugas/${encodeURIComponent(t.order_id)}/selesai`, { method: 'POST', body: {} });
        tampil(`${t.order_id} ditandai selesai. Terima kasih!`, 'info');
        await muat();
      } catch (err) {
        tampil(err.message);
        b.disabled = false;
      }
    });
    const baris = document.createElement('div');
    baris.className = 'baris-aksi';
    baris.append(b);
    li.append(baris);
  }
  return li;
}

async function muat() {
  const { tugas } = await ambilJson('/api/mitra/tugas');
  const ul = $('#daftar');
  ul.innerHTML = '';
  tugas.forEach((t) => ul.append(kartu(t)));
  $('#kosong').hidden = tugas.length > 0;
}

async function mulai() {
  const akun = await wajibPeran(pesan, 'mitra');
  if (!akun) { $('#memuat').hidden = true; return; }
  try {
    await muat();
  } catch (err) {
    tampil(err.message);
  } finally {
    $('#memuat').hidden = true;
  }
}

mulai();

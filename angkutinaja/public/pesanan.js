// Riwayat pesanan pelanggan. Server hanya mengirim pesanan milik akun yang login.
import {
  $, rupiah, ambilJson, wajibPeran, lencanaStatus, isiDetail, teksWhatsapp, ambilUsaha,
} from './akun.js';

const pesan = $('#pesan');
let usaha = { nama_usaha: 'Angkutinaja', whatsapp: '' };

function tampil(teks, jenis = 'galat') {
  pesan.textContent = teks;
  pesan.className = jenis === 'info' ? 'pesan pesan--info' : 'pesan';
  pesan.hidden = !teks;
}

function tombol(teks, kelas, aksi) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = `tombol ${kelas}`;
  b.textContent = teks;
  b.addEventListener('click', () => aksi(b));
  return b;
}

function kartu(p) {
  const li = $('#tpl-kartu').content.firstElementChild.cloneNode(true);
  $('.kode', li).textContent = p.order_id;
  $('.slot-status', li).append(lencanaStatus(p.status));
  isiDetail($('.detail', li), [
    ['Jadwal', `${p.tanggal}, ${p.jam}`],
    ['Asal', p.asal],
    ['Tujuan', p.tujuan],
    ['Ukuran', p.ukuran],
    ['Total', rupiah(p.total)],
    ['Bayar muka', rupiah(p.bayar_muka)],
    ['Sisa', `${rupiah(p.sisa)} (dibayar saat barang sampai)`],
  ]);
  const aksi = $('.baris-aksi', li);
  if (p.status === 'menunggu') {
    aksi.append(tombol('Cek status pembayaran', 'tombol--garis', async (b) => {
      b.disabled = true;
      try {
        const s = await ambilJson(`/api/order/${encodeURIComponent(p.order_id)}/status`);
        if (s.status === p.status) tampil(`Pembayaran ${p.order_id} belum diterima. Kalau jendela bayar sudah tertutup, buat pesanan baru dari form.`, 'info');
        await muat();
      } catch (err) {
        tampil(err.message);
        b.disabled = false;
      }
    }));
  }
  if (p.status === 'lunas' && usaha.whatsapp) {
    const a = document.createElement('a');
    a.className = 'tombol tombol--wa';
    a.target = '_blank';
    a.rel = 'noopener';
    a.textContent = 'Kirim ke WhatsApp';
    a.href = `https://wa.me/${usaha.whatsapp}?text=${encodeURIComponent(teksWhatsapp(p, usaha.nama_usaha))}`;
    aksi.append(a);
  }
  return li;
}

async function muat() {
  const { pesanan } = await ambilJson('/api/pesanan-saya');
  const ul = $('#daftar');
  ul.innerHTML = '';
  pesanan.forEach((p) => ul.append(kartu(p)));
  $('#kosong').hidden = pesanan.length > 0;
}

async function mulai() {
  const akun = await wajibPeran(pesan);
  if (!akun) { $('#memuat').hidden = true; return; }
  usaha = await ambilUsaha();
  try {
    await muat();
  } catch (err) {
    tampil(err.message);
  } finally {
    $('#memuat').hidden = true;
  }
}

mulai();

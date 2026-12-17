// Widget chat. Jawaban dan angka harga datang dari Worker (/api/chat); browser hanya menampilkan.
// Chatbot tanpa AI: menjawab dari kata kunci, ditambah tombol saran supaya mudah dipakai.

const $ = (sel) => document.querySelector(sel);

const tombolBuka = $('#chat-buka');
const panel = $('#chat-panel');
const log = $('#chat-log');
const formChat = $('#chat-form');
const input = $('#chat-input');
const tombolKirim = $('#chat-kirim');

const SAPAAN = 'Halo! Aku bisa bantu cek harga, memilih ukuran barang, dan menjawab pertanyaan soal pembayaran. Pilih tombol di bawah atau ketik pertanyaanmu, misalnya "Tembalang ke Banyumanik sedang".';
const SARAN_AWAL = ['Cek harga', 'Ukuran mana yang cocok?', 'Cara bayar', 'Area layanan', 'Chat admin'];
const riwayat = []; // [{peran: 'user' | 'assistant', teks}]
let sibuk = false;

function tambahPesan(jenis, teks) {
  const li = document.createElement('li');
  li.className = `chat__pesan chat__pesan--${jenis}`;
  li.textContent = teks;
  log.append(li);
  log.scrollTop = log.scrollHeight;
  return li;
}

/** Tombol saran di bawah balasan bot. Hanya saran terbaru yang aktif. */
function tampilkanSaran(saran) {
  log.querySelectorAll('.chat__saran').forEach((el) => el.remove());
  if (!Array.isArray(saran) || !saran.length) return;
  const li = document.createElement('li');
  li.className = 'chat__saran';
  for (const teks of saran.slice(0, 6)) {
    if (typeof teks !== 'string' || !teks) continue;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chat__chip';
    b.textContent = teks;
    b.addEventListener('click', () => kirimTeks(teks));
    li.append(b);
  }
  log.append(li);
  log.scrollTop = log.scrollHeight;
}

function aturPanel(terbuka) {
  panel.hidden = !terbuka;
  tombolBuka.hidden = terbuka;
  tombolBuka.setAttribute('aria-expanded', String(terbuka));
  if (terbuka) {
    if (!log.children.length) {
      tambahPesan('bot', SAPAAN);
      tampilkanSaran(SARAN_AWAL);
    }
    input.focus();
  } else {
    tombolBuka.focus();
  }
}

/** Isi form pesan dengan data dari chat, lalu picu event supaya harga dihitung ulang oleh app.js. */
function isiFormPesan(d) {
  const form = $('#form-pesan');
  if (!form || form.hidden) return [];
  const terisi = [];
  for (const nama of ['asal', 'tujuan']) {
    if (typeof d[nama] !== 'string') continue;
    const el = form.elements[nama];
    if (!el) continue;
    el.value = d[nama];
    el.dispatchEvent(new Event('input', { bubbles: true }));
    terisi.push(nama);
  }
  if (typeof d.ukuran === 'string') {
    const radio = [...form.querySelectorAll('input[name="ukuran"]')].find((r) => r.value === d.ukuran);
    if (radio) {
      radio.checked = true;
      radio.dispatchEvent(new Event('change', { bubbles: true }));
      terisi.push('ukuran');
    }
  }
  return terisi;
}

function tawarkanIsiForm(d) {
  const li = tambahPesan('info', '');
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'tombol-teks';
  b.textContent = 'Pakai rute & ukuran ini di form pesan';
  b.addEventListener('click', () => {
    if (isiFormPesan(d).length) {
      li.textContent = 'Form sudah terisi. Lengkapi alamat (nama jalan/kos), jadwal, dan datamu, lalu tekan Bayar Muka.';
      $('#pesan').scrollIntoView({ block: 'start' });
    }
  });
  li.append(b);
}

async function kirimTeks(teks) {
  teks = teks.trim();
  if (!teks || sibuk) return;
  tampilkanSaran([]);
  tambahPesan('user', teks);
  riwayat.push({ peran: 'user', teks });

  sibuk = true;
  tombolKirim.disabled = true;
  const tunggu = tambahPesan('tunggu', 'Sedang mengetik…');
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pesan: riwayat.slice(-12) }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || 'Chat sedang tidak bisa dipakai.');
    tunggu.remove();
    tambahPesan('bot', data.balasan);
    riwayat.push({ peran: 'assistant', teks: data.balasan });
    if (data.isi_form) tawarkanIsiForm(data.isi_form);
    tampilkanSaran(data.saran);
  } catch (err) {
    tunggu.remove();
    tambahPesan('galat', err.message);
    riwayat.pop(); // pesan yang gagal tidak dimasukkan ke riwayat; pelanggan bisa mengirim ulang
    tampilkanSaran(SARAN_AWAL);
  } finally {
    sibuk = false;
    tombolKirim.disabled = false;
  }
}

function kirim(e) {
  e.preventDefault();
  const teks = input.value;
  input.value = '';
  kirimTeks(teks).then(() => input.focus());
}

tombolBuka.addEventListener('click', () => aturPanel(true));
$('#chat-tutup').addEventListener('click', () => aturPanel(false));
panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') aturPanel(false); });
formChat.addEventListener('submit', kirim);

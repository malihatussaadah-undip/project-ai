// Widget chat. Jawaban dan angka harga datang dari Worker (/api/chat); browser hanya menampilkan.

const $ = (sel) => document.querySelector(sel);

const tombolBuka = $('#chat-buka');
const panel = $('#chat-panel');
const log = $('#chat-log');
const formChat = $('#chat-form');
const input = $('#chat-input');
const tombolKirim = $('#chat-kirim');

const SAPAAN = 'Halo! Aku bisa bantu pilih ukuran barang, cek harga, dan mengisi form pesan. Mau pindahan dari mana ke mana?';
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

function aturPanel(terbuka) {
  panel.hidden = !terbuka;
  tombolBuka.hidden = terbuka;
  tombolBuka.setAttribute('aria-expanded', String(terbuka));
  if (terbuka) {
    if (!log.children.length) tambahPesan('bot', SAPAAN);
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
  for (const nama of ['nama', 'whatsapp', 'asal', 'tujuan', 'tanggal', 'jam', 'catatan']) {
    if (typeof d[nama] !== 'string') continue;
    const el = form.elements[nama];
    if (!el) continue;
    el.value = d[nama];
    el.dispatchEvent(new Event('input', { bubbles: true }));
    terisi.push(nama);
  }
  for (const nama of ['tenaga', 'lantai']) {
    const el = form.elements[nama];
    if (!el || !Number.isInteger(d[nama])) continue;
    if (![...el.options].some((o) => o.value === String(d[nama]))) continue;
    el.value = String(d[nama]);
    el.dispatchEvent(new Event('change', { bubbles: true }));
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

function tampilkanTautanForm() {
  const li = tambahPesan('info', '');
  const a = document.createElement('a');
  a.href = '#pesan';
  a.textContent = 'Lihat form pesan yang sudah terisi';
  li.append(a);
}

async function kirim(e) {
  e.preventDefault();
  const teks = input.value.trim();
  if (!teks || sibuk) return;
  input.value = '';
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
    if (data.isi_form && isiFormPesan(data.isi_form).length) tampilkanTautanForm();
  } catch (err) {
    tunggu.remove();
    tambahPesan('galat', err.message);
    riwayat.pop(); // pesan yang gagal tidak dimasukkan ke riwayat; pelanggan bisa mengirim ulang
  } finally {
    sibuk = false;
    tombolKirim.disabled = false;
    input.focus();
  }
}

tombolBuka.addEventListener('click', () => aturPanel(true));
$('#chat-tutup').addEventListener('click', () => aturPanel(false));
panel.addEventListener('keydown', (e) => { if (e.key === 'Escape') aturPanel(false); });
formChat.addEventListener('submit', kirim);

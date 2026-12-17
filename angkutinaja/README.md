# Angkutinaja

Website untuk memesan jasa angkut pindahan kos di Semarang: harga transparan, dihitung otomatis, dan bayar muka lewat Midtrans Snap (QRIS, virtual account, e-wallet). Pelanggan, admin, dan mitra login dengan email + kata sandi (Supabase).

- **Frontend:** HTML, CSS, dan JavaScript vanilla di `public/`
- **Backend:** Cloudflare Worker di `worker/` (login, hitung jarak, harga, bayar muka, bagi hasil, transaksi Midtrans)
- **Login & database:** Supabase (Auth + tabel `profiles` dan `pesanan`), diakses hanya dari Worker
- **Hosting:** Cloudflare Workers (Static Assets + Worker dalam satu deploy)

## Struktur

```
public/
  index.html        halaman utama: Harga, Cara Pesan, Form Pesan, FAQ, Kontak
  masuk.html/.js    masuk & daftar akun
  pesanan.html/.js  "Pesanan saya" (pelanggan)
  admin.html/.js    semua pesanan, bagi hasil, tugaskan mitra, atur peran (admin)
  mitra.html/.js    "Tugas saya" (mitra)
  akun.js           status login & menu akun, dipakai semua halaman
  style.css         satu layout cair untuk semua lebar layar
  app.js            form, tampilan harga, Midtrans Snap, tombol WhatsApp
  chat.js           widget chat bantuan (tombol saran + kata kunci)
  data/harga.json   tabel harga (dibaca halaman DAN Worker)
  data/usaha.json   nama usaha, nomor WhatsApp, jam layanan
worker/
  index.js          router API
  auth.js           sesi login (cookie HttpOnly), daftar/masuk/keluar
  supabase.js       panggilan Supabase Auth & database (REST)
  pesanan.js        checkout, status bayar, pesanan saya, admin, mitra
  pricing.js        rumus harga, bayar muka, bagi hasil
  distance.js       estimasi jarak (diganti API jarak nanti)
  validate.js       validasi input di server
  midtrans.js       Snap, cek status, verifikasi notifikasi
  chat.js           chatbot tanpa AI: kata kunci, cek harga resmi, saran ukuran
  data/mitra.json   persen bagi hasil default (RAHASIA, tidak di public/)
  data/area.json    koordinat kira-kira kecamatan di Semarang
supabase/
  schema.sql        tabel, trigger profil, RLS (jalankan sekali di SQL Editor)
wrangler.jsonc      konfigurasi Cloudflare
.env.example        daftar nama secret (tanpa nilai)
```

## Alur pesan

1. Pelanggan mengisi form. Harga, bayar muka, dan sisa tampil otomatis dari `POST /api/quote` (cek harga tidak perlu login).
2. Pelanggan klik **Bayar Muka**. Kalau belum login, isian form disimpan sementara di browser, pelanggan diarahkan ke halaman masuk/daftar, lalu kembali ke form yang sudah terisi.
3. Server membuat baris pesanan di Supabase (status `menunggu`) dan transaksi Snap lewat `POST /api/checkout`, lalu popup Midtrans muncul.

Setelah bayar, browser mengecek status ke server (`GET /api/order/:id/status`, yang bertanya langsung ke Midtrans dan memperbarui database). Kalau lunas, halaman menampilkan kode pesanan dan tombol **Kirim ke WhatsApp**. Pesanan juga tampil di **Pesanan saya**.

## Login & peran

| Peran | Bisa apa | Halaman |
| --- | --- | --- |
| Pelanggan (default setiap akun baru) | Pesan, bayar, lihat pesanan sendiri | `/`, `/pesanan.html` |
| Mitra | Lihat tugas angkut yang ditugaskan ke dia, bagiannya, tandai selesai | `/mitra.html` |
| Admin | Lihat semua pesanan & bagi hasil, tugaskan mitra, tandai selesai/batal, ubah peran akun | `/admin.html` |

Keamanan:

- Browser **tidak** bicara langsung ke database Supabase. Semua lewat Worker, yang memakai `SUPABASE_SERVICE_ROLE_KEY` (secret). RLS aktif tanpa policy publik, jadi kunci publik Supabase tidak bisa membaca tabel.
- Sesi disimpan di cookie `HttpOnly; Secure; SameSite=Lax` (`ak_akses`, `ak_segar`). JavaScript halaman tidak bisa membaca token. Token yang kedaluwarsa diperbarui otomatis.
- Peran diperiksa server di setiap permintaan. Peran akun baru selalu `pelanggan`; isian dari pendaftar tidak bisa menjadikannya admin.
- Permintaan POST hanya diterima dalam format JSON dan dari halaman situs sendiri (perlindungan CSRF).
- Pelanggan tidak pernah menerima data mitra atau bagi hasil. Pesanan orang lain dijawab "tidak ditemukan".
- Webhook Midtrans hanya menandai lunas kalau signature valid, status dicek ulang ke API Midtrans, dan nominalnya sama dengan bayar muka yang tersimpan di database.

### Menyiapkan Supabase

1. Buat project di [supabase.com](https://supabase.com) (gratis).
2. **SQL Editor → New query**, tempel seluruh isi [`supabase/schema.sql`](supabase/schema.sql), lalu **Run**.
3. **Authentication → URL Configuration**: isi **Site URL** dengan alamat website (misalnya `https://angkutinaja.<akun>.workers.dev`) dan tambahkan `https://angkutinaja.<akun>.workers.dev/masuk.html` di **Redirect URLs**. Link konfirmasi email akan membuka halaman masuk dan langsung login.
4. **Authentication → Providers → Email** aktif. Konfirmasi email boleh tetap aktif (disarankan) atau dimatikan saat uji coba.
5. **Project Settings → API Keys**: salin
   - Project URL → `SUPABASE_URL`
   - kunci `anon` / *publishable* → `SUPABASE_ANON_KEY`
   - kunci `service_role` / *secret* → `SUPABASE_SERVICE_ROLE_KEY` (**rahasia**, hanya untuk server)
6. Masukkan ketiganya sebagai **Secret** di Cloudflare (lihat Deploy).
7. Daftar akunmu sendiri lewat website, lalu jadikan admin di SQL Editor:
   ```sql
   update public.profiles set peran = 'admin' where lower(email) = lower('emailmu@contoh.com');
   ```
   Setelah itu akun mitra/admin lain diatur dari halaman **Admin → Pengguna & peran** (orangnya daftar dulu di website).

Email konfirmasi bawaan Supabase dibatasi beberapa email per jam. Untuk pemakaian sungguhan, pasang SMTP sendiri di **Authentication → Emails → SMTP Settings**.

## Rumus harga

```
total = harga_dasar[ukuran]
      + tarif_per_km × max(0, ceil(jarak_km) − batas_minimum_km)
      + tarif_per_orang × jumlah_tenaga_angkut
      + tarif_per_lantai × jumlah_lantai_tanpa_lift
bayar_muka = ceil(total × bayar_muka_persen / 100 / 1000) × 1000
sisa       = total − bayar_muka   (dibayar saat barang sampai, di luar website)
```

Semua angka ada di `public/data/harga.json`. Worker meng-import file yang sama, jadi tabel di halaman dan perhitungan resmi selalu sama. Angka yang dikirim browser tidak pernah dipakai.

### Kenapa tarif per km, bukan flat per zona?

Untuk tahap pertama, tarif **per km di atas batas minimum** dipilih karena:

- **Satu rumus untuk semua rute.** Tarif zona butuh matriks harga zona × zona (16 kecamatan = 256 pasangan) atau aturan batas zona yang sering diperdebatkan pelanggan ("kos saya di perbatasan").
- **Mudah naik kelas.** Saat estimasi jarak diganti API jarak sungguhan, rumusnya tidak berubah. Yang berubah hanya angka km-nya.
- **Mudah dijelaskan.** Kalimatnya: "5 km pertama sudah termasuk harga dasar, selanjutnya Rp5.000/km."

## Bagi hasil (khusus admin)

`worker/data/mitra.json` berisi persentase default (70% mitra, 30% pemilik website). Mitra sendiri adalah akun Supabase berperan `mitra`; persen per mitra bisa diatur dari halaman admin (kosong = default). File ini **tidak** ada di `public/`, dan API pelanggan tidak pernah mengembalikan angka bagi hasil.

Mitra menerima sisa pelunasan tunai di lokasi, jadi selisihnya diselesaikan dengan transfer:

```
bagian_mitra              = total × mitra_persen
transfer_pemilik_ke_mitra = bagian_mitra − sisa   (negatif = mitra setor ke pemilik)
```

Contoh: total Rp400.000, DP Rp200.000, sisa Rp200.000. Bagian mitra Rp280.000, jadi pemilik mentransfer Rp80.000 ke mitra.

Admin menugaskan mitra per pesanan di `/admin.html`; bagi hasil tiap pesanan langsung tampil di sana. Mitra melihat bagiannya sendiri di `/mitra.html`.

## Chatbot bantuan (tanpa AI, gratis)

Tombol **Tanya kami** di pojok kanan bawah membuka chat otomatis berbasis kata kunci dan tombol saran. Tidak memakai layanan AI, jadi tidak butuh API key dan tidak ada biaya. Chatbot bisa:

1. **Cek harga** dari rute yang diketik, misalnya "Tembalang ke Banyumanik sedang". Harga dihitung dengan perhitungan resmi yang sama dengan `/api/quote`. Tanpa ukuran, bot menampilkan harga ketiga ukuran.
2. **Panduan ukuran** barang (Kecil / Sedang / Besar).
3. **Menjawab FAQ**: cara bayar, akun, ganti jadwal/batal, area layanan, jam layanan, biaya tenaga angkut & lantai, kontak WhatsApp.
4. **Mengisi form pesan** (asal, tujuan, ukuran) kalau pelanggan menekan tombol "Pakai rute & ukuran ini di form pesan". Pelanggan tetap melengkapi alamat dan menekan **Bayar Muka** sendiri; checkout menghitung ulang semuanya di server.

Menambah atau mengubah jawaban: edit daftar `MAKSUD` (kata kunci) dan fungsi `jawabStatis()` di `worker/chat.js`. Angka harga dan nomor WhatsApp diambil otomatis dari `public/data/harga.json` dan `public/data/usaha.json`.

Batasan keamanan:

- Bot tidak punya akses ke data mitra, bagi hasil, pesanan, atau pembayaran.
- Browser hanya mengirim riwayat teks (maksimal 12 pesan, 500 karakter per pesan). Maksimal 60 pesan per 10 menit per IP (pembatas di memori Worker, sifatnya kira-kira).
- Isi chat tidak dicatat.

## Pencatatan pesanan

Pesanan disimpan di tabel Supabase `pesanan` (status: `menunggu`, `lunas`, `gagal`, `dibatalkan`, `selesai`). Worker juga menulis log JSON (`npm run tail` atau Cloudflare dashboard → Workers → Logs): `PESANAN_DIBUAT`, `PESANAN_LUNAS`, `STATUS_PEMBAYARAN`, `NOMINAL_TIDAK_COCOK`, `NOTIFIKASI_DITOLAK`, `MITRA_DITUGASKAN`, `TUGAS_SELESAI`, `PERAN_DIUBAH`. Log tidak berisi kata sandi atau token.

## Setup lokal

Butuh [Node.js](https://nodejs.org) 18+ dan akun Cloudflare (gratis).

```bash
npm install
cp .env.example .dev.vars     # Windows: copy .env.example .dev.vars
```

Isi `.dev.vars` (file ini di-ignore git, **jangan di-commit**):

```
MIDTRANS_SERVER_KEY=SB-Mid-server-xxxxxxxx
MIDTRANS_CLIENT_KEY=SB-Mid-client-xxxxxxxx
MIDTRANS_SIGNATURE_KEY=signature-secret-key-dari-dashboard-baru
MIDTRANS_IS_PRODUCTION=false
SUPABASE_URL=https://xxxxxxxx.supabase.co
SUPABASE_ANON_KEY=kunci-anon-atau-publishable
SUPABASE_SERVICE_ROLE_KEY=kunci-service-role-atau-secret
```

Key sandbox ada di [dashboard.sandbox.midtrans.com](https://dashboard.sandbox.midtrans.com) → Settings → Access Keys. Di dashboard versi baru, server key dibuat lewat **Generate server key** (izin: Snap Checkout = Write, Core API = Read), dan notifikasi pembayaran ditandatangani dengan **Signature Secret Key** (isi ke `MIDTRANS_SIGNATURE_KEY`).

```bash
npm run dev      # http://localhost:8787
```

### Uji pembayaran sandbox

Gunakan simulator Midtrans: [simulator.sandbox.midtrans.com](https://simulator.sandbox.midtrans.com). Pilih QRIS, VA, atau e-wallet di popup, lalu bayar lewat simulator.

- **Sukses:** bayar di simulator. Halaman lalu menampilkan kode pesanan dan tombol WhatsApp.
- **Gagal:** untuk kartu, gunakan kartu uji "denied" dari dokumentasi Midtrans. Untuk VA/QRIS, biarkan sampai expire atau tutup popup.

Agar log `PESANAN_LUNAS` muncul, set **Payment Notification URL** di dashboard Midtrans (Settings → Configuration) ke `https://<domain>/api/midtrans/notification`. Untuk lokal, gunakan tunnel (misalnya `cloudflared tunnel --url http://localhost:8787`).

## Deploy ke Cloudflare

```bash
npx wrangler login
npx wrangler secret put MIDTRANS_SERVER_KEY
npx wrangler secret put MIDTRANS_CLIENT_KEY
npx wrangler secret put MIDTRANS_SIGNATURE_KEY   # dashboard Midtrans baru: "Signature Secret Key"
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_ANON_KEY
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npm run deploy
```

Kalau deploy lewat GitHub (Cloudflare **Workers & Pages → Connect GitHub**), isi secret yang sama di **Worker → Settings → Variables and Secrets** dengan tipe **Secret**. Setiap merge ke `main` otomatis di-deploy ulang.

Untuk production Midtrans: ubah `MIDTRANS_IS_PRODUCTION` di `wrangler.jsonc` menjadi `"true"`, isi ulang secret dengan key production, dan ganti Notification URL di dashboard production.

## Mengganti estimasi jarak dengan API jarak

Saat ini `worker/distance.js` mencari nama kecamatan, kelurahan, atau kampus di teks alamat (`worker/data/area.json`), lalu menghitung garis lurus × faktor jalan 1,4. Hasilnya kira-kira saja.

Untuk memakai Google Distance Matrix, ganti isi fungsi `estimasiJarak()` saja. Rumus harga tidak perlu diubah.

```js
export async function estimasiJarak(asal, tujuan, env) {
  const url = new URL('https://maps.googleapis.com/maps/api/distancematrix/json');
  url.searchParams.set('origins', `${asal}, Semarang`);
  url.searchParams.set('destinations', `${tujuan}, Semarang`);
  url.searchParams.set('region', 'id');
  url.searchParams.set('key', env.GOOGLE_MAPS_API_KEY);
  const data = await (await fetch(url)).json();
  const el = data.rows?.[0]?.elements?.[0];
  if (el?.status !== 'OK') throw new InputError('Alamat tidak ditemukan. Periksa kembali alamat asal/tujuan.');
  return { km: Math.round(el.distance.value / 100) / 10, sumber: 'google', area_asal: asal, area_tujuan: tujuan };
}
```

Lalu jalankan `npx wrangler secret put GOOGLE_MAPS_API_KEY` dan tambahkan namanya di `.env.example`. Batasi API key ke Distance Matrix API saja. Pertimbangkan cache per pasangan alamat (Cache API/KV) supaya biaya API tidak membengkak, karena quote dipanggil setiap kali form berubah.

## API

| Method | Path | Keterangan |
| --- | --- | --- |
| GET | `/api/config` | Client key Midtrans + URL snap.js |
| POST | `/api/quote` | `{asal, tujuan, ukuran, tenaga, lantai}` → jarak + rincian harga |
| POST | `/api/chat` | `{pesan: [{peran, teks}]}` → `{balasan, saran, isi_form}` |
| POST | `/api/midtrans/notification` | Webhook Midtrans (signature + nominal diverifikasi) |
| GET | `/api/akun` | `{masuk, akun?: {email, nama, whatsapp, peran}}` |
| POST | `/api/auth/daftar` | `{nama, whatsapp, email, sandi}` → `{akun}` atau `{perlu_konfirmasi}` |
| POST | `/api/auth/masuk` | `{email, sandi}` → `{akun}` (set cookie sesi) |
| POST | `/api/auth/sesi` | Token dari link konfirmasi email → cookie sesi |
| POST | `/api/auth/keluar` | Hapus sesi |
| POST | `/api/checkout` | Login. Data form lengkap → `{token, pesanan}` |
| GET | `/api/order/:id/status` | Login, pemilik/admin. `lunas` / `menunggu` / `gagal` / `dibatalkan` / `selesai` |
| GET | `/api/pesanan-saya` | Login. Pesanan milik akun ini |
| GET | `/api/admin/pesanan?status=` | Admin. Semua pesanan + bagi hasil + daftar mitra |
| POST | `/api/admin/pesanan/:id/mitra` | Admin. `{mitra_id}` (null = lepas) |
| POST | `/api/admin/pesanan/:id/status` | Admin. `{status: "selesai" \| "dibatalkan"}` |
| GET | `/api/admin/pengguna?q=` | Admin. Cari akun berdasarkan email |
| POST | `/api/admin/pengguna/peran` | Admin. `{email, peran, mitra_persen?}` |
| GET | `/api/mitra/tugas` | Mitra. Tugas miliknya + bagiannya |
| POST | `/api/mitra/tugas/:id/selesai` | Mitra. Tandai selesai |

## TODO yang harus diisi pemilik

- [x] Nama usaha, nomor WhatsApp, jam layanan: `public/data/usaha.json`
- [ ] Harga dasar, tarif per km, batas km, tarif tenaga angkut, tarif lantai, persen bayar muka: `public/data/harga.json`
- [ ] Persentase bagi hasil default: `worker/data/mitra.json` (mitra didaftarkan lewat halaman admin)
- [x] Project Supabase: jalankan `supabase/schema.sql`, atur Site URL & Redirect URLs, isi 3 secret `SUPABASE_*`
- [ ] Jadikan akunmu admin (SQL di bagian "Menyiapkan Supabase")
- [ ] SMTP sendiri di Supabase sebelum ramai (email bawaan dibatasi per jam)
- [ ] Verifikasi koordinat dan alias area: `worker/data/area.json`
- [ ] Kebijakan ganti jadwal/pembatalan di FAQ: `public/index.html`
- [x] Midtrans server key, client key & signature secret key (sandbox) sebagai secret
- [ ] Midtrans production (kalau website go-live)
- [ ] Panduan memilih ukuran barang di chatbot: `worker/chat.js`, fungsi `jawabUkuran()` (contoh isi kamar per ukuran masih perkiraan)

## Tahap berikutnya (opsional)

- Lupa kata sandi (Supabase `/auth/v1/recover`)
- Buka lagi jendela bayar untuk pesanan `menunggu` dari "Pesanan saya" (simpan token Snap)
- API jarak sungguhan (lihat di atas)

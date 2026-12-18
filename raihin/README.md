# Raihin

Cari peluang, raih gemilang. Platform info beasiswa, magang, lomba, bootcamp, fellowship, dan webinar untuk mahasiswa Indonesia.

## Setup cepat

```bash
npm.cmd install
npm.cmd run dev
```

Buka http://localhost:3000.

> Di Windows, pakai `npm.cmd` (bukan `npm.ps1`) kalau ExecutionPolicy memblokir.

## Environment

Salin `.env.example` menjadi `.env.local`, lalu isi:

| Variabel | Fungsi | Boleh dipublikasikan? |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | URL project Supabase | Ya |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | publishable key Supabase | Ya |
| `SUPABASE_SERVICE_ROLE_KEY` | secret key, hanya di server | **Tidak** |
| `MIDTRANS_SERVER_KEY` | secret key Midtrans, hanya di server | **Tidak** |
| `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY` | client key Snap Midtrans | Ya |
| `MIDTRANS_IS_PRODUCTION` | `false` untuk sandbox | Ya |
| `NEXT_PUBLIC_APP_URL` | URL app untuk redirect pembayaran | Ya |
| `GEMINI_API_KEY` | secret key Gemini, hanya di server | **Tidak** |
| `GEMINI_MODEL` | model Gemini (default `gemini-3.5-flash-lite`) | Ya |

Jangan pernah commit `.env.local`.

## Supabase

Jalankan isi `supabase/schema.sql` di **Supabase SQL Editor**. Aman dijalankan ulang.

SQL ini membuat tabel `profiles`, RLS, trigger pembuatan profil, dan membatasi pengguna agar tidak bisa mengubah `plan` sendiri. Status PRO hanya diubah server setelah pembayaran terverifikasi.

Untuk **Raihin Siap**, jalankan juga isi `supabase/ai_siap_migration.sql` di SQL Editor (aman dijalankan ulang). SQL ini membuat tabel `peluang`, `ai_sessions`, dan `ai_messages` beserta RLS: peluang hanya yang `published = true` yang bisa dibaca, dan sesi/pesan hanya milik user yang masuk. Isi awal `peluang` berasal dari 12 data nyata di `lib/peluang.ts` (termasuk 2 Webinar dari sumber resmi), ditambah satu baris berlabel **CONTOH UJI** untuk mencoba alur Webinar di `/siap/contoh-uji-webinar`. Jika tabel sudah ada tetapi dua Webinar belum masuk, jalankan juga `supabase/webinar_peluang.sql` (lebih pendek, aman dijalankan ulang).

## Pembayaran PRO: QRIS simulasi

Tombol upgrade PRO di `/harga` dan `/langganan` memakai QRIS dummy. Tidak ada uang yang berpindah dan tidak perlu mendaftar ke payment gateway.

1. Masuk ke akun, lalu klik **Upgrade ke PRO**. Halaman `/pembayaran/...` menampilkan QR yang berlaku 15 menit.
2. Pindai QR dengan **kamera HP** (bukan aplikasi bank atau dompet digital). HP membuka halaman **Dompet Simulasi**.
3. Ketuk **Bayar**, lalu ketik 6 angka bebas sebagai PIN.
4. Halaman QR di laptop berubah menjadi **Pembayaran berhasil** dan `profiles.plan` menjadi `PRO`.

Saat web dibuka di `localhost`, QR otomatis memakai IP laptop, jadi HP dan laptop harus berada di Wi-Fi yang sama. Kalau HP tidak bisa membuka halamannya, izinkan Node.js di Windows Firewall atau pakai tombol **Bayar di perangkat ini**.

Yang dibutuhkan hanya variabel Supabase, termasuk `SUPABASE_SERVICE_ROLE_KEY`. Tidak ada tabel baru: data order ada di dalam tautan yang ditandatangani server, dan pembayaran terakhir dicatat di `app_metadata` akun.

Untuk mengulang demo dengan akun yang sama, jalankan di Supabase SQL Editor:

```sql
update public.profiles set plan = 'FREE' where email = 'email-akun-demo';
```

> Siapa pun yang punya akun bisa mengaktifkan PRO tanpa membayar. Ganti dengan payment gateway sungguhan sebelum web dipakai untuk menerima uang.

## Midtrans Sandbox (belum dipakai)

Route `/api/midtrans/*` masih ada, tetapi tombol upgrade sekarang memakai QRIS simulasi di atas.

1. Ambil **Server key** dan **Client key** dari dashboard Midtrans Sandbox.
2. Isi `MIDTRANS_SERVER_KEY` dan `NEXT_PUBLIC_MIDTRANS_CLIENT_KEY`.
3. Di dashboard Midtrans, arahkan **Payment Notification URL** ke:
   ```
   https://<domain-kamu>/api/midtrans/webhook
   ```
   (untuk lokal bisa pakai tunnel seperti ngrok).
4. Harga PRO: **Rp19.000/bulan**. Konfirmasi terjadi lewat `/api/midtrans/confirm` dan/atau webhook.

## Gemini (notifikasi & Raihin Siap)

Isi `GEMINI_API_KEY` di `.env.local`. Tombol **Buat ringkasan untukmu** di `/notifikasi` akan merangkum peluang resmi sesuai minat kategori yang diatur di `/profil`. Tanpa key, halaman tetap bisa dibuka dan menampilkan pesan ramah.

Raihin Siap memanggil Gemini hanya dari server (`/api/ai-siap`) dengan model `GEMINI_MODEL`. Tombol **Siapkan aku** ada di `/peluang/[id]` dan mengharuskan login. Latihan memakai syarat peluang dari database, ditutup dengan skor 0–100 dan saran perbaikan. Tanya jawab bisa dibacakan dan dijawab lewat mikrofon, tetap bisa diketik, dan hasil suara bisa diedit sebelum dikirim.

## Paket

- **FREE**: maksimal 5x pencarian, detail peluang terbatas (nama, penyelenggara, lokasi/status), dan 2 sesi Raihin Siap per bulan.
- **PRO**: pencarian tanpa batas, detail lengkap, dan 20 sesi Raihin Siap per bulan.

Satu sesi Raihin Siap = satu peluang dengan maksimal 10 pesan. Kuota dihitung di server dari tabel `ai_sessions`; panggilan Gemini yang gagal tidak mengurangi kuota. Paket PRO hanya diambil dari `profiles.plan`, jadi jika data profil belum ada, akun dianggap FREE.

## Perintah

```bash
npm.cmd run dev     # development server
npm.cmd run lint    # cek lint
npm.cmd run build   # build produksi
```

# AGENTS.md — Raihin

Panduan ini untuk agent/kontributor yang mengerjakan proyek Raihin.

## Konteks produk
- **Raihin** adalah platform freemium (paket **FREE** dan **PRO**) berisi info **beasiswa, magang, lomba, bootcamp, fellowship, dan webinar** untuk mahasiswa Indonesia.
- **Tagline:** "Cari peluang, raih gemilang."
- **Bahasa & nada:** semua teks tampilan berbahasa Indonesia dan menyapa pengguna dengan kata **"kamu"**.
- **Status saat ini:** tahap setup fondasi. Jangan menambah fitur produk besar tanpa instruksi eksplisit.

## Stack
- **Next.js** versi stabil terbaru (App Router, TypeScript)
- **Tailwind CSS**
- **shadcn/ui** (gaya New York, CSS variables)
- **Supabase** (auth/database, nanti)
- **Midtrans Snap Sandbox** (pembayaran, nanti)
- **Gemini API** (AI, nanti)
- **Deploy:** Vercel

## Struktur folder
- `app/` — halaman dan route (App Router)
- `components/ui/` — komponen dasar shadcn/ui
- `components/shared/` — komponen bersama (Navbar, Footer, Container, dll.)
- `lib/` — utilitas dan helper (mis. `cn`, client Supabase nanti)
- `types/` — tipe TypeScript bersama

## Design system (tema terang saja)
- **Warna utama:** `#4338CA`
- **Aksen PRO:** `#F59E0B`
- **Latar:** `#F8FAFC`
- **Kartu:** `#FFFFFF`
- **Teks:** `#0F172A`
- **Teks pendukung:** `#475569`
- **Sukses:** `#15803D`
- **Bahaya:** `#B91C1C`
- **Font:** Plus Jakarta Sans (via `next/font`)
- **Radius kartu:** 12px
- **Radius tombol:** 8px
- Gunakan token/variabel warna yang sudah didefinisikan di `app/globals.css`. Jangan hardcode warna sembarangan di komponen baru.

## Aturan kerja
1. **Periksa struktur sebelum mengubah kode.** Baca file/folder terkait dulu agar perubahan konsisten.
2. **Jangan merusak fitur yang sudah jalan.** Lakukan perubahan sekecil mungkin dan pastikan lint/build tetap lolos.
3. **Jangan menaruh secret di kode atau di variabel `NEXT_PUBLIC_`.** 
   - Secret (service role key, server key, API key privat) hanya boleh lewat environment variable sisi server.
   - Variabel `NEXT_PUBLIC_` hanya untuk nilai yang memang aman dipublikasikan ke browser (mis. URL/anon key publik sesuai desain Supabase, atau client key publik Midtrans jika diperlukan).
   - Jangan commit `.env.local`.
4. **Jangan mengarang data peluang.** Jangan membuat data beasiswa/magang/lomba/dll. palsu seolah nyata. Gunakan placeholder kosong/jelas "akan disiapkan" sampai ada sumber data resmi.
5. **Cek dokumentasi resmi untuk integrasi.** Sebelum mengintegrasikan Supabase, Midtrans, atau Gemini, rujuk dokumentasi resmi terbaru dan ikuti praktik keamanannya.
6. **Bahasa Indonesia.** Teks UI, label, dan pesan error yang tampil ke pengguna harus bahasa Indonesia dan menyapa "kamu".

## Perintah penting
- `npm run dev` — jalankan development server
- `npm run lint` — cek lint
- `npm run build` — build produksi

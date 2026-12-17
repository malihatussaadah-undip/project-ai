# Eventify Campus

**Every Event, One Platform.** — Platform SaaS terintegrasi untuk membantu organisasi mahasiswa (BEM, HIMA, UKM, komunitas, dan kepanitiaan kampus) mengelola seluruh siklus acara mulai dari pembuatan event, pendaftaran online, database peserta, QR Code attendance, e-sertifikat PDF otomatis, hingga analitik.

## Cara Menjalankan
Karena proyek ini dibangun tanpa ketergantungan build tool eksternal (zero-dependency HTML5 + CSS3 + Vanilla JS), Anda dapat langsung membuka:
- `index.html` di browser modern (Chrome, Edge, Firefox) melalui `file://` atau server statis lokal.

## Akun Demo (Sekali Klik di Halaman Login)
- **Organizer (BEM FTI • Pro Plan)**: `bem.fti@kampus.ac.id` / `123`
- **Participant (Nadia Putri • Mahasiswa)**: `nadia.putri@mahasiswa.ac.id` / `123`
- **Super Admin (Pengelola Platform)**: `admin@eventifycampus.id` / `123`

## Fitur Utama yang Diimplementasikan
1. **Landing Page & Portal Publik**: Hero section dengan ilustrasi dashboard, Problem & Solution, 8 fitur utama, alur kerja 5 langkah, paket harga (Free/Pro/Business), demo testimonials, footer, halaman Explore Events, serta halaman pendaftaran publik (`#event/<id>`).
2. **Authentication & Role-Based Access**: Register (pilihan Organizer/Participant), Login, Forgot Password (simulasi OTP), dan pengalihan dashboard sesuai role.
3. **Organizer Dashboard (10 Modul)**: Overview + grafik, My Events (CRUD, Publish/Unpublish, Share, Detail), Create/Edit Event, Participants (search, filter, detail, export CSV), QR Code Attendance (kamera `getUserMedia` + `BarcodeDetector`, input kode tiket manual, simulasi scan, validasi anti-duplikasi), E-Certificate Generator (upload template/pilih preset, atur posisi nama X/Y, generate massal, unduh PDF nyata), Event Analytics, AI Assistant (Planner & Proposal Editor), Subscription & Simulated Checkout, dan Settings.
4. **Participant Dashboard**: Explore Events, My Registrations, QR Code Tickets (unduh PDF/PNG), My Certificates (preview & unduh PDF), dan Profile Settings.
5. **Super Admin Dashboard**: KPI platform, User Management, Organization Management, Subscription Management, dan Transaction History dengan ekspor CSV.

## Keterbatasan Prototype
- **Persistensi Lokal**: Data disimpan pada `localStorage` browser (`eventify_campus_db_v1`), bukan database server terpusat. Menghapus data browser atau berpindah perangkat akan memulai ulang dataset demo.
- **Simulasi AI & Payment Gateway**: Fitur AI Assistant menghasilkan output simulasi interaktif (demo mode) dan checkout subscription/tiket berbayar merupakan simulasi transaksi tanpa integrasi payment gateway nyata.

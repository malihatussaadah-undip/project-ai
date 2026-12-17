-- Skema database Angkutinaja untuk Supabase.
-- Cara pakai: Supabase Dashboard -> SQL Editor -> New query -> tempel seluruh isi file ini -> Run.
-- Aman dijalankan ulang.
--
-- Model keamanan: browser TIDAK pernah mengakses tabel langsung. Semua baca/tulis lewat
-- Cloudflare Worker memakai kunci service role (secret). Karena itu RLS aktif tanpa policy
-- untuk anon/authenticated: kunci publik Supabase tidak bisa membaca atau mengubah apa pun.

-- ---------- Profil & peran ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null default '',
  nama text not null default '',
  whatsapp text not null default '',
  -- pelanggan (default) | mitra | admin. Hanya bisa diubah admin lewat Worker atau lewat SQL Editor.
  peran text not null default 'pelanggan' check (peran in ('pelanggan', 'mitra', 'admin')),
  -- Khusus mitra: persen bagi hasil. Kosong = pakai default di worker/data/mitra.json.
  mitra_persen integer check (mitra_persen between 0 and 100),
  dibuat timestamptz not null default now()
);
create index if not exists profiles_email_idx on public.profiles (lower(email));
create index if not exists profiles_peran_idx on public.profiles (peran);

-- Profil dibuat otomatis untuk setiap akun baru. Peran SELALU 'pelanggan':
-- metadata dari pendaftar (raw_user_meta_data) hanya dipakai untuk nama & WhatsApp.
create or replace function public.buat_profil_baru()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, nama, whatsapp)
  values (
    new.id,
    coalesce(new.email, ''),
    left(coalesce(new.raw_user_meta_data ->> 'nama', ''), 60),
    left(coalesce(new.raw_user_meta_data ->> 'whatsapp', ''), 20)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists saat_akun_dibuat on auth.users;
create trigger saat_akun_dibuat
  after insert on auth.users
  for each row execute function public.buat_profil_baru();

-- Akun yang sudah ada sebelum file ini dijalankan juga dibuatkan profil.
insert into public.profiles (id, email)
select u.id, coalesce(u.email, '') from auth.users u
on conflict (id) do nothing;

-- ---------- Pesanan ----------
create table if not exists public.pesanan (
  id text primary key check (id ~ '^PKS-[0-9]{8}-[A-Z2-9]{6}$'),
  pelanggan_id uuid not null references public.profiles (id) on delete restrict,
  mitra_id uuid references public.profiles (id) on delete set null,
  -- menunggu (belum bayar) | lunas (bayar muka diterima) | gagal | dibatalkan | selesai (barang sampai)
  status text not null default 'menunggu'
    check (status in ('menunggu', 'lunas', 'gagal', 'dibatalkan', 'selesai')),
  nama text not null,
  whatsapp text not null,
  asal text not null,
  tujuan text not null,
  area_asal text,
  area_tujuan text,
  jarak_km numeric,
  tanggal date not null,
  jam text not null,
  ukuran text not null,
  ukuran_label text not null,
  tenaga integer not null default 0,
  lantai integer not null default 0,
  catatan text not null default '',
  rincian jsonb not null default '[]'::jsonb,
  -- Semua nominal dihitung Worker (server), bukan browser.
  total integer not null check (total > 0),
  bayar_muka integer not null check (bayar_muka > 0),
  sisa integer not null check (sisa >= 0),
  metode_bayar text,
  dibuat timestamptz not null default now(),
  dibayar timestamptz,
  selesai timestamptz
);
create index if not exists pesanan_pelanggan_idx on public.pesanan (pelanggan_id, dibuat desc);
create index if not exists pesanan_mitra_idx on public.pesanan (mitra_id, tanggal);
create index if not exists pesanan_status_idx on public.pesanan (status, dibuat desc);

-- ---------- Hak akses ----------
alter table public.profiles enable row level security;
alter table public.pesanan enable row level security;

revoke all on public.profiles from anon, authenticated;
revoke all on public.pesanan from anon, authenticated;
grant all on public.profiles to service_role;
grant all on public.pesanan to service_role;

revoke execute on function public.buat_profil_baru() from public, anon, authenticated;

-- ---------- Admin pertama ----------
-- Setelah kamu daftar lewat website, jadikan akunmu admin dengan menjalankan
-- (ganti emailnya) di SQL Editor:
--
--   update public.profiles set peran = 'admin' where lower(email) = lower('emailmu@contoh.com');
--
-- Setelah itu admin bisa menjadikan akun lain mitra/admin dari halaman /admin.html.

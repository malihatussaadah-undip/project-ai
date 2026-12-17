-- Niagaku — skema Supabase
-- Jalankan seluruh file ini di Supabase Dashboard > SQL Editor.
--
-- Catatan keamanan:
-- * RLS aktif di semua tabel.
-- * Browser (role authenticated) hanya boleh SELECT data miliknya sendiri.
-- * Tidak ada policy INSERT/UPDATE/DELETE untuk browser.
-- * Semua perubahan kuota, caption, dan transaksi dilakukan server memakai
--   service_role (kunci hanya ada di server, tidak pernah di browser).
-- * GRANT ditulis eksplisit karena opsi "Grant API access to new tables
--   automatically" dimatikan.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Tabel
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null default '',
  full_name text not null default '',
  quota integer not null default 3 check (quota >= 0),
  plan text not null default 'free' check (plan in ('free', 'umkm')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.captions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_name text not null,
  price text not null,
  advantages text not null,
  target text,
  tone text not null,
  captions jsonb not null check (
    jsonb_typeof(captions) = 'array'
    and jsonb_array_length(captions) = 3
  ),
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan text not null default 'umkm' check (plan in ('umkm')),
  plan_name text not null,
  generate_count integer not null check (generate_count > 0),
  amount integer not null check (amount >= 0),
  method text not null default 'qris' check (method in ('qris')),
  status text not null default 'menunggu' check (status in ('menunggu', 'lunas')),
  snap_token text,
  snap_redirect_url text,
  payment_type text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index if not exists captions_user_created_idx
  on public.captions (user_id, created_at desc);

create index if not exists transactions_user_created_idx
  on public.transactions (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Profil otomatis untuk setiap user baru (kuota gratis = 3 generate)
-- ---------------------------------------------------------------------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, quota, plan)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    3,
    'free'
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Fungsi server untuk kuota dan transaksi
-- Semua fungsi di bawah hanya dapat dipanggil service_role (server).
-- ---------------------------------------------------------------------------

create or replace function public.kurangi_kuota(p_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  sisa integer;
begin
  update public.profiles
    set quota = quota - 1,
        updated_at = now()
    where id = p_user_id
      and quota > 0
    returning quota into sisa;

  return sisa;
end;
$$;

create or replace function public.kembalikan_kuota(p_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  sisa integer;
begin
  update public.profiles
    set quota = quota + 1,
        updated_at = now()
    where id = p_user_id
    returning quota into sisa;

  return sisa;
end;
$$;

create or replace function public.konfirmasi_transaksi_midtrans(
  p_transaction_id uuid,
  p_amount integer,
  p_payment_type text default null
)
returns public.transactions
language plpgsql
security definer
set search_path = public
as $$
declare
  trx public.transactions;
begin
  select *
    into trx
    from public.transactions
    where id = p_transaction_id
    for update;

  if not found then
    return null;
  end if;

  -- Idempoten: notifikasi Midtrans bisa datang lebih dari sekali. Setelah
  -- status lunas, kuota tidak boleh ditambahkan lagi.
  if trx.status = 'lunas' then
    return trx;
  end if;

  if trx.amount <> p_amount then
    raise exception 'Nominal pembayaran tidak cocok';
  end if;

  update public.transactions
    set status = 'lunas',
        paid_at = now(),
        payment_type = coalesce(p_payment_type, payment_type)
    where id = trx.id
    returning * into trx;

  update public.profiles
    set quota = quota + trx.generate_count,
        plan = 'umkm',
        updated_at = now()
    where id = trx.user_id;

  return trx;
end;
$$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.captions enable row level security;
alter table public.transactions enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "captions_select_own" on public.captions;
create policy "captions_select_own"
  on public.captions
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own"
  on public.transactions
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- GRANT eksplisit
-- ---------------------------------------------------------------------------

grant usage on schema public to anon, authenticated, service_role;

revoke all on table public.profiles from anon, authenticated;
revoke all on table public.captions from anon, authenticated;
revoke all on table public.transactions from anon, authenticated;

grant select on table public.profiles to authenticated;
grant select on table public.captions to authenticated;
grant select on table public.transactions to authenticated;

grant all privileges on table public.profiles to service_role;
grant all privileges on table public.captions to service_role;
grant all privileges on table public.transactions to service_role;

-- service_role butuh akses ke auth.users untuk trigger? Trigger berjalan
-- sebagai owner fungsi (security definer), jadi tidak perlu grant ke auth.users.

revoke all on function public.kurangi_kuota(uuid) from public, anon, authenticated;
revoke all on function public.kembalikan_kuota(uuid) from public, anon, authenticated;
revoke all on function public.konfirmasi_transaksi_midtrans(uuid, integer, text) from public, anon, authenticated;

grant execute on function public.kurangi_kuota(uuid) to service_role;
grant execute on function public.kembalikan_kuota(uuid) to service_role;
grant execute on function public.konfirmasi_transaksi_midtrans(uuid, integer, text) to service_role;

-- Niagaku — migrasi pembayaran Midtrans Snap Sandbox
-- Jalankan file ini di Supabase Dashboard > SQL Editor SETELAH schema.sql.
--
-- Perubahan:
-- * menambah kolom token Snap pada tabel transactions;
-- * menghapus fungsi simulasi bayar_transaksi();
-- * menambah fungsi konfirmasi Midtrans yang idempoten dan memakai row lock;
-- * menulis GRANT eksplisit karena grant otomatis untuk tabel/fungsi baru
--   dimatikan.

alter table public.transactions
  add column if not exists snap_token text,
  add column if not exists snap_redirect_url text,
  add column if not exists payment_type text;

drop function if exists public.bayar_transaksi(uuid, uuid);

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

-- GRANT eksplisit
grant usage on schema public to service_role;

grant all privileges on table public.transactions to service_role;

revoke all on function public.konfirmasi_transaksi_midtrans(uuid, integer, text)
  from public, anon, authenticated;

grant execute on function public.konfirmasi_transaksi_midtrans(uuid, integer, text)
  to service_role;

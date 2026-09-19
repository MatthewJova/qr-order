-- Migrasi stok otomatis — JALANKAN HANYA jika DB sudah ada tabel lama
-- (tabels/categories/menus/orders dari schema versi awal) tapi belum ada kolom stok.
-- Jika DB masih kosong / gagal di tengah jalan: jalankan supabase/schema.sql saja.
alter table public.menus add column if not exists stock_qty int not null default 0;
alter table public.menus add column if not exists track_stock boolean not null default true;
alter table public.menus drop constraint if exists menus_stock_qty_check;
alter table public.menus add constraint menus_stock_qty_check check (stock_qty >= 0);

-- order_id TANPA FK agar file ini tidak error 42P01 di DB yang belum ada tabel orders.
-- (schema.sql versi penuh tetap pakai FK karena urutannya sudah benar.)
create table if not exists public.stock_moves (
  id bigint generated always as identity primary key,
  menu_id uuid references public.menus(id) on delete cascade,
  delta int not null,
  reason text not null default 'manual',
  order_id uuid,
  created_at timestamptz not null default now()
);
alter table public.stock_moves enable row level security;
drop policy if exists "admin all stock_moves" on public.stock_moves;
create policy "admin all stock_moves" on public.stock_moves
  for all to authenticated using (true) with check (true);

create or replace function public.decrement_menu_stock(p_menu_id uuid, p_qty int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_track boolean;
  v_stock int;
  v_avail boolean;
begin
  select track_stock, stock_qty, is_available
    into v_track, v_stock, v_avail
    from public.menus where id = p_menu_id for update;
  if not found then return false; end if;
  if not v_avail then return false; end if;
  if coalesce(v_track, true) = false then return true; end if;
  if v_stock < p_qty then return false; end if;
  update public.menus set stock_qty = stock_qty - p_qty where id = p_menu_id;
  return true;
end;
$$;

create or replace function public.increment_menu_stock(p_menu_id uuid, p_qty int)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.menus set stock_qty = stock_qty + p_qty where id = p_menu_id;
end;
$$;

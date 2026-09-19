-- QR Table Order — Virgin Cake & Bakery
-- Jalankan di Supabase Dashboard > SQL Editor (copy semua, Run).
-- Supabase-only, tanpa service tambahan.
-- Aman di-run ulang (idempotent).

create extension if not exists "pgcrypto";

-- ============ TABLES ============
create table if not exists public.tables (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  sort_order int not null default 0
);

create table if not exists public.menus (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories(id) on delete set null,
  name text not null,
  price int not null check (price >= 0),
  image_url text,
  is_available boolean not null default true,
  is_featured boolean not null default false,
  stock_qty int not null default 0 check (stock_qty >= 0),
  track_stock boolean not null default true,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  store_name text not null default 'Virgin Cake & Bakery',
  store_branch text not null default 'Semarang',
  qris_image_url text,
  logo_url text,
  constraint single_row check (id = 1)
);
insert into public.settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  table_id uuid references public.tables(id) on delete set null,
  status text not null default 'pending'
    check (status in ('pending','cooking','served','done','cancelled')),
  payment_method text not null default 'pay_counter'
    check (payment_method in ('pay_now','pay_counter')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid','waiting_verification','paid','rejected')),
  total int not null default 0 check (total >= 0),
  customer_note text check (char_length(customer_note) <= 200),
  proof_image_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  menu_id uuid references public.menus(id) on delete set null,
  menu_name text not null,
  unit_price int not null,
  qty int not null check (qty > 0 and qty <= 20),
  note text check (char_length(note) <= 100)
);

-- Anti-spam Supabase-only: catat percobaan order per meja
create table if not exists public.order_attempts (
  id bigint generated always as identity primary key,
  table_id uuid,
  ip_hash text,
  created_at timestamptz not null default now()
);
create index if not exists idx_attempts_table_time
  on public.order_attempts (table_id, created_at);

-- Riwayat stok: siapa nambah/ngurangin, kapan, kenapa.
-- SENGAJA DI BAWAH orders agar FK order_id valid (kalau di atas → error 42P01).
create table if not exists public.stock_moves (
  id bigint generated always as identity primary key,
  menu_id uuid references public.menus(id) on delete cascade,
  delta int not null,
  reason text not null default 'manual',
  order_id uuid references public.orders(id) on delete set null,
  created_at timestamptz not null default now()
);

-- ============ RLS ============
alter table public.tables enable row level security;
alter table public.categories enable row level security;
alter table public.menus enable row level security;
alter table public.settings enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.order_attempts enable row level security;
alter table public.stock_moves enable row level security;

-- Public: baca meja aktif, kategori, menu tersedia, settings
drop policy if exists "public read active tables" on public.tables;
create policy "public read active tables" on public.tables
  for select to anon using (is_active = true);

drop policy if exists "public read categories" on public.categories;
create policy "public read categories" on public.categories
  for select to anon using (true);

drop policy if exists "public read available menus" on public.menus;
create policy "public read available menus" on public.menus
  for select to anon using (true);

drop policy if exists "public read settings" on public.settings;
create policy "public read settings" on public.settings
  for select to anon using (true);

-- Public: boleh INSERT order + items (validasi total di server via service_role,
-- policy ini hanya pintu; API route menghitung ulang total dari harga DB)
drop policy if exists "public insert orders" on public.orders;
create policy "public insert orders" on public.orders
  for insert to anon with check (true);

drop policy if exists "public insert order_items" on public.order_items;
create policy "public insert order_items" on public.order_items
  for insert to anon with check (true);

-- Admin (authenticated): full access via policy sederhana.
-- Untuk keamanan lebih ketat, batasi user admin lewat Supabase Auth + app logic.
drop policy if exists "admin all tables" on public.tables;
create policy "admin all tables" on public.tables
  for all to authenticated using (true) with check (true);

drop policy if exists "admin all categories" on public.categories;
create policy "admin all categories" on public.categories
  for all to authenticated using (true) with check (true);

drop policy if exists "admin all menus" on public.menus;
create policy "admin all menus" on public.menus
  for all to authenticated using (true) with check (true);

drop policy if exists "admin all settings" on public.settings;
create policy "admin all settings" on public.settings
  for all to authenticated using (true) with check (true);

drop policy if exists "admin all orders" on public.orders;
create policy "admin all orders" on public.orders
  for all to authenticated using (true) with check (true);

drop policy if exists "admin all order_items" on public.order_items;
create policy "admin all order_items" on public.order_items
  for all to authenticated using (true) with check (true);

drop policy if exists "admin all attempts" on public.order_attempts;
create policy "admin all attempts" on public.order_attempts
  for all to authenticated using (true) with check (true);

drop policy if exists "admin all stock_moves" on public.stock_moves;
create policy "admin all stock_moves" on public.stock_moves
  for all to authenticated using (true) with check (true);

-- ============ RPC ATOMIC STOK (anti-oversell, Supabase-only) ============
-- Kurangi stok 1 menu secara atomik. Return true jika sukses, false jika stok kurang.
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
  if coalesce(v_track, true) = false then return true; end if; -- tanpa batas stok
  if v_stock < p_qty then return false; end if;
  update public.menus set stock_qty = stock_qty - p_qty where id = p_menu_id;
  return true;
end;
$$;

-- Kembalikan stok (dipakai saat order dibatalkan)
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

-- ============ STORAGE ============
-- Buat manual di Dashboard > Storage (atau via API):
--   bucket "menu-images"  (public)
--   bucket "payment-proofs" (PRIVATE)
--   bucket "assets" (public, untuk logo + QRIS)
--
-- Policy storage contoh (jalankan jika bucket sudah ada):
-- create policy "public read menu images" on storage.objects
--   for select to anon using (bucket_id = 'menu-images');
-- create policy "admin write menu images" on storage.objects
--   for insert to authenticated with check (bucket_id = 'menu-images');

-- ============ SEED contoh ============
insert into public.categories (name, sort_order) values
  ('Terlaris', 1), ('Roti', 2), ('Bakpao', 3), ('Jajan Pasar', 4)
on conflict do nothing;

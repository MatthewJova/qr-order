-- SEED DUMMY 30 menu Virgin-style — jalankan di SQL Editor (copy semua, Run).
-- Idempotent: aman di-run ulang (pakai WHERE NOT EXISTS, tidak duplikat).
-- Harga & stok DUMMY — wajib diganti harga asli sebelum production.
-- Foto belum termasuk (pakai placeholder di aplikasi).

-- ============ KATEGORI TAMBAHAN ============
insert into public.categories (name, sort_order)
select 'Cake', 5 where not exists (select 1 from public.categories where name = 'Cake');
insert into public.categories (name, sort_order)
select 'Pudding & Dessert', 6 where not exists (select 1 from public.categories where name = 'Pudding & Dessert');
insert into public.categories (name, sort_order)
select 'Snack Box', 7 where not exists (select 1 from public.categories where name = 'Snack Box');
insert into public.categories (name, sort_order)
select 'Minuman', 8 where not exists (select 1 from public.categories where name = 'Minuman');

-- ============ ROTI (8) ============
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Roti' limit 1), 'Roti Sosis Boat', 4800, 40, true, true, false, 'Roti lembut isi sosis + mayo'
where not exists (select 1 from public.menus where name = 'Roti Sosis Boat');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Roti' limit 1), 'Roti Ayam Wijen Hitam', 6000, 35, true, true, false, 'Isi ayam gurih tabur wijen'
where not exists (select 1 from public.menus where name = 'Roti Ayam Wijen Hitam');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Roti' limit 1), 'Roti Pizza Mini', 6500, 28, true, true, false, 'Topping sosis, jagung & keju'
where not exists (select 1 from public.menus where name = 'Roti Pizza Mini');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Roti' limit 1), 'Charlie Angel', 6000, 22, true, true, false, 'Roti manis isi coklat'
where not exists (select 1 from public.menus where name = 'Charlie Angel');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Roti' limit 1), 'Che Che Baby', 6000, 18, true, true, false, 'Roti abon ayam gurih'
where not exists (select 1 from public.menus where name = 'Che Che Baby');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Roti' limit 1), 'Pisang Lilit Coklat', 36000, 12, true, true, false, 'Pisang raja lilit roti isi coklat'
where not exists (select 1 from public.menus where name = 'Pisang Lilit Coklat');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Roti' limit 1), 'Pisang Lilit Keju', 36000, 3, true, true, false, 'Pisang raja lilit roti topping keju'
where not exists (select 1 from public.menus where name = 'Pisang Lilit Keju');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Roti' limit 1), 'Cromboloni Coklat', 15000, 15, true, true, true, 'Croissant-bomboloni lumer, favorit anak muda'
where not exists (select 1 from public.menus where name = 'Cromboloni Coklat');

-- ============ BAKPAO (4) ============
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Bakpao' limit 1), 'Bakpao Coklat', 7500, 50, true, true, true, 'Isi coklat lumer, paling laris'
where not exists (select 1 from public.menus where name = 'Bakpao Coklat');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Bakpao' limit 1), 'Bakpao Mocca Coklat', 8000, 30, true, true, false, 'Kulit mocca isi coklat spesial'
where not exists (select 1 from public.menus where name = 'Bakpao Mocca Coklat');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Bakpao' limit 1), 'Bakpao Ayam', 8500, 25, true, true, false, 'Isi ayam kecap gurih'
where not exists (select 1 from public.menus where name = 'Bakpao Ayam');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Bakpao' limit 1), 'Bakpao Kacang Hijau', 7000, 20, true, true, false, 'Isi kacang hijau manis legit'
where not exists (select 1 from public.menus where name = 'Bakpao Kacang Hijau');

-- ============ CAKE (5) ============
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Cake' limit 1), 'Bolu Kukus Mekar', 7500, 45, true, true, true, 'Mekar merekah, lembut di mulut'
where not exists (select 1 from public.menus where name = 'Bolu Kukus Mekar');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Cake' limit 1), 'Chiffon Premium Pandan', 42000, 10, true, true, false, 'Super lembut aroma pandan asli'
where not exists (select 1 from public.menus where name = 'Chiffon Premium Pandan');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Cake' limit 1), 'Banana Cheese Cake', 42000, 8, true, true, false, 'Pisang + keju lumer'
where not exists (select 1 from public.menus where name = 'Banana Cheese Cake');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Cake' limit 1), 'Lapis Semarang', 12000, 12, true, true, true, 'Legit 2 lapis khas Semarang'
where not exists (select 1 from public.menus where name = 'Lapis Semarang');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Cake' limit 1), 'Cake Tape Keju', 18000, 0, true, true, false, 'Contoh stok habis — fermentasi tape + keju'
where not exists (select 1 from public.menus where name = 'Cake Tape Keju');

-- ============ JAJAN PASAR (7) ============
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Jajan Pasar' limit 1), 'Arem-Arem Ayam', 5000, 40, true, true, true, 'Lontong isi ayam gurih'
where not exists (select 1 from public.menus where name = 'Arem-Arem Ayam');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Jajan Pasar' limit 1), 'Lemper Ayam', 4500, 36, true, true, false, 'Ketan isi ayam suwir'
where not exists (select 1 from public.menus where name = 'Lemper Ayam');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Jajan Pasar' limit 1), 'Sosis Solo', 6000, 24, true, true, false, 'Kulit dadar isi ayam, favorit hajatan'
where not exists (select 1 from public.menus where name = 'Sosis Solo');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Jajan Pasar' limit 1), 'Pie Susu', 9000, 16, true, true, false, 'Renah, manis, lumer'
where not exists (select 1 from public.menus where name = 'Pie Susu');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Jajan Pasar' limit 1), 'Wingko Babat', 8000, 14, true, true, false, 'Kelapa legit khas pantura'
where not exists (select 1 from public.menus where name = 'Wingko Babat');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Jajan Pasar' limit 1), 'Bubur Sumsum', 7000, 4, true, true, false, 'Gurih santan + gula merah'
where not exists (select 1 from public.menus where name = 'Bubur Sumsum');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Jajan Pasar' limit 1), 'Martabak Mini Coklat', 5500, 0, true, true, false, 'Contoh stok habis — mini tabur coklat'
where not exists (select 1 from public.menus where name = 'Martabak Mini Coklat');

-- ============ PUDDING & DESSERT (2) ============
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Pudding & Dessert' limit 1), 'Puding Coklat Susu', 12000, 20, true, true, false, 'Lembut + vla vanila'
where not exists (select 1 from public.menus where name = 'Puding Coklat Susu');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Pudding & Dessert' limit 1), 'Puding Buah Segar', 15000, 5, true, true, false, 'Topping buah asli musiman'
where not exists (select 1 from public.menus where name = 'Puding Buah Segar');

-- ============ SNACK BOX (2) ============
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Snack Box' limit 1), 'Snack Box Hemat Isi 3', 15000, 0, false, true, false, 'PO harian — tanpa batas stok'
where not exists (select 1 from public.menus where name = 'Snack Box Hemat Isi 3');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Snack Box' limit 1), 'Snack Box Premium Isi 5', 25000, 20, true, true, false, 'Cocok rapat & hajatan'
where not exists (select 1 from public.menus where name = 'Snack Box Premium Isi 5');

-- ============ MINUMAN (2) ============
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Minuman' limit 1), 'Es Teh Manis', 5000, 50, true, true, false, 'Teh melati diseduh fresh'
where not exists (select 1 from public.menus where name = 'Es Teh Manis');
insert into public.menus (category_id, name, price, stock_qty, track_stock, is_available, is_featured, description)
select (select id from public.categories where name = 'Minuman' limit 1), 'Kopi Susu Gula Aren', 12000, 25, true, true, false, 'Espresso + susu + aren asli'
where not exists (select 1 from public.menus where name = 'Kopi Susu Gula Aren');

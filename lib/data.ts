export type TableRow = {
  id: string;
  code: string;
  name: string;
  is_active: boolean;
};

export type Category = { id: string; name: string; sort_order: number };

export type Menu = {
  id: string;
  category_id: string | null;
  name: string;
  price: number;
  image_url: string | null;
  is_available: boolean;
  is_featured: boolean;
  stock_qty: number;
  track_stock: boolean;
  description: string | null;
};

export const isSoldOut = (m: Pick<Menu, "is_available" | "stock_qty" | "track_stock">) =>
  !m.is_available || (m.track_stock !== false && m.stock_qty <= 0);

export type OrderStatus =
  | "pending"
  | "cooking"
  | "served"
  | "done"
  | "cancelled";

export type OrderItemInput = { menu_id: string; qty: number; note?: string };

export const rupiah = (n: number) =>
  "Rp " + Number(n || 0).toLocaleString("id-ID");

// Demo fallback biar UI bisa dilihat sebelum Supabase disetting
export const DEMO_CATEGORIES: Category[] = [
  { id: "c1", name: "Terlaris", sort_order: 1 },
  { id: "c2", name: "Roti", sort_order: 2 },
  { id: "c3", name: "Bakpao", sort_order: 3 },
  { id: "c4", name: "Jajan Pasar", sort_order: 4 },
];

export const DEMO_MENUS: Menu[] = [
  { id: "m1", category_id: "c1", name: "Bolu Kukus", price: 7500, image_url: null, is_available: true, is_featured: true, stock_qty: 24, track_stock: true, description: "Lembut & mekar" },
  { id: "m2", category_id: "c4", name: "Arem-Arem", price: 5000, image_url: null, is_available: true, is_featured: true, stock_qty: 30, track_stock: true, description: "Isi ayam gurih" },
  { id: "m3", category_id: "c2", name: "Roti Sosis Boat", price: 4800, image_url: null, is_available: true, is_featured: false, stock_qty: 3, track_stock: true, description: "Sosis + mayo" },
  { id: "m4", category_id: "c3", name: "Bakpao Coklat", price: 7500, image_url: null, is_available: true, is_featured: false, stock_qty: 50, track_stock: true, description: "Coklat lumer" },
  { id: "m5", category_id: "c4", name: "Lapis Semarang", price: 12000, image_url: null, is_available: true, is_featured: true, stock_qty: 12, track_stock: true, description: "Legit 2 lapis" },
  { id: "m6", category_id: "c2", name: "Chiffon Premium", price: 42000, image_url: null, is_available: false, is_featured: false, stock_qty: 0, track_stock: true, description: "Stok habis (contoh)" },
];

export const randomCode = (prefix = "MEJA") => {
  const n = String(Math.floor(Math.random() * 90 + 10));
  const s = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${n}-${s}`;
};

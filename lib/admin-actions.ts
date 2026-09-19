"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createSupabaseAdmin, createSupabaseServer, isSupabaseConfigured } from "@/lib/supabase";
import { randomCode } from "@/lib/data";

function needEnv() {
  if (!isSupabaseConfigured()) throw new Error("Supabase belum disetting. Isi .env.local dulu.");
}

async function requireAdmin() {
  needEnv();
  const supabase = await createSupabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");
}

export async function loginAction(formData: FormData) {
  needEnv();
  const email = String(formData.get("email") || "");
  const password = String(formData.get("password") || "");
  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: error.message };
  redirect("/admin");
}

export async function logoutAction() {
  const supabase = await createSupabaseServer();
  await supabase.auth.signOut();
  redirect("/admin/login");
}

// Generate signed URL fresh untuk bukti bayar (bucket private).
// Disimpan di DB hanya path-nya, jadi link tidak kedaluwarsa.
export async function getProofUrlAction(path: string) {
  await requireAdmin();
  const p = path.slice(0, 500);
  if (!p) return { error: "Path kosong." };
  if (/^https?:\/\//i.test(p)) return { url: p }; // data lama (signed URL) → buka langsung
  const admin = createSupabaseAdmin();
  const { data, error } = await admin.storage
    .from("payment-proofs")
    .createSignedUrl(p, 60 * 60);
  if (error || !data?.signedUrl) return { error: error?.message || "Gagal membuat link bukti." };
  return { url: data.signedUrl };
}

export async function createTablesAction(formData: FormData) {
  await requireAdmin();
  const prefix = String(formData.get("prefix") || "MEJA").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 10) || "MEJA";
  const count = Math.min(Math.max(Number(formData.get("count")) || 1, 1), 100);
  const admin = createSupabaseAdmin();
  const rows = Array.from({ length: count }, (_, i) => {
    const code = randomCode(prefix);
    return { code, name: `${prefix} ${code.split("-")[1] ?? i + 1}` };
  });
  const { error } = await admin.from("tables").insert(rows);
  if (error) return { error: error.message };
  revalidatePath("/admin/tables");
  return { ok: true, count };
}

export async function toggleTableAction(id: string, active: boolean) {
  await requireAdmin();
  const admin = createSupabaseAdmin();
  await admin.from("tables").update({ is_active: active }).eq("id", id);
  revalidatePath("/admin/tables");
}

export async function regenerateCodeAction(id: string) {
  await requireAdmin();
  const admin = createSupabaseAdmin();
  await admin.from("tables").update({ code: randomCode() }).eq("id", id);
  revalidatePath("/admin/tables");
}

export async function deleteTableAction(id: string) {
  await requireAdmin();
  const admin = createSupabaseAdmin();
  await admin.from("tables").delete().eq("id", id);
  revalidatePath("/admin/tables");
}

export async function updateOrderAction(id: string, patch: { status?: string; payment_status?: string }) {
  await requireAdmin();
  const admin = createSupabaseAdmin();
  const allowed = ["pending", "cooking", "served", "done", "cancelled"];
  const allowedPay = ["unpaid", "waiting_verification", "paid", "rejected"];
  const data: Record<string, string> = {};
  if (patch.status && allowed.includes(patch.status)) data.status = patch.status;
  if (patch.payment_status && allowedPay.includes(patch.payment_status)) data.payment_status = patch.payment_status;
  if (Object.keys(data).length === 0) return { error: "Tidak ada perubahan valid." };

  // Ambil status lama biar restore stok hanya sekali saat transisi → cancelled,
  // plus metode & status bayar untuk aturan auto-paid di bawah.
  const { data: prev } = await admin
    .from("orders")
    .select("status, payment_method, payment_status")
    .eq("id", id)
    .single();
  const prevStatus = (prev as { status?: string } | null)?.status;
  const prevMethod = (prev as { payment_method?: string } | null)?.payment_method;
  const prevPay = (prev as { payment_status?: string } | null)?.payment_status;

  // Semi-otomatis: done + bayar-di-kasir yang masih unpaid => paid.
  // Tidak berlaku untuk QRIS (tetap verifikasi manual) & yang sudah paid/rejected.
  if (data.status === "done" && prevMethod === "pay_counter" && prevPay === "unpaid") {
    data.payment_status = "paid";
  }

  const { error } = await admin.from("orders").update(data).eq("id", id);
  if (error) return { error: error.message };

  // Cancel = kembalikan stok otomatis (hanya jika sebelumnya bukan cancelled)
  if (data.status === "cancelled" && prevStatus !== "cancelled") {
    const { data: items } = await admin.from("order_items").select("menu_id, qty").eq("order_id", id);
    for (const it of (items ?? []) as { menu_id: string | null; qty: number }[]) {
      if (!it.menu_id) continue;
      await admin.rpc("increment_menu_stock", { p_menu_id: it.menu_id, p_qty: it.qty });
      await admin.from("stock_moves").insert({ menu_id: it.menu_id, delta: it.qty, reason: "cancel_restore", order_id: id });
    }
  }
  revalidatePath("/admin");
  return { ok: true };
}

export async function saveMenuAction(formData: FormData) {
  await requireAdmin();
  const admin = createSupabaseAdmin();
  const id = String(formData.get("id") || "");
  const stockQty = Math.max(0, Math.floor(Number(formData.get("stock_qty")) || 0));
  const payload = {
    name: String(formData.get("name") || "").slice(0, 100),
    price: Math.max(0, Number(formData.get("price")) || 0),
    category_id: String(formData.get("category_id") || "") || null,
    is_available: formData.get("is_available") === "on",
    is_featured: formData.get("is_featured") === "on",
    stock_qty: stockQty,
    track_stock: formData.get("track_stock") === "on",
    description: String(formData.get("description") || "").slice(0, 300) || null,
  };
  if (!payload.name) return { error: "Nama wajib." };
  if (id) {
    const { error } = await admin.from("menus").update(payload).eq("id", id);
    if (error) return { error: error.message };
  } else {
    const { data, error } = await admin.from("menus").insert(payload).select("id").single();
    if (error) return { error: error.message };
    const menuId = (data as { id: string } | null)?.id;
    if (menuId && stockQty > 0) {
      await admin.from("stock_moves").insert({ menu_id: menuId, delta: stockQty, reason: "stok_awal" });
    }
  }
  revalidatePath("/admin/menus");
  return { ok: true };
}

// Tambah/kurang stok manual (restock pagi, koreksi rusak/hilang).
// delta bisa positif (tambah) atau negatif (koreksi). Atomik via RPC
// (aman dari race 2 admin) dan dijaga agar tidak minus.
export async function adjustStockAction(menuId: string, delta: number, reason = "manual") {
  await requireAdmin();
  if (!menuId) return { error: "Menu tidak valid." };
  const d = Math.trunc(delta);
  if (!Number.isFinite(d) || d === 0 || Math.abs(d) > 10000)
    return { error: "Delta tidak valid (-10000..10000, bukan 0)." };
  const admin = createSupabaseAdmin();
  const { data: existing } = await admin
    .from("menus")
    .select("id, is_available")
    .eq("id", menuId)
    .single();
  if (!existing) return { error: "Menu tidak ditemukan." };
  if (d < 0 && !(existing as { is_available: boolean }).is_available)
    return { error: "Menu sedang nonaktif. Aktifkan dulu sebelum koreksi stok." };
  if (d > 0) {
    const { error } = await admin.rpc("increment_menu_stock", { p_menu_id: menuId, p_qty: d });
    if (error) return { error: error.message };
  } else {
    const { data: ok, error } = await admin.rpc("decrement_menu_stock", {
      p_menu_id: menuId,
      p_qty: -d,
    });
    if (error) return { error: error.message };
    if (ok !== true) return { error: "Stok tidak cukup untuk dikurangi." };
  }
  await admin.from("stock_moves").insert({ menu_id: menuId, delta: d, reason: reason.slice(0, 50) });
  const { data: menu } = await admin.from("menus").select("stock_qty").eq("id", menuId).single();
  const stock = (menu as { stock_qty: number } | null)?.stock_qty ?? null;
  revalidatePath("/admin/menus");
  return { ok: true, stock };
}

export async function toggleMenuAvailableAction(id: string, available: boolean) {
  await requireAdmin();
  const admin = createSupabaseAdmin();
  const { error } = await admin.from("menus").update({ is_available: available }).eq("id", id);
  if (error) return { error: error.message };
  revalidatePath("/admin/menus");
  return { ok: true };
}

export async function deleteMenuAction(id: string) {
  await requireAdmin();
  const admin = createSupabaseAdmin();
  await admin.from("menus").delete().eq("id", id);
  revalidatePath("/admin/menus");
}

export async function saveSettingsAction(formData: FormData) {
  await requireAdmin();
  const admin = createSupabaseAdmin();
  const payload = {
    store_name: String(formData.get("store_name") || "Virgin Cake & Bakery").slice(0, 100),
    store_branch: String(formData.get("store_branch") || "Semarang").slice(0, 100),
    qris_image_url: String(formData.get("qris_image_url") || "").slice(0, 500) || null,
    logo_url: String(formData.get("logo_url") || "").slice(0, 500) || null,
  };
  const { error } = await admin.from("settings").upsert({ id: 1, ...payload });
  if (error) return { error: error.message };
  revalidatePath("/admin/settings");
  return { ok: true };
}

import { NextResponse } from "next/server";
import {
  createSupabaseAdmin,
  createSupabaseServer,
  isSupabaseConfigured,
} from "@/lib/supabase";

type Body = {
  table_code?: string;
  payment_method?: "pay_now" | "pay_counter";
  customer_note?: string;
  proof_image_url?: string;
  items?: { menu_id: string; qty: number }[];
};

const sanitize = (s: unknown, max: number) =>
  typeof s === "string" ? s.slice(0, max).replace(/[<>"']/g, "") : "";

export async function POST(req: Request) {
  let body: Body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body tidak valid." }, { status: 400 });
  }

  const tableCode = sanitize(body.table_code, 32).toUpperCase();
  const items = Array.isArray(body.items) ? body.items.slice(0, 20) : [];
  const paymentMethod = body.payment_method === "pay_now" ? "pay_now" : "pay_counter";
  const note = sanitize(body.customer_note, 200);
  const proofUrl = sanitize(body.proof_image_url, 500);

  if (!tableCode) return NextResponse.json({ error: "Kode meja wajib." }, { status: 400 });
  if (items.length === 0) return NextResponse.json({ error: "Keranjang kosong." }, { status: 400 });
  for (const it of items) {
    if (!it.menu_id || !Number.isInteger(it.qty) || it.qty < 1 || it.qty > 20)
      return NextResponse.json({ error: "Qty tidak valid (1-20)." }, { status: 400 });
  }
  if (paymentMethod === "pay_now" && isSupabaseConfigured() && !proofUrl)
    return NextResponse.json({ error: "Bukti bayar wajib untuk bayar sekarang." }, { status: 400 });

  // Demo mode (belum setting Supabase): kembalikan order fake biar UI bisa dicoba
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ order_id: `demo-${Date.now()}`, demo: true });
  }

  try {
    const admin = createSupabaseAdmin();
    const ip =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const ipHash = Buffer.from(ip).toString("base64").slice(0, 32);

    // 1. Validasi meja aktif
    const { data: table } = await admin
      .from("tables")
      .select("id, is_active")
      .eq("code", tableCode)
      .single();
    if (!table || !(table as { is_active: boolean }).is_active)
      return NextResponse.json({ error: "QR meja tidak valid / nonaktif." }, { status: 400 });
    const tableId = (table as { id: string }).id;

    // 2. Anti-spam Supabase-only: max 5 order aktif per meja + max 10 attempt / 10 menit
    const tenMinAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const [{ count: activeCount }, { count: attemptCount }] = await Promise.all([
      admin.from("orders").select("id", { count: "exact", head: true }).eq("table_id", tableId).not("status", "in", "(done,cancelled)"),
      admin.from("order_attempts").select("id", { count: "exact", head: true }).eq("table_id", tableId).gte("created_at", tenMinAgo),
    ]);
    if ((activeCount ?? 0) >= 5)
      return NextResponse.json({ error: "Meja ini masih punya 5 pesanan aktif. Selesaikan dulu ya." }, { status: 429 });
    if ((attemptCount ?? 0) >= 10)
      return NextResponse.json({ error: "Terlalu banyak percobaan. Coba lagi 10 menit." }, { status: 429 });
    await admin.from("order_attempts").insert({ table_id: tableId, ip_hash: ipHash });

    // 3. Hitung ulang total dari harga DB (jangan percaya client) + cek stok
    const menuIds = items.map((i) => i.menu_id);
    const { data: menus } = await admin
      .from("menus")
      .select("id, name, price, is_available, stock_qty, track_stock")
      .in("id", menuIds);
    const map = new Map(
      (menus ?? []).map((m) => [
        (m as { id: string }).id,
        m as { id: string; name: string; price: number; is_available: boolean; stock_qty: number; track_stock: boolean },
      ])
    );
    let total = 0;
    const rows = [];
    for (const it of items) {
      const m = map.get(it.menu_id);
      if (!m || !m.is_available)
        return NextResponse.json({ error: "Ada menu yang sudah habis / tidak ada." }, { status: 400 });
      if (m.track_stock !== false && m.stock_qty < it.qty)
        return NextResponse.json({ error: `"${m.name}" sisa ${m.stock_qty}, kurangi qty ya.` }, { status: 400 });
      total += m.price * it.qty;
      rows.push({ menu_id: m.id, menu_name: m.name, unit_price: m.price, qty: it.qty });
    }
    if (total <= 0 || total > 10_000_000)
      return NextResponse.json({ error: "Total tidak wajar." }, { status: 400 });

    // 4. Insert order + items, lalu kurangi stok atomik via RPC (anti-oversell).
    // Urutan ini menjaga UX demo; RPC pakai SELECT FOR UPDATE jadi race tetap aman.
    // Jika salah satu decrement gagal (stok habis duluan), order dibatalkan + stok yang
    // sudah terdecrement dikembalikan.
    const { data: order, error } = await admin
      .from("orders")
      .insert({
        table_id: tableId,
        payment_method: paymentMethod,
        payment_status: paymentMethod === "pay_now" ? "waiting_verification" : "unpaid",
        total,
        customer_note: note || null,
        proof_image_url: proofUrl || null,
      })
      .select("id")
      .single();
    if (error || !order) throw new Error(error?.message || "Gagal insert order.");
    const orderId = (order as { id: string }).id;
    const { error: itemsError } = await admin
      .from("order_items")
      .insert(rows.map((r) => ({ ...r, order_id: orderId })));
    if (itemsError) {
      await admin.from("orders").delete().eq("id", orderId);
      throw new Error(itemsError.message);
    }

    const decremented: typeof rows = [];
    for (const r of rows) {
      const menu = map.get(r.menu_id);
      if (menu && menu.track_stock === false) continue; // tanpa batas stok
      const { data: ok, error: rpcError } = await admin.rpc("decrement_menu_stock", {
        p_menu_id: r.menu_id,
        p_qty: r.qty,
      });
      if (rpcError || ok !== true) {
        // rollback: kembalikan yang sudah dikurangi + hapus order
        for (const d of decremented) {
          await admin.rpc("increment_menu_stock", { p_menu_id: d.menu_id, p_qty: d.qty });
        }
        await admin.from("order_items").delete().eq("order_id", orderId);
        await admin.from("orders").delete().eq("id", orderId);
        return NextResponse.json(
          { error: "Ada menu yang baru saja habis. Kurangi qty dan coba lagi." },
          { status: 409 }
        );
      }
      decremented.push(r);
    }
    // Catat riwayat stok per order
    if (decremented.length > 0) {
      await admin.from("stock_moves").insert(
        decremented.map((r) => ({ menu_id: r.menu_id, delta: -r.qty, reason: "order", order_id: orderId }))
      );
    }

    // Keep anon session fresh (no-op if anon client unused here)
    await createSupabaseServer().catch(() => null);

    return NextResponse.json({ order_id: orderId });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "Gagal membuat pesanan." },
      { status: 500 }
    );
  }
}

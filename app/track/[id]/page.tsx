import Link from "next/link";
import { createSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";
import { rupiah } from "@/lib/data";

const LABEL: Record<string, string> = {
  pending: "Diterima",
  cooking: "Dimasak",
  served: "Disajikan",
  done: "Selesai",
  cancelled: "Dibatalkan",
};

export default async function TrackPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  if (id.startsWith("demo-")) {
    return (
      <main className="mx-auto max-w-md px-5 py-10 text-center">
        <h1 className="text-2xl font-extrabold text-ink-900">Pesanan Demo Diterima! 🎉</h1>
        <p className="mt-2 text-sm text-ink-500">Hubungkan Supabase untuk tracking realtime asli.</p>
        <Link href="/" className="mt-5 inline-block rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white">
          Kembali
        </Link>
      </main>
    );
  }

  if (!isSupabaseConfigured()) {
    return <main className="p-10 text-center">Supabase belum disetting.</main>;
  }

  // Order dibaca via service_role (server-side only, key tidak bocor ke client).
  // Sengaja TIDAK dibuka via policy anon agar tidak bisa listing semua order via REST.
  // UUID v4 tidak bisa ditebak, jadi aman untuk link track per pesanan.
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return <main className="p-10 text-center">Pesanan tidak ditemukan.</main>;
  }

  const supabase = createSupabaseAdmin();
  const { data: order } = await supabase.from("orders").select("*, tables(code)").eq("id", id).single();
  const { data: items } = await supabase.from("order_items").select("*").eq("order_id", id);
  if (!order) return <main className="p-10 text-center">Pesanan tidak ditemukan.</main>;
  const o = order as { status: string; total: number; payment_method: string; payment_status: string; tables?: { code?: string } };

  return (
    <main className="min-h-screen bg-mist-50">
      <div className="mx-auto max-w-md px-5 py-8">
        <p className="text-xs font-bold tracking-widest text-brand-600">VIRGIN CAKE &amp; BAKERY</p>
        <h1 className="mt-1 text-2xl font-extrabold text-ink-900">Status Pesanan</h1>
        {o.payment_method === "pay_counter" && !["done", "cancelled"].includes(o.status) && (
          <div className="mt-4 rounded-3xl border border-brand-600/30 bg-brand-500/10 p-4 text-sm font-bold text-ink-900">
            ✅ Pesanan tercatat! Tunjukkan halaman ini ke <b>kasir</b> untuk membayar.
          </div>
        )}
        {o.payment_method === "pay_now" && o.payment_status === "waiting_verification" && (
          <div className="mt-4 rounded-3xl border border-line bg-mist-100 p-4 text-sm font-bold text-ink-900">
            ⏳ Bukti bayar diterima, menunggu verifikasi kasir.
          </div>
        )}
        <div className="mt-4 rounded-3xl bg-white p-5 shadow-sm border border-line">
          <p className="text-sm text-ink-900">Meja: <b>{o.tables?.code ?? "-"}</b></p>
          <p className="mt-1 text-sm text-ink-900">Status: <b className="rounded-full bg-mist-100 px-2 py-0.5">{LABEL[o.status] ?? o.status}</b></p>
          <p className="mt-1 text-sm text-ink-900">Pembayaran: <b>{o.payment_method === "pay_now" ? "QRIS" : "Kasir"} • {o.payment_status}</b></p>
          <p className="mt-1 text-sm text-ink-900">Total: <b>{rupiah(o.total)}</b></p>
          <div className="mt-3 space-y-1 border-t border-line pt-3 text-sm text-ink-900">
            {(items ?? []).map((it) => {
              const r = it as { menu_name: string; qty: number; unit_price: number };
              return <p key={r.menu_name}>• {r.menu_name} × {r.qty} — {rupiah(r.unit_price * r.qty)}</p>;
            })}
          </div>
        </div>
        <Link href="/" className="mt-5 inline-block text-sm font-bold text-ink-500">← Kembali ke beranda</Link>
      </div>
    </main>
  );
}

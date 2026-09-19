import AdminShell from "./AdminShell";
import OrdersRealtime from "./OrdersRealtime";
import { createSupabaseServer, isSupabaseConfigured } from "@/lib/supabase";

export default async function AdminDashboard() {
  if (!isSupabaseConfigured()) {
    return (
      <AdminShell>
        <h1 className="text-xl font-extrabold">Setup dulu ya</h1>
        <p className="mt-2 text-sm">Isi .env.local lalu jalankan supabase/schema.sql. Lihat README.</p>
      </AdminShell>
    );
  }
  const supabase = await createSupabaseServer();
  const { data } = await supabase
    .from("orders")
    .select("*, tables(code)")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <AdminShell>
      <h1 className="text-xl font-extrabold">Pesanan Masuk (realtime)</h1>
      <p className="text-sm text-ink-500">Klik status untuk memproses. Verifikasi bukti QRIS manual di sini.</p>
      <div className="mt-4">
        <OrdersRealtime initial={(data ?? []) as never} />
      </div>
    </AdminShell>
  );
}

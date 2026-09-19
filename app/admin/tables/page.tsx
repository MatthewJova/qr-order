import AdminShell from "../AdminShell";
import TablesClient from "./TablesClient";
import { createSupabaseServer, isSupabaseConfigured } from "@/lib/supabase";

export default async function TablesPage() {
  if (!isSupabaseConfigured()) {
    return <AdminShell><p className="text-sm">Setting Supabase dulu untuk generate QR asli. Lihat .env.example.</p></AdminShell>;
  }
  const supabase = await createSupabaseServer();
  const { data } = await supabase.from("tables").select("*").order("created_at", { ascending: false });

  return (
    <AdminShell>
      <h1 className="no-print text-xl font-extrabold">Meja &amp; QR — dibuat admin</h1>
      <p className="no-print mt-1 text-sm text-ink-500">Admin generate semua QR di sini, lalu cetak &amp; tempel di meja. Regenerate untuk mematikan QR lama yang bocor.</p>
      <div className="mt-4">
        <TablesClient tables={(data ?? []) as never} />
      </div>
    </AdminShell>
  );
}

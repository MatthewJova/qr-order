import AdminShell from "../AdminShell";
import SettingsForm from "./SettingsForm";
import { createSupabaseServer, isSupabaseConfigured } from "@/lib/supabase";

export default async function SettingsPage() {
  if (!isSupabaseConfigured()) return <AdminShell><p className="text-sm">Setting Supabase dulu.</p></AdminShell>;
  const supabase = await createSupabaseServer();
  const { data } = await supabase.from("settings").select("*").eq("id", 1).single();
  const s = (data ?? {}) as { store_name?: string; store_branch?: string; qris_image_url?: string | null; logo_url?: string | null };

  return (
    <AdminShell>
      <h1 className="text-xl font-extrabold">QRIS &amp; Toko</h1>
      <p className="mt-1 text-sm">Upload gambar QRIS static toko ke bucket <code>assets</code>, lalu paste URL-nya di sini. Customer akan melihatnya saat pilih Bayar Sekarang.</p>
      <SettingsForm
        initial={{
          store_name: s.store_name ?? "Virgin Cake & Bakery",
          store_branch: s.store_branch ?? "Semarang",
          qris_image_url: s.qris_image_url ?? "",
          logo_url: s.logo_url ?? "",
        }}
      />
    </AdminShell>
  );
}

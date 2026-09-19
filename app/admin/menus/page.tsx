import AdminShell from "../AdminShell";
import MenusClient from "./MenusClient";
import { createSupabaseServer, isSupabaseConfigured } from "@/lib/supabase";

export default async function MenusPage() {
  if (!isSupabaseConfigured()) return <AdminShell><p className="text-sm">Setting Supabase dulu.</p></AdminShell>;
  const supabase = await createSupabaseServer();
  const [{ data: menus }, { data: cats }] = await Promise.all([
    supabase.from("menus").select("*").order("name"),
    supabase.from("categories").select("*").order("sort_order"),
  ]);
  return (
    <AdminShell>
      <h1 className="text-xl font-extrabold">Kelola Menu</h1>
      <div className="mt-4"><MenusClient menus={(menus ?? []) as never} categories={(cats ?? []) as never} /></div>
    </AdminShell>
  );
}

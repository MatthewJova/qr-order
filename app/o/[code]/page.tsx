import { createSupabaseServer, isSupabaseConfigured } from "@/lib/supabase";
import { DEMO_CATEGORIES, DEMO_MENUS, type Category, type Menu, type TableRow } from "@/lib/data";
import OrderClient from "./OrderClient";

export default async function OrderPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const decoded = decodeURIComponent(code).toUpperCase();

  let table: TableRow | null = null;
  let categories: Category[] = DEMO_CATEGORIES;
  let menus: Menu[] = DEMO_MENUS;
  let qrisUrl: string | null = null;
  let demo = true;

  if (isSupabaseConfigured()) {
    try {
      const supabase = await createSupabaseServer();
      const { data: t } = await supabase
        .from("tables")
        .select("*")
        .eq("code", decoded)
        .eq("is_active", true)
        .single();
      if (t) {
        table = t as TableRow;
        demo = false;
        const [{ data: cats }, { data: ms }, { data: st }] = await Promise.all([
          supabase.from("categories").select("*").order("sort_order"),
          supabase.from("menus").select("*").order("name"),
          supabase.from("settings").select("*").eq("id", 1).single(),
        ]);
        if (cats?.length) categories = cats as Category[];
        if (ms?.length) menus = ms as Menu[];
        qrisUrl = (st as { qris_image_url?: string } | null)?.qris_image_url ?? null;
      }
    } catch {
      // fallback demo
    }
  }

  // Demo mode: terima kode apa pun sebagai meja demo
  if (!table) {
    table = { id: "demo", code: decoded, name: decoded.replace(/-/g, " "), is_active: true };
  }

  return (
    <OrderClient
      table={table}
      categories={categories}
      menus={menus}
      qrisUrl={qrisUrl}
      demo={demo}
    />
  );
}

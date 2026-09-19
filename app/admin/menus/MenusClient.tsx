"use client";

import { useRef, useState } from "react";
import {
  saveMenuAction,
  deleteMenuAction,
  adjustStockAction,
  toggleMenuAvailableAction,
} from "@/lib/admin-actions";
import { rupiah } from "@/lib/data";

type Menu = {
  id: string;
  name: string;
  price: number;
  category_id: string | null;
  is_available: boolean;
  is_featured: boolean;
  stock_qty: number;
  track_stock: boolean;
  description: string | null;
};
type Cat = { id: string; name: string };

export default function MenusClient({
  menus,
  categories,
}: {
  menus: Menu[];
  categories: Cat[];
}) {
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [editing, setEditing] = useState<Menu | null>(null);
  const [delta, setDelta] = useState<Record<string, string>>({});
  const [page, setPage] = useState(1);
  const listRef = useRef<HTMLDivElement>(null);

  // Pagination client-side 10/page. Clamp saat render (tanpa effect)
  // agar halaman tidak blank setelah hapus item di halaman terakhir.
  const PER_PAGE = 10;
  const totalPages = Math.max(1, Math.ceil(menus.length / PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const visible = menus.slice((safePage - 1) * PER_PAGE, safePage * PER_PAGE);
  const from = menus.length === 0 ? 0 : (safePage - 1) * PER_PAGE + 1;
  const to = Math.min(safePage * PER_PAGE, menus.length);

  function goPage(p: number) {
    setPage(Math.min(Math.max(1, p), totalPages));
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  async function onSave(fd: FormData) {
    setErr("");
    setMsg("");
    const r = await saveMenuAction(fd);
    if (r?.error) setErr(r.error);
    else {
      setMsg(editing ? `Menu ${editing.name} diupdate.` : "Menu baru tersimpan + stok tercatat.");
      setEditing(null);
    }
  }

  async function onAdjust(id: string) {
    const d = Number(delta[id]);
    if (!d) return;
    setErr("");
    const r = await adjustStockAction(id, Math.trunc(d), d > 0 ? "restock" : "koreksi");
    if (r?.error) setErr(r.error);
    else {
      setMsg(`Stok diupdate → sisa ${r.stock}.`);
      setDelta((s) => ({ ...s, [id]: "" }));
    }
  }

  return (
    <div>
      <form
        action={onSave}
        className="rounded-3xl border border-line bg-white p-4"
      >
        <h2 className="text-sm font-extrabold">
          {editing ? `✏️ Edit: ${editing.name}` : "+ Tambah menu"}
        </h2>
        <input type="hidden" name="id" value={editing?.id ?? ""} />
        <div className="mt-2 grid gap-2 md:grid-cols-4">
          <input
            name="name"
            required
            placeholder="Nama (misal Bakpao Coklat)"
            defaultValue={editing?.name ?? ""}
            key={editing?.id ?? "new-name"}
            className="rounded-xl border px-3 py-2 text-sm"
          />
          <input
            name="price"
            type="number"
            min={0}
            required
            placeholder="Harga"
            defaultValue={editing?.price ?? ""}
            key={editing?.id ?? "new-price"}
            className="rounded-xl border px-3 py-2 text-sm"
          />
          <input
            name="stock_qty"
            type="number"
            min={0}
            required
            placeholder="Stok awal"
            defaultValue={editing?.stock_qty ?? ""}
            key={editing?.id ?? "new-stock"}
            className="rounded-xl border px-3 py-2 text-sm"
          />
          <select
            name="category_id"
            defaultValue={editing?.category_id ?? ""}
            key={editing?.id ?? "new-cat"}
            className="rounded-xl border px-3 py-2 text-sm"
          >
            <option value="">Tanpa kategori</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <input
          name="description"
          placeholder="Deskripsi singkat"
          defaultValue={editing?.description ?? ""}
          key={editing?.id ?? "new-desc"}
          className="mt-2 w-full rounded-xl border px-3 py-2 text-sm"
        />
        <div className="mt-2 flex flex-wrap gap-4 text-xs font-bold">
          <label>
            <input type="checkbox" name="is_available" defaultChecked={editing?.is_available ?? true} /> Tersedia
          </label>
          <label>
            <input type="checkbox" name="is_featured" defaultChecked={editing?.is_featured ?? false} /> Terlaris
          </label>
          <label title="Jika off, stok tidak dikurangi otomatis (misal PO / snack box)">
            <input type="checkbox" name="track_stock" value="on" defaultChecked={editing ? editing.track_stock : true} />
            Lacak stok otomatis
          </label>
        </div>
        {err && <p className="mt-1 text-xs font-bold text-rose-600">{err}</p>}
        {msg && <p className="mt-1 text-xs font-bold text-brand-700">{msg}</p>}
        <div className="mt-2 flex gap-2">
          <button className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white">
            {editing ? "Update" : "Simpan"}
          </button>
          {editing && (
            <button type="button" onClick={() => setEditing(null)} className="rounded-xl bg-line px-4 py-2 text-sm font-bold">
              Batal
            </button>
          )}
        </div>
      </form>

      <div ref={listRef} className="mt-4 scroll-mt-4">
        <p className="mb-2 text-xs font-bold text-ink-500">
          Menampilkan {from}–{to} dari {menus.length} menu
        </p>
        <div className="grid gap-2">
        {visible.map((m) => {
          const soldOut = !m.is_available || (m.track_stock && m.stock_qty <= 0);
          const low = m.track_stock && m.is_available && m.stock_qty > 0 && m.stock_qty <= 5;
          return (
            <div key={m.id} className="rounded-2xl border border-line bg-white px-4 py-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span>
                  <b>{m.name}</b> • {rupiah(m.price)} •{" "}
                  <b className={soldOut ? "text-rose-600" : low ? "text-amber-700" : "text-brand-700"}>
                    {m.track_stock ? `Stok: ${m.stock_qty}` : "Tanpa batas"}
                    {soldOut ? " (HABIS)" : low ? " (menipis!)" : ""}
                  </b>{" "}
                  {m.is_featured && "★"}
                </span>
                <span className="flex shrink-0 gap-1.5">
                  <button onClick={() => setEditing(m)} className="rounded-lg bg-line px-2.5 py-1 text-xs font-bold">
                    Edit
                  </button>
                  <button
                    onClick={() => toggleMenuAvailableAction(m.id, !m.is_available)}
                    className="rounded-lg bg-sun-400 px-2.5 py-1 text-xs font-bold"
                  >
                    {m.is_available ? "Set Habis" : "Ready"}
                  </button>
                  <button
                    onClick={() => { if (confirm(`Hapus ${m.name}?`)) deleteMenuAction(m.id); }}
                    className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-bold text-white"
                  >
                    Hapus
                  </button>
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <input
                  type="number"
                  placeholder="+50 restock / -2 rusak"
                  value={delta[m.id] ?? ""}
                  onChange={(e) => setDelta((s) => ({ ...s, [m.id]: e.target.value }))}
                  className="w-48 rounded-xl border px-3 py-1.5 text-xs"
                />
                <button onClick={() => onAdjust(m.id)} className="rounded-xl bg-brand-600 px-3 py-1.5 text-xs font-bold text-white">
                  Update Stok
                </button>
                <span className="text-[11px] text-gray-500">Positif = tambah, negatif = koreksi. Tercatat di riwayat.</span>
              </div>
            </div>
          );
        })}
        {menus.length === 0 && <p className="text-sm">Belum ada menu.</p>}
        </div>
        {totalPages > 1 && (
          <div className="mt-3 flex items-center justify-center gap-1.5">
            <button
              onClick={() => goPage(safePage - 1)}
              disabled={safePage <= 1}
              className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-bold disabled:opacity-40"
            >
              ‹ Prev
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <button
                key={p}
                onClick={() => goPage(p)}
                className={`rounded-full px-3 py-1.5 text-xs font-bold ${
                  p === safePage ? "bg-brand-600 text-white" : "border border-line bg-white"
                }`}
              >
                {p}
              </button>
            ))}
            <button
              onClick={() => goPage(safePage + 1)}
              disabled={safePage >= totalPages}
              className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-bold disabled:opacity-40"
            >
              Next ›
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

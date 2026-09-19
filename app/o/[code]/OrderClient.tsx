"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  rupiah,
  isSoldOut,
  type Category,
  type Menu,
  type TableRow,
  type OrderItemInput,
} from "@/lib/data";

type Cart = Record<string, number>;

const TABS_ALL = "all";
const TABS_FEATURED = "featured";

function MenuCard({
  m,
  qty,
  atCap,
  soldOut,
  low,
  onAdd,
  onSub,
}: {
  m: Menu;
  qty: number;
  atCap: boolean;
  soldOut: boolean;
  low: boolean;
  onAdd: () => void;
  onSub: () => void;
}) {
  return (
    <div className="flex flex-col rounded-2xl border border-line bg-white p-2.5 shadow-sm">
      <div className="flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-mist-100 text-4xl">
        {m.image_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={m.image_url} alt={m.name} className="h-full w-full object-cover" loading="lazy" />
        ) : (
          <span aria-hidden>🍞</span>
        )}
      </div>
      <div className="mt-2 flex min-h-5 flex-wrap gap-1">
        {m.is_featured && (
          <span className="inline-block rounded-full bg-sun-400 px-2 py-0.5 text-[10px] font-extrabold text-ink-900">
            TERLARIS
          </span>
        )}
        {soldOut ? (
          <span className="inline-block rounded-full bg-gray-200 px-2 py-0.5 text-[10px] font-extrabold text-gray-600">
            HABIS
          </span>
        ) : low ? (
          <span className="inline-block rounded-full bg-sun-400/25 px-2 py-0.5 text-[10px] font-extrabold text-amber-700">
            SISA {m.stock_qty}
          </span>
        ) : m.track_stock ? (
          <span className="inline-block rounded-full bg-brand-500/10 px-2 py-0.5 text-[10px] font-extrabold text-brand-700">
            SISA {m.stock_qty}
          </span>
        ) : null}
      </div>
      <h3 className="mt-1 line-clamp-2 min-h-8 text-[13px] font-extrabold leading-snug text-ink-900">{m.name}</h3>
      <p className="mt-0.5 text-[13px] font-extrabold text-brand-700">{rupiah(m.price)}</p>
      <div className="mt-auto pt-2">
        {soldOut ? (
          <p className="py-2.5 text-center text-xs font-bold text-gray-400">Habis</p>
        ) : qty === 0 ? (
          <button
            onClick={onAdd}
            className="min-h-11 w-full rounded-xl bg-brand-600 py-2.5 text-sm font-extrabold text-white active:bg-brand-700"
          >
            + Tambah
          </button>
        ) : (
          <div className="flex min-h-11 items-center justify-between rounded-xl bg-mist-100 px-1">
            <button onClick={onSub} aria-label="Kurangi" className="min-h-11 min-w-11 px-3 text-xl font-bold text-ink-900">−</button>
            <span className="text-sm font-extrabold">{qty}</span>
            <button onClick={onAdd} disabled={atCap} aria-label="Tambah" className="min-h-11 min-w-11 px-3 text-xl font-bold text-ink-900 disabled:opacity-30">+</button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function OrderClient({
  table,
  categories,
  menus,
  qrisUrl,
  demo,
}: {
  table: TableRow;
  categories: Category[];
  menus: Menu[];
  qrisUrl: string | null;
  demo: boolean;
}) {
  const router = useRouter();
  const [active, setActive] = useState<string>(TABS_ALL);
  const [q, setQ] = useState("");
  const [cart, setCart] = useState<Cart>({});
  const [showCart, setShowCart] = useState(false);
  const [payMethod, setPayMethod] = useState<"pay_now" | "pay_counter">("pay_counter");
  const [note, setNote] = useState("");
  const [proof, setProof] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});
  const topRef = useRef<HTMLDivElement>(null);

  const searching = q.trim().length > 0;

  // "Terlaris"/"Semua" dari DB disembunyikan: sudah ada sebagai tab bawaan
  // (Terlaris = flag is_featured, Semua = semua section). Cegah tab ganda.
  const realCategories = useMemo(
    () =>
      categories.filter(
        (c) => !["terlaris", "semua"].includes(c.name.trim().toLowerCase())
      ),
    [categories]
  );

  const tabs = useMemo(
    () => [{ id: TABS_ALL, name: "Semua" }, { id: TABS_FEATURED, name: "Terlaris" }, ...realCategories],
    [realCategories]
  );

  const featured = useMemo(() => menus.filter((m) => m.is_featured), [menus]);

  const sections = useMemo(
    () =>
      realCategories
        .map((c) => ({ cat: c, items: menus.filter((m) => m.category_id === c.id) }))
        .filter((s) => s.items.length > 0),
    [realCategories, menus]
  );

  const searchResult = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return [];
    return menus.filter((m) => m.name.toLowerCase().includes(needle));
  }, [menus, q]);

  // Scroll-spy: highlight tab mengikuti section yang terlihat (nonaktif saat search)
  useEffect(() => {
    if (searching) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            const id = (e.target as HTMLElement).dataset.sec;
            if (id) setActive(id);
          }
        }
      },
      { rootMargin: "-30% 0px -60% 0px", threshold: 0 }
    );
    Object.values(sectionRefs.current).forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [searching, sections.length, featured.length]);

  function goTab(id: string) {
    setActive(id);
    if (searching) setQ("");
    if (id === TABS_ALL) {
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      return;
    }
    sectionRefs.current[id]?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  const lines = useMemo(
    () =>
      Object.entries(cart)
        .map(([id, qty]) => ({ menu: menus.find((m) => m.id === id)!, qty }))
        .filter((l) => l.menu && l.qty > 0),
    [cart, menus]
  );
  const total = lines.reduce((s, l) => s + l.menu.price * l.qty, 0);
  const count = lines.reduce((s, l) => s + l.qty, 0);

  const add = (id: string) =>
    setCart((c) => {
      const menu = menus.find((m) => m.id === id);
      const cap = menu && menu.track_stock ? Math.min(menu.stock_qty, 20) : 20;
      if ((c[id] || 0) >= cap) return c;
      return { ...c, [id]: (c[id] || 0) + 1 };
    });
  const sub = (id: string) =>
    setCart((c) => {
      const v = (c[id] || 0) - 1;
      const n = { ...c };
      if (v <= 0) delete n[id];
      else n[id] = v;
      return n;
    });

  function cardProps(m: Menu) {
    const qty = cart[m.id] || 0;
    return {
      qty,
      atCap: m.track_stock ? qty >= m.stock_qty : qty >= 20,
      soldOut: isSoldOut(m),
      low: m.track_stock && m.is_available && m.stock_qty > 0 && m.stock_qty <= 5,
    };
  }

  async function submit() {
    setErr("");
    if (lines.length === 0) return setErr("Keranjang masih kosong.");
    if (payMethod === "pay_now" && !proof && !demo)
      return setErr("Upload bukti bayar QRIS dulu ya.");
    if (note.length > 200) return setErr("Catatan maksimal 200 karakter.");
    setLoading(true);
    try {
      const items: OrderItemInput[] = lines.map((l) => ({
        menu_id: l.menu.id,
        qty: l.qty,
      }));

      let proofUrl: string | undefined;
      if (proof) {
        const fd = new FormData();
        fd.append("file", proof);
        const up = await fetch("/api/upload-proof", { method: "POST", body: fd });
        const j = await up.json();
        if (!up.ok) throw new Error(j.error || "Upload bukti gagal.");
        proofUrl = j.url;
      }

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          table_code: table.code,
          payment_method: payMethod,
          customer_note: note.slice(0, 200),
          proof_image_url: proofUrl,
          items,
        }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error || "Gagal membuat pesanan.");
      router.push(`/track/${j.order_id}`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-dvh bg-mist-50 pb-32">
      {/* Header sticky: brand + search + tab kategori */}
      <header className="sticky top-0 z-20 border-b border-line bg-white/95 backdrop-blur">
        <div ref={topRef} className="mx-auto max-w-md scroll-mt-40 px-4 pt-3">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-extrabold tracking-widest text-brand-600">
                VIRGIN CAKE &amp; BAKERY
              </p>
              <h1 className="truncate text-lg font-extrabold text-ink-900">
                Pesan dari Meja
              </h1>
            </div>
            <span className="shrink-0 rounded-full bg-brand-600 px-3 py-1.5 text-xs font-extrabold text-white">
              {table.code}
            </span>
          </div>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari bolu, arem-arem, bakpao..."
            enterKeyHint="search"
            className="mt-2.5 w-full rounded-2xl border border-line bg-white px-4 py-2.5 text-base outline-none placeholder:text-sm focus:border-brand-600"
          />
        </div>
        <div className="mx-auto max-w-md px-4 py-2.5">
          <div className="no-scrollbar flex gap-2 overflow-x-auto">
            {tabs.map((c) => (
              <button
                key={c.id}
                onClick={() => goTab(c.id)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold ${
                  active === c.id && !searching
                    ? "bg-brand-600 text-white"
                    : "border border-line bg-white text-ink-500"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      </header>

      {demo && (
        <p className="mx-auto mt-3 max-w-md px-4">
          <span className="block rounded-2xl bg-sun-400/20 px-4 py-2 text-center text-xs font-bold text-ink-900">
            Mode demo — hubungkan Supabase untuk menu asli.
          </span>
        </p>
      )}

      {searching ? (
        /* Mode search: grid flat hasil pencarian */
        <div className="mx-auto max-w-md px-4 pt-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold text-ink-900">
              {searchResult.length} hasil untuk “{q.trim()}”
            </p>
            <button onClick={() => setQ("")} className="text-xs font-bold text-brand-700 underline">
              Hapus pencarian
            </button>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {searchResult.map((m) => (
              <MenuCard key={m.id} m={m} {...cardProps(m)} onAdd={() => add(m.id)} onSub={() => sub(m.id)} />
            ))}
          </div>
          {searchResult.length === 0 && (
            <p className="py-10 text-center text-sm text-ink-500">Tidak ketemu. Coba kata lain ya.</p>
          )}
        </div>
      ) : (
        /* Mode kategori: section bertumpuk + scroll-spy */
        <div className="mx-auto max-w-md px-4 pt-2">
          {featured.length > 0 && (
            <section
              ref={(el) => { sectionRefs.current[TABS_FEATURED] = el; }}
              data-sec={TABS_FEATURED}
              className="scroll-mt-44 pt-4"
            >
              <h2 className="text-sm font-extrabold text-ink-900">⭐ Terlaris</h2>
              <div className="mt-2 grid grid-cols-2 gap-3">
                {featured.map((m) => (
                  <MenuCard key={m.id} m={m} {...cardProps(m)} onAdd={() => add(m.id)} onSub={() => sub(m.id)} />
                ))}
              </div>
            </section>
          )}
          {sections.map((s) => (
            <section
              key={s.cat.id}
              ref={(el) => { sectionRefs.current[s.cat.id] = el; }}
              data-sec={s.cat.id}
              className="scroll-mt-44 pt-5"
            >
              <div className="flex items-baseline justify-between">
                <h2 className="text-sm font-extrabold text-ink-900">{s.cat.name}</h2>
                <span className="text-[11px] font-bold text-ink-500">{s.items.length} menu</span>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-3">
                {s.items.map((m) => (
                  <MenuCard key={m.id} m={m} {...cardProps(m)} onAdd={() => add(m.id)} onSub={() => sub(m.id)} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Floating cart — hijau, aman dari gesture bar */}
      {count > 0 && !showCart && (
        <div className="safe-bottom fixed inset-x-0 bottom-0 z-20 bg-gradient-to-t from-black/10 to-transparent pt-6">
          <button
            onClick={() => setShowCart(true)}
            className="mx-auto block w-[calc(100%-2rem)] max-w-md rounded-2xl bg-brand-600 px-5 py-3.5 text-left font-extrabold text-white shadow-xl active:bg-brand-700"
          >
            🛒 {count} item • {rupiah(total)} — Lihat Keranjang ›
          </button>
        </div>
      )}

      {/* Cart drawer */}
      {showCart && (
        <div className="fixed inset-0 z-30 flex items-end justify-center bg-black/40">
          <div className="flex max-h-[85dvh] w-full max-w-md flex-col rounded-t-3xl bg-white p-5">
            <div className="flex shrink-0 items-center justify-between">
              <h2 className="font-extrabold text-ink-900">Keranjang • {table.code}</h2>
              <button onClick={() => setShowCart(false)} className="min-h-11 min-w-11 text-sm font-bold text-ink-500">
                Tutup
              </button>
            </div>
            <div className="mt-3 min-h-0 flex-1 space-y-2 overflow-y-auto pr-1">
              {lines.map((l) => (
                <div key={l.menu.id} className="flex items-center justify-between gap-2 text-sm">
                  <span className="font-bold text-ink-900">{l.menu.name} × {l.qty}</span>
                  <span className="flex shrink-0 items-center gap-2">
                    <span className="text-ink-900">{rupiah(l.menu.price * l.qty)}</span>
                    <button onClick={() => sub(l.menu.id)} aria-label="Kurangi" className="min-h-9 min-w-9 rounded-lg bg-mist-100 font-bold">−</button>
                    <button onClick={() => add(l.menu.id)} aria-label="Tambah" className="min-h-9 min-w-9 rounded-lg bg-mist-100 font-bold">+</button>
                  </span>
                </div>
              ))}
            </div>
            <div className="shrink-0">
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Catatan (misal: es sedikit) — maks 200 karakter"
                maxLength={200}
                rows={2}
                className="mt-3 w-full rounded-2xl border border-line px-3 py-2 text-base"
              />
              <div className="mt-2 grid grid-cols-2 gap-2">
                <button
                  onClick={() => setPayMethod("pay_counter")}
                  className={`rounded-2xl border p-3 text-left text-sm font-bold text-ink-900 ${payMethod === "pay_counter" ? "border-brand-600 bg-mist-100" : "border-line"}`}
                >
                  💵 Bayar di Kasir
                  <span className="block text-xs font-normal text-ink-500">Tunai/QRIS di kasir</span>
                </button>
                <button
                  onClick={() => setPayMethod("pay_now")}
                  className={`rounded-2xl border p-3 text-left text-sm font-bold text-ink-900 ${payMethod === "pay_now" ? "border-brand-600 bg-mist-100" : "border-line"}`}
                >
                  📱 Bayar Sekarang
                  <span className="block text-xs font-normal text-ink-500">QRIS + upload bukti</span>
                </button>
              </div>
              {payMethod === "pay_now" && (
                <div className="mt-2 rounded-2xl bg-mist-100 p-3 text-sm">
                  {qrisUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={qrisUrl} alt="QRIS" className="mx-auto h-40 w-40 rounded-xl bg-white object-contain p-2" />
                  ) : (
                    <p className="text-center text-xs font-bold text-ink-500">
                      QRIS belum disetting admin (mode demo). Di production akan tampil QRIS toko di sini.
                    </p>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setProof(e.target.files?.[0] ?? null)}
                    className="mt-2 w-full text-sm"
                  />
                </div>
              )}
              {err && <p className="mt-2 text-sm font-bold text-rose-600">{err}</p>}
              <div className="safe-bottom">
                <button
                  onClick={submit}
                  disabled={loading}
                  className="mt-3 min-h-12 w-full rounded-2xl bg-brand-600 py-3.5 font-extrabold text-white active:bg-brand-700 disabled:opacity-50"
                >
                  {loading ? "Memesan..." : `Buat Pesanan • ${rupiah(total)}`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}

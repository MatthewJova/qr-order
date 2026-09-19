"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createBrowserClient } from "@/lib/supabase-client";
import { rupiah } from "@/lib/data";
import { updateOrderAction, getProofUrlAction } from "@/lib/admin-actions";

type Order = {
  id: string;
  status: string;
  payment_method: string;
  payment_status: string;
  total: number;
  customer_note: string | null;
  proof_image_url: string | null;
  created_at: string;
  tables?: { code?: string } | null;
};

function ProofLink({ path }: { path: string }) {
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");
  async function open() {
    setLoading(true);
    setErr("");
    const r = await getProofUrlAction(path);
    setLoading(false);
    if (r?.error) setErr(r.error);
    else if (r?.url) window.open(r.url, "_blank");
  }
  return (
    <span className="mt-1 inline-block">
      <button onClick={open} disabled={loading} className="text-xs font-bold text-brand-700 underline disabled:opacity-50">
        {loading ? "Membuka..." : "Lihat bukti bayar"}
      </button>
      {err && <span className="ml-2 text-[11px] font-bold text-rose-600">{err}</span>}
    </span>
  );
}

export default function OrdersRealtime({ initial }: { initial: Order[] }) {
  const router = useRouter();
  const [filter, setFilter] = useState("all");
  // Override optimistis per order (tanpa menyalin list ke state,
  // jadi data fresh dari server selalu tampil — tidak stale).
  const [overrides, setOverrides] = useState<Record<string, Partial<Order>>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [err, setErr] = useState("");

  const orders = initial.map((o) => ({ ...o, ...overrides[o.id] }));
  const shown = orders.filter((o) => (filter === "all" ? true : o.status === filter));

  useEffect(() => {
    let active = true;
    let ch: { unsubscribe?: () => void } | null = null;
    (async () => {
      try {
        const supabase = await createBrowserClient();
        if (!active) return;
        ch = supabase
          .channel("orders-admin")
          .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
            window.location.reload();
          })
          .subscribe() as unknown as { unsubscribe?: () => void };
      } catch {
        return;
      }
    })();
    return () => {
      active = false;
      try {
        ch?.unsubscribe?.();
      } catch {
        return;
      }
    };
  }, []);

  async function change(id: string, patch: { status?: string; payment_status?: string }) {
    setErr("");
    setBusyId(id);
    // Optimistic: tampilkan seketika, koreksi kalau server menolak.
    setOverrides((s) => ({ ...s, [id]: { ...s[id], ...patch } }));
    try {
      const r = await updateOrderAction(id, patch);
      if (r?.error) {
        setOverrides((s) => {
          const n = { ...s };
          delete n[id];
          return n;
        });
        setErr(`Gagal update: ${r.error}`);
      } else {
        router.refresh();
      }
    } catch (e) {
      setOverrides((s) => {
        const n = { ...s };
        delete n[id];
        return n;
      });
      setErr(e instanceof Error ? `Gagal update: ${e.message}` : "Gagal update.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div>
      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {["all", "pending", "cooking", "served", "done", "cancelled"].map((s) => (
          <button key={s} onClick={() => setFilter(s)} className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold ${filter === s ? "bg-brand-600 text-white" : "bg-white border border-line"}`}>
            {s}
          </button>
        ))}
      </div>
      {err && <p className="mt-2 rounded-2xl bg-rose-600/10 px-4 py-2 text-xs font-bold text-rose-600">{err}</p>}
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {shown.map((o) => {
          const busy = busyId === o.id;
          return (
            <div key={o.id} className={`rounded-3xl border border-line bg-white p-4 ${busy ? "opacity-70" : ""}`}>
              <div className="flex items-center justify-between">
                <b className="text-ink-900">{o.tables?.code ?? "-"}</b>
                <span className="text-xs text-ink-500">{new Date(o.created_at).toLocaleString("id-ID")}</span>
              </div>
              <p className="mt-1 text-sm font-bold text-ink-900">{rupiah(o.total)} • {o.payment_method === "pay_now" ? "QRIS" : "Kasir"} • {o.payment_status}</p>
              {o.customer_note && <p className="mt-1 text-xs italic text-ink-500">“{o.customer_note}”</p>}
              {o.proof_image_url && <ProofLink path={o.proof_image_url} />}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {["pending", "cooking", "served", "done", "cancelled"].map((s) => (
                  <button key={s} disabled={busy} onClick={() => change(o.id, { status: s })} className={`rounded-full px-3 py-1.5 text-[11px] font-bold disabled:opacity-50 ${o.status === s ? "bg-brand-600 text-white" : "bg-mist-100 text-ink-900"}`}>
                    {s}
                  </button>
                ))}
              </div>
              {o.payment_status === "waiting_verification" && (
                <div className="mt-2 flex gap-2">
                  <button disabled={busy} onClick={() => change(o.id, { payment_status: "paid" })} className="rounded-xl bg-brand-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
                    Terima Bayar
                  </button>
                  <button disabled={busy} onClick={() => change(o.id, { payment_status: "rejected" })} className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white disabled:opacity-50">
                    Tolak
                  </button>
                </div>
              )}
              {busy && <p className="mt-2 text-[11px] font-bold text-ink-500">Menyimpan...</p>}
              <p className="mt-2 break-all text-[10px] text-gray-400">{o.id}</p>
            </div>
          );
        })}
        {shown.length === 0 && <p className="text-sm text-ink-500">Belum ada pesanan.</p>}
      </div>
    </div>
  );
}

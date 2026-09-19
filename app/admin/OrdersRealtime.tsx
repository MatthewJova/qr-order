"use client";

import { useEffect, useState } from "react";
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
  const [orders] = useState(initial);
  const [filter, setFilter] = useState("all");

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

  const shown = orders.filter((o) => (filter === "all" ? true : o.status === filter));

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto">
        {["all", "pending", "cooking", "served", "done", "cancelled"].map((s) => (
          <button key={s} onClick={() => setFilter(s)} className={`rounded-full px-4 py-1.5 text-xs font-bold ${filter === s ? "bg-brand-600 text-white" : "bg-white border border-line"}`}>
            {s}
          </button>
        ))}
      </div>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {shown.map((o) => (
          <div key={o.id} className="rounded-3xl border border-line bg-white p-4">
            <div className="flex items-center justify-between">
              <b>{o.tables?.code ?? "-"}</b>
              <span className="text-xs">{new Date(o.created_at).toLocaleString("id-ID")}</span>
            </div>
            <p className="mt-1 text-sm font-bold">{rupiah(o.total)} • {o.payment_method === "pay_now" ? "QRIS" : "Kasir"} • {o.payment_status}</p>
            {o.customer_note && <p className="mt-1 text-xs italic">“{o.customer_note}”</p>}
            {o.proof_image_url && <ProofLink path={o.proof_image_url} />}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {["pending", "cooking", "served", "done", "cancelled"].map((s) => (
                <button key={s} onClick={() => updateOrderAction(o.id, { status: s })} className={`rounded-full px-3 py-1 text-[11px] font-bold ${o.status === s ? "bg-brand-600 text-white" : "bg-mist-100"}`}>
                  {s}
                </button>
              ))}
            </div>
            {o.payment_status === "waiting_verification" && (
              <div className="mt-2 flex gap-2">
                <button onClick={() => updateOrderAction(o.id, { payment_status: "paid" })} className="rounded-xl bg-brand-600 px-3 py-1.5 text-xs font-bold text-white">
                  Terima Bayar
                </button>
                <button onClick={() => updateOrderAction(o.id, { payment_status: "rejected" })} className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white">
                  Tolak
                </button>
              </div>
            )}
            <p className="mt-2 break-all text-[10px] text-gray-400">{o.id}</p>
          </div>
        ))}
        {shown.length === 0 && <p className="text-sm">Belum ada pesanan.</p>}
      </div>
    </div>
  );
}

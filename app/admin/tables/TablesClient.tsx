"use client";

import { useState } from "react";
import {
  createTablesAction,
  toggleTableAction,
  regenerateCodeAction,
  deleteTableAction,
} from "@/lib/admin-actions";
import { QrImage, downloadQr, qrLink } from "@/components/qr";

type T = { id: string; code: string; name: string; is_active: boolean };

export default function TablesClient({ tables }: { tables: T[] }) {
  const [msg, setMsg] = useState("");

  return (
    <div>
      <form
        action={async (fd) => {
          setMsg("Membuat...");
          const r = await createTablesAction(fd);
          setMsg(r?.error ? `Error: ${r.error}` : `Berhasil buat ${r?.count} meja + QR.`);
        }}
        className="no-print flex flex-wrap items-end gap-2 rounded-3xl border border-line bg-white p-4"
      >
        <label className="text-xs font-bold">Prefix <input name="prefix" defaultValue="MEJA" className="mt-1 block w-32 rounded-xl border px-3 py-2" /></label>
        <label className="text-xs font-bold">Jumlah <input name="count" type="number" defaultValue={5} min={1} max={100} className="mt-1 block w-24 rounded-xl border px-3 py-2" /></label>
        <button className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white">+ Generate Meja &amp; QR</button>
        <button type="button" onClick={() => window.print()} className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white">
          🖨 Print Semua
        </button>
        {msg && <p className="w-full text-xs font-bold">{msg}</p>}
      </form>

      <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {tables.map((t) => (
          <div key={t.id} className="print-card rounded-3xl border-2 border-brand-700 bg-white p-5 text-center shadow-sm">
            <p className="text-[11px] font-extrabold tracking-widest text-brand-600">VIRGIN CAKE &amp; BAKERY</p>
            <p className="text-sm font-bold">SCAN UNTUK PESAN</p>
            <div className="mx-auto mt-2 w-fit"><QrImage code={t.code} size={170} /></div>
            <p className="mt-2 text-3xl font-black tracking-wide">{t.code}</p>
            <p className="break-all text-[10px] text-gray-500">{qrLink(t.code)}</p>
            <p className={`mt-1 text-xs font-bold ${t.is_active ? "text-brand-700" : "text-rose-600"}`}>
              {t.is_active ? "● Aktif" : "● Nonaktif"}
            </p>
            <div className="no-print mt-3 flex flex-wrap justify-center gap-1.5">
              <button onClick={() => downloadQr(t.code)} className="rounded-lg bg-brand-600 px-2.5 py-1.5 text-[11px] font-bold text-white">PNG</button>
              <button onClick={() => toggleTableAction(t.id, !t.is_active)} className="rounded-lg bg-line px-2.5 py-1.5 text-[11px] font-bold">
                {t.is_active ? "Nonaktifkan" : "Aktifkan"}
              </button>
              <button onClick={() => { if (confirm(`Regenerate QR ${t.code}? QR lama langsung mati.`)) regenerateCodeAction(t.id); }} className="rounded-lg bg-sun-400 px-2.5 py-1.5 text-[11px] font-bold">
                Regenerate
              </button>
              <button onClick={() => { if (confirm(`Hapus ${t.code}?`)) deleteTableAction(t.id); }} className="rounded-lg bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white">
                Hapus
              </button>
            </div>
          </div>
        ))}
      </div>
      {tables.length === 0 && <p className="mt-4 text-sm">Belum ada meja. Generate dulu di atas.</p>}
    </div>
  );
}

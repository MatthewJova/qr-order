"use client";

import { useState } from "react";
import { saveSettingsAction } from "@/lib/admin-actions";

export type SettingsInitial = {
  store_name: string;
  store_branch: string;
  qris_image_url: string;
  logo_url: string;
};

export default function SettingsForm({ initial }: { initial: SettingsInitial }) {
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);

  return (
    <form
      action={async (fd) => {
        setLoading(true);
        setErr("");
        setMsg("");
        const r = await saveSettingsAction(fd);
        setLoading(false);
        if (r?.error) setErr(r.error);
        else setMsg("Pengaturan toko tersimpan.");
      }}
      className="mt-4 space-y-2 rounded-3xl border border-line bg-white p-4"
    >
      <label className="block text-xs font-bold">
        Nama toko
        <input name="store_name" defaultValue={initial.store_name} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm font-normal" />
      </label>
      <label className="block text-xs font-bold">
        Cabang
        <input name="store_branch" defaultValue={initial.store_branch} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm font-normal" />
      </label>
      <label className="block text-xs font-bold">
        URL gambar QRIS
        <input name="qris_image_url" defaultValue={initial.qris_image_url} placeholder="https://.../qris.png" className="mt-1 w-full rounded-xl border px-3 py-2 text-sm font-normal" />
      </label>
      <label className="block text-xs font-bold">
        URL logo (opsional)
        <input name="logo_url" defaultValue={initial.logo_url} placeholder="https://.../logo.png" className="mt-1 w-full rounded-xl border px-3 py-2 text-sm font-normal" />
      </label>
      {err && <p className="text-xs font-bold text-rose-600">{err}</p>}
      {msg && <p className="text-xs font-bold text-brand-700">{msg}</p>}
      <button disabled={loading} className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50">
        {loading ? "Menyimpan..." : "Simpan"}
      </button>
    </form>
  );
}

"use client";

import { useState } from "react";
import { loginAction } from "@/lib/admin-actions";

export default function LoginForm() {
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);

  return (
    <form
      action={async (fd) => {
        setLoading(true);
        setErr("");
        const r = await loginAction(fd);
        setLoading(false);
        if (r?.error) setErr(r.error);
      }}
      className="mt-5 space-y-3"
    >
      <input name="email" type="email" required placeholder="Email admin" className="w-full rounded-2xl border border-line bg-white px-4 py-2.5 text-sm" />
      <input name="password" type="password" required placeholder="Password" className="w-full rounded-2xl border border-line bg-white px-4 py-2.5 text-sm" />
      {err && <p className="text-sm font-bold text-rose-600">{err}</p>}
      <button disabled={loading} className="w-full rounded-2xl bg-brand-600 py-3 text-sm font-extrabold text-white disabled:opacity-50">
        {loading ? "Masuk..." : "Masuk Panel Admin"}
      </button>
    </form>
  );
}

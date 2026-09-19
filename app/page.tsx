import Link from "next/link";

export default function Home() {
  // Opsi A: tombol demo hanya di development/localhost.
  // Di production (Vercel) landing tampil profesional: info + cara scan,
  // link admin kecil di footer. Admin tetap akses via /admin (terkunci login).
  const isDev =
    process.env.NODE_ENV !== "production" ||
    (process.env.NEXT_PUBLIC_APP_URL ?? "").includes("localhost");

  return (
    <main className="min-h-screen bg-mist-50">
      <div className="mx-auto max-w-md px-5 py-10">
        <div className="rounded-3xl bg-brand-700 p-6 text-white shadow-xl">
          <p className="text-xs tracking-widest text-sun-400">
            VIRGIN CAKE &amp; BAKERY • SEMARANG
          </p>
          <h1 className="mt-2 text-3xl font-extrabold leading-tight">
            QR Table Order
          </h1>
          <p className="mt-2 text-sm text-mist-100">
            Scan QR di meja → pesan tanpa login → bayar QRIS / di kasir.
            Roti, bakpao, jajan pasar favoritmu langsung tercatat ke dapur.
          </p>
          {isDev && (
            <div className="mt-5 flex gap-2">
              <Link
                href="/admin"
                className="rounded-xl bg-white px-4 py-2.5 text-sm font-bold text-brand-700"
              >
                Panel Admin
              </Link>
              <Link
                href="/o/MEJA-01-DEMO"
                className="rounded-xl border border-white/40 px-4 py-2.5 text-sm font-bold text-white"
              >
                Coba Demo Meja
              </Link>
            </div>
          )}
        </div>

        <div className="mt-5 rounded-3xl border border-line bg-white p-5 shadow-sm">
          <h2 className="font-bold text-ink-900">Cara pakai</h2>
          <ol className="mt-2 space-y-2 text-sm text-ink-500">
            <li>1. Scan QR yang tertempel di meja kamu.</li>
            <li>2. Pilih menu, checkout, pilih bayar sekarang / kasir.</li>
            <li>3. Pantau status di halaman lacak pesanan.</li>
          </ol>
          {isDev && (
            <p className="mt-3 text-xs text-ink-500">
              Setup Supabase: copy <code>.env.example</code> → <code>.env.local</code>,
              jalankan <code>supabase/schema.sql</code> di SQL Editor, buat user admin
              di Authentication, lalu login.
            </p>
          )}
        </div>

        <footer className="mt-6 text-center">
          <Link href="/admin" className="text-xs font-bold text-ink-500 underline">
            Panel Admin
          </Link>
        </footer>
      </div>
    </main>
  );
}

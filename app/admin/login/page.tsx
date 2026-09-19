import Link from "next/link";
import LoginForm from "./LoginForm";
import { isSupabaseConfigured } from "@/lib/supabase";

export default function AdminLogin() {
  return (
    <main className="min-h-screen bg-mist-50">
      <div className="mx-auto max-w-sm px-5 py-14">
        <p className="text-xs font-bold tracking-widest text-brand-600">VIRGIN CAKE &amp; BAKERY</p>
        <h1 className="mt-1 text-2xl font-extrabold">Login Admin</h1>
        <p className="mt-1 text-sm text-ink-500">Hanya admin yang bisa akses panel ini.</p>
        {!isSupabaseConfigured() && (
          <p className="mt-3 rounded-2xl bg-sun-400/20 p-3 text-xs font-bold">
            Supabase belum disetting. Copy .env.example → .env.local, jalankan supabase/schema.sql, buat user di Authentication → Users.
          </p>
        )}
        <LoginForm />
        <Link href="/" className="mt-4 inline-block text-sm font-bold text-ink-500">← Beranda</Link>
      </div>
    </main>
  );
}

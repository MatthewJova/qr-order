import Link from "next/link";
import { logoutAction } from "@/lib/admin-actions";

const NAV = [
  { href: "/admin", label: "Pesanan" },
  { href: "/admin/tables", label: "Meja & QR" },
  { href: "/admin/menus", label: "Menu" },
  { href: "/admin/settings", label: "QRIS & Toko" },
];

export default function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-mist-50">
      <header className="no-print border-b border-brand-700 bg-brand-700 text-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <p className="text-sm font-extrabold">🍞 Virgin • Admin Panel</p>
          <form action={logoutAction}>
            <button className="rounded-xl bg-white/15 px-3 py-1.5 text-xs font-bold">Logout</button>
          </form>
        </div>
        <nav className="no-scrollbar mx-auto flex max-w-6xl gap-2 overflow-x-auto px-4 pb-3">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className="shrink-0 rounded-full bg-white/15 px-4 py-1.5 text-xs font-bold hover:bg-white/25">
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6">{children}</main>
    </div>
  );
}

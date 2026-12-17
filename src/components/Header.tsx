import Link from "next/link";
import { logout } from "@/app/login/actions";
import { collectNow } from "@/app/actions";

export function Header({ current }: { current: "offers" | "sources" }) {
  const tab = (key: typeof current, href: string, label: string) => (
    <Link
      href={href}
      className={`rounded-md px-2 py-1 text-sm ${key === current ? "bg-emerald-100 font-medium text-emerald-900" : "text-slate-600 hover:text-slate-900"}`}
    >
      {label}
    </Link>
  );
  return (
    <header className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-3">
        <h1 className="text-2xl font-bold text-emerald-800">Job Congo</h1>
        <nav className="flex gap-1">
          {tab("offers", "/", "Offres")}
          {tab("sources", "/sources", "Sources")}
        </nav>
      </div>
      <div className="flex items-center gap-3">
        <form action={collectNow}>
          <button className="rounded-md bg-white px-3 py-1.5 text-sm text-emerald-800 shadow-sm hover:bg-emerald-50">
            Collecter maintenant
          </button>
        </form>
        <form action={logout}>
          <button className="text-sm text-slate-500 hover:text-slate-800">Se déconnecter</button>
        </form>
      </div>
    </header>
  );
}

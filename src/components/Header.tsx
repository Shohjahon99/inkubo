import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/constants";
import { logout } from "@/app/actions/auth";
import { TEOAI_URL } from "@/lib/constants";

export async function Header() {
  const user = await getCurrentUser();
  // external: true – boshqa sayt, yangi oynada ochiladi.
  const links: { href: string; label: string; external?: boolean }[] = [
    { href: "/kurslar", label: "Kurslar" },
    { href: "/investregion", label: "InvestRegion" },
    { href: TEOAI_URL, label: "AI biznes-reja ↗", external: true },
  ];
  if (user) {
    links.push({ href: "/kabinet", label: "Kabinet" });
    links.push({ href: "/imkoniyatlar", label: "Imkoniyatlar" });
    if (user.role === "resident") links.push({ href: "/rezident", label: "Rezidentlik" });
    if (user.role === "student") links.push({ href: "/rezidentlik", label: "Rezidentlik" });
    if (user.role === "incubator") links.push({ href: "/inkubator", label: "Inkubator" });
    if (user.role === "curator" || user.role === "incubator" || user.role === "admin") {
      links.push({ href: "/kurator", label: "Kurator" });
      links.push({ href: "/lidlar", label: "Lidlar" });
    }
    if (user.role === "admin") links.push({ href: "/admin", label: "Admin" });
  } else {
    links.push({ href: "/rezidentlik", label: "Rezidentlik" });
  }

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-cream/90 backdrop-blur">
      <div className="container-page flex h-16 items-center gap-4">
        <Link href="/" className="flex items-center gap-2" aria-label="Inkubo bosh sahifa">
          <Logo />
          <span className="font-display text-lg font-bold tracking-tight">Inkubo</span>
        </Link>
        <nav className="ml-2 hidden gap-0.5 lg:flex">
          {links.map((l) => {
            const cls = "whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium text-muted hover:bg-cream-2 hover:text-ink";
            return l.external ? (
              <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className={cls}>{l.label}</a>
            ) : (
              <Link key={l.href} href={l.href} className={cls}>{l.label}</Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {user ? (
            <>
              <span className="hidden text-right text-xs leading-tight sm:block">
                <span className="block font-semibold text-ink">{user.name}</span>
                <span className="text-muted">{ROLE_LABELS[user.role]}</span>
              </span>
              <form action={logout}>
                <button className="btn btn-ghost">Chiqish</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/kirish" className="btn btn-ghost">
                Kirish
              </Link>
              <Link href="/royxat" className="btn btn-primary">
                Ro‘yxatdan o‘tish
              </Link>
            </>
          )}
        </div>
      </div>
      <nav className="container-page flex gap-1 overflow-x-auto pb-2 lg:hidden">
        {links.map((l) => {
          const cls = "shrink-0 rounded-lg bg-paper px-3 py-1.5 text-xs font-medium text-muted";
          return l.external ? (
            <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className={cls}>{l.label}</a>
          ) : (
            <Link key={l.href} href={l.href} className={cls}>{l.label}</Link>
          );
        })}
      </nav>
    </header>
  );
}

export function Logo({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#0F1E3A" />
      <rect x="7" y="19" width="4" height="6" rx="1.5" fill="#F2A93B" fillOpacity="0.45" />
      <rect x="14" y="14" width="4" height="11" rx="1.5" fill="#F2A93B" fillOpacity="0.75" />
      <rect x="21" y="8" width="4" height="17" rx="1.5" fill="#F2A93B" />
    </svg>
  );
}

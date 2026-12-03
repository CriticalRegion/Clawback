import { Link } from "@tanstack/react-router";
import { LayoutGrid, Search, ScanLine, Repeat, GraduationCap, Smartphone, PiggyBank } from "lucide-react";
import type { ReactNode } from "react";
import logo from "@/assets/clawback-logo.png.asset.json";

export const NAV = [
  { to: "/", label: "Dashboard", icon: LayoutGrid },
  { to: "/deals", label: "Price check", icon: Search },
  { to: "/scan", label: "Scan", icon: ScanLine },
  { to: "/subscriptions", label: "Subscriptions", icon: Repeat },
  { to: "/perks", label: "Discounts", icon: GraduationCap },
  { to: "/join", label: "Phone plan", icon: Smartphone },
  { to: "/savings", label: "Savings", icon: PiggyBank },
] as const;

const MOBILE = ["/", "/deals", "/scan", "/subscriptions", "/savings"];

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen md:grid md:grid-cols-[240px_1fr]">
      <aside className="sticky top-0 hidden h-screen flex-col border-r border-sidebar-border bg-background p-6 md:flex">
        <Link to="/" className="mb-10 block" aria-label="Clawback home">
          <img src={logo.url} alt="Clawback" className="h-11 w-auto" />
        </Link>
        <nav className="flex flex-col gap-1">
          {NAV.map(({ to, label, icon: Icon }) => (
            <Link key={to} to={to} activeOptions={{ exact: to === "/" }}
              className="flex items-center gap-3 border-l-2 border-transparent px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground data-[status=active]:border-primary data-[status=active]:text-foreground">
              <Icon className="size-4" />{label}
            </Link>
          ))}
        </nav>
        <p className="mt-auto text-xs text-muted-foreground">Live prices read from real shop pages, with the quote to prove it.</p>
      </aside>
      <div className="min-w-0">
        <header className="px-5 pt-5 md:hidden">
          <Link to="/" aria-label="Clawback home"><img src={logo.url} alt="Clawback" className="h-7 w-auto" /></Link>
        </header>
        <main className="mx-auto w-full max-w-5xl px-5 pb-28 pt-6 md:px-10 md:pb-12 md:pt-10">{children}</main>
      </div>
      <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {NAV.filter((n) => MOBILE.includes(n.to)).map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} activeOptions={{ exact: to === "/" }}
            className="flex flex-col items-center gap-1 py-2.5 text-[11px] text-muted-foreground data-[status=active]:text-primary">
            <Icon className="size-5" />{label}
          </Link>
        ))}
      </nav>
    </div>
  );
}

export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-8">
      <h1 className="text-5xl md:text-6xl">{title}</h1>
      {subtitle && <p className="mt-2 max-w-2xl text-muted-foreground">{subtitle}</p>}
    </div>
  );
}

export function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-md border border-border bg-card p-5 md:p-6 ${className}`}>{children}</div>;
}

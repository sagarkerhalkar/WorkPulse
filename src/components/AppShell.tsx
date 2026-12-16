"use client";

import clsx from "clsx";
import { AnimatePresence, motion } from "framer-motion";
import { BarChart3, Bell, CalendarDays, CheckCircle2, LayoutDashboard, ListTodo, LogOut, Menu, NotebookPen, Plus, UserCog, Users, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { signOut, switchDemoUser } from "@/app/login/actions";
import { Avatar } from "./ui";

type Me = { id: string; name: string; title: string; roleLabel: string; canAssign: boolean; canTeam: boolean };
type Person = { id: string; name: string; roleLabel: string };

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/tasks", label: "Tasks", icon: ListTodo },
  { href: "/meetings", label: "Meetings", icon: NotebookPen },
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/team", label: "Team", icon: Users, team: true },
  { href: "/notifications", label: "Inbox", icon: Bell },
  { href: "/account", label: "My account", icon: UserCog },
];

function PreviewAs({ me, people }: { me: Me; people: Person[] }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <label className="flex min-w-0 items-center gap-2 text-xs text-white/50">
      <span className="hidden sm:inline">Preview as</span>
      <select
        aria-label="Preview the app as another person (demo only)"
        disabled={pending}
        value={me.id}
        onChange={(e) => start(async () => { await switchDemoUser(e.target.value); router.refresh(); })}
        className="input max-w-[11rem] truncate py-1.5 text-xs sm:max-w-[14rem]"
      >
        {people.map((p) => <option key={p.id} value={p.id}>{p.name} · {p.roleLabel}</option>)}
      </select>
    </label>
  );
}

export default function AppShell({ me, unread, demo, people, children }: { me: Me; unread: number; demo: boolean; people: Person[]; children: ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const items = NAV.filter((n) => !n.team || me.canTeam);
  const isActive = (href: string) => path === href || (href !== "/dashboard" && path.startsWith(href));

  const Brand = (
    <Link href="/dashboard" className="flex items-center gap-2.5" aria-label="Command Centre home">
      <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-aqua-500 shadow-glow"><CheckCircle2 size={18} /></span>
      <span className="leading-tight"><span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-white/50">Next Toppers</span><span className="block font-display text-[15px] font-semibold">Command Centre</span></span>
    </Link>
  );

  const NavLinks = ({ onClick }: { onClick?: () => void }) => (
    <nav className="flex flex-col gap-1" aria-label="Main">
      {items.map((n) => (
        <Link key={n.href} href={n.href} onClick={onClick} aria-current={isActive(n.href) ? "page" : undefined} className={clsx("relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition", isActive(n.href) ? "text-white" : "text-white/55 hover:text-white")}>
          {isActive(n.href) && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand-500/25 to-aqua-500/10 ring-1 ring-white/10" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
          <n.icon size={18} className="relative" />
          <span className="relative">{n.label}</span>
          {n.href === "/notifications" && unread > 0 && <span className="relative ml-auto rounded-full bg-rose-500 px-1.5 text-[11px] font-semibold text-white">{unread}</span>}
        </Link>
      ))}
    </nav>
  );

  return (
    <div className="relative min-h-[100dvh] lg:flex">
      <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute left-1/3 top-[-200px] h-[500px] w-[700px] max-w-full rounded-full bg-brand-600/15 blur-[140px]" />
        <div className="absolute bottom-[-200px] right-[-100px] h-[500px] w-[500px] max-w-full rounded-full bg-aqua-500/10 blur-[140px]" />
      </div>

      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-[100dvh] w-60 shrink-0 flex-col border-r border-white/5 bg-ink-950/70 p-4 backdrop-blur-xl lg:flex">
        <div className="mb-6 px-1">{Brand}</div>
        {me.canAssign && <Link href="/tasks/new" className="btn-primary mb-5"><Plus size={16} /> Assign task</Link>}
        <div className="flex-1 overflow-y-auto"><NavLinks /></div>
        <div className="mt-4 flex items-center gap-3 border-t border-white/5 pt-4">
          <Avatar name={me.name} size={34} />
          <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{me.name}</p><p className="truncate text-xs text-white/45">{me.roleLabel}</p></div>
          <form action={signOut}><button aria-label="Sign out" className="grid h-9 w-9 place-items-center rounded-lg text-white/50 hover:bg-white/5 hover:text-white"><LogOut size={16} /></button></form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* top bar */}
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-white/5 bg-ink-950/75 px-4 py-2.5 backdrop-blur-xl md:px-8">
          <div className="lg:hidden">{Brand}</div>
          <div className="ml-auto flex min-w-0 items-center gap-2">
            {demo && <PreviewAs me={me} people={people} />}
            <Link href="/notifications" aria-label={`Inbox, ${unread} unread`} className="relative grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white/60 hover:bg-white/5 hover:text-white">
              <Bell size={18} />
              {unread > 0 && <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-semibold text-white">{unread > 9 ? "9+" : unread}</span>}
            </Link>
          </div>
        </header>
        {demo && <div className="no-print border-b border-amber-400/15 bg-amber-500/10 px-4 py-1.5 text-center text-[11px] text-amber-200/90 md:px-8">Demo mode · sample data · changes reset when the server restarts</div>}

        <main className="min-w-0 flex-1 px-4 pb-28 pt-5 md:px-8 lg:pb-10 lg:pt-7">{children}</main>
      </div>

      {/* mobile + tablet bottom bar */}
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink-950/90 px-2 pt-1.5 backdrop-blur-xl lg:hidden" aria-label="Quick">
        <div className="mx-auto grid max-w-lg grid-cols-5 items-end">
          {[NAV[0], NAV[1]].map((n) => (
            <Link key={n.href} href={n.href} className={clsx("flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px]", isActive(n.href) ? "text-white" : "text-white/50")}><n.icon size={20} />{n.label}</Link>
          ))}
          {me.canAssign ? (
            <Link href="/tasks/new" aria-label="Assign task" className="mx-auto -mt-5 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-aqua-500 shadow-glow"><Plus size={22} /></Link>
          ) : (
            <Link href="/calendar" className={clsx("flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px]", isActive("/calendar") ? "text-white" : "text-white/50")}><CalendarDays size={20} />Calendar</Link>
          )}
          <Link href="/meetings" className={clsx("flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px]", isActive("/meetings") ? "text-white" : "text-white/50")}><NotebookPen size={20} />Meetings</Link>
          <button onClick={() => setOpen(true)} className="flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[11px] text-white/50" aria-label="Open menu"><Menu size={20} />More</button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 lg:hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <button aria-label="Close menu" className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
            <motion.div initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 320, damping: 34 }} className="pb-safe absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-3xl border-t border-white/10 bg-ink-900 p-5">
              <div className="mb-4 flex items-center gap-3">
                <Avatar name={me.name} size={38} />
                <div className="min-w-0 flex-1"><p className="truncate font-medium">{me.name}</p><p className="truncate text-xs text-white/45">{me.title} · {me.roleLabel}</p></div>
                <button onClick={() => setOpen(false)} aria-label="Close" className="grid h-9 w-9 place-items-center rounded-lg bg-white/5"><X size={18} /></button>
              </div>
              <NavLinks onClick={() => setOpen(false)} />
              <form action={signOut} className="mt-4"><button className="btn-ghost w-full"><LogOut size={16} /> Sign out</button></form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

"use client";

import clsx from "clsx";
import { motion } from "framer-motion";
import { BarChart3, Bell, CheckCircle2, LayoutDashboard, ListTodo, LogOut, Plus, UserCog, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/login/actions";
import { Avatar } from "./ui";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/tasks", label: "Tasks", icon: ListTodo },
  { href: "/team", label: "Team", icon: Users, leader: true },
  { href: "/analytics", label: "Analytics", icon: BarChart3 },
  { href: "/notifications", label: "Notifications", icon: Bell, leader: true },
  { href: "/account", label: "My account", icon: UserCog },
];

export default function Sidebar({ user, demo }: { user: { name: string; title: string; role: string }; demo: boolean }) {
  const path = usePathname();
  const leader = user.role !== "employee";
  return (
    <aside className="sticky top-0 z-30 flex h-auto w-full flex-row items-center gap-2 border-b border-white/5 bg-ink-950/70 px-3 py-2 backdrop-blur-xl lg:h-screen lg:w-64 lg:flex-col lg:items-stretch lg:border-b-0 lg:border-r lg:p-5">
      <Link href="/" className="flex items-center gap-2.5 px-2 lg:mb-8">
        <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-brand-500 to-aqua-500 shadow-glow"><CheckCircle2 size={18} /></span>
        <span className="hidden font-display text-lg font-semibold sm:inline">WorkPulse</span>
      </Link>

      {leader && (
        <Link href="/tasks/new" className="btn-primary hidden lg:mb-6 lg:flex">
          <Plus size={16} /> Assign work
        </Link>
      )}

      <nav className="flex flex-1 gap-1 overflow-x-auto lg:flex-col">
        {NAV.filter((n) => !n.leader || leader).map((n) => {
          const active = path === n.href || (n.href !== "/dashboard" && path.startsWith(n.href) && !(n.href === "/tasks" && path === "/tasks/new" && false));
          return (
            <Link key={n.href} href={n.href} className={clsx("relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition", active ? "text-white" : "text-white/55 hover:text-white")}>
              {active && <motion.span layoutId="nav-active" className="absolute inset-0 rounded-xl bg-gradient-to-r from-brand-500/25 to-aqua-500/10 ring-1 ring-white/10" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
              <n.icon size={18} className="relative" />
              <span className="relative whitespace-nowrap">{n.label}</span>
            </Link>
          );
        })}
      </nav>

      {demo && <div className="hidden rounded-xl border border-amber-400/20 bg-amber-500/10 p-3 text-xs text-amber-200/90 lg:block">Demo mode with sample data. Connect Supabase to go live.</div>}

      <div className="flex items-center gap-3 lg:mt-4 lg:border-t lg:border-white/5 lg:pt-4">
        <Avatar name={user.name} size={36} />
        <div className="hidden min-w-0 flex-1 lg:block">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-white/45">{user.title}</p>
        </div>
        <form action={signOut}>
          <button aria-label="Sign out" className="grid h-9 w-9 place-items-center rounded-lg text-white/50 hover:bg-white/5 hover:text-white"><LogOut size={16} /></button>
        </form>
      </div>
    </aside>
  );
}

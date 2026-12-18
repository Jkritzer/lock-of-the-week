"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const MODES = [
  {
    key: "lock",
    href: "/lock",
    label: "🔒 Lock of the Week",
    links: [
      { href: "/lock", label: "This Week" },
      { href: "/history", label: "History" },
      { href: "/leaderboard", label: "Leaderboard" },
      { href: "/rules", label: "Rules" },
    ],
  },
  {
    key: "playoff",
    href: "/playoff",
    label: "🏆 Playoff",
    links: [
      { href: "/playoff", label: "Bracket" },
      { href: "/playoff/leaderboard", label: "Leaderboard" },
      { href: "/playoff/rules", label: "Rules" },
    ],
  },
] as const;

export default function NavBar() {
  const pathname = usePathname();
  const mode = pathname === "/playoff" || pathname.startsWith("/playoff/") ? MODES[1] : MODES[0];

  return (
    <header className="sticky top-0 z-10 w-full border-b border-zinc-200 bg-white/80 backdrop-blur dark:border-zinc-800 dark:bg-zinc-950/80">
      <div className="mx-auto flex max-w-2xl flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex shrink-0 gap-1" role="tablist" aria-label="Game mode">
          {MODES.map((m) => (
            <Link
              key={m.key}
              href={m.href}
              role="tab"
              aria-selected={m.key === mode.key}
              className={
                "font-display rounded-lg px-2 py-1 text-base font-semibold tracking-tight whitespace-nowrap transition-colors sm:text-lg " +
                (m.key === mode.key
                  ? "text-zinc-900 dark:text-zinc-50"
                  : "text-zinc-400 hover:text-zinc-700 dark:text-zinc-600 dark:hover:text-zinc-300")
              }
            >
              {m.label}
            </Link>
          ))}
        </div>
        <nav
          className={
            "grid w-full gap-1 rounded-full bg-zinc-100 p-1 sm:w-auto dark:bg-zinc-800 " +
            (mode.links.length === 4 ? "grid-cols-4" : "grid-cols-3")
          }
        >
          {mode.links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={
                "rounded-full px-1 py-2 text-center text-[13px] font-medium transition-colors sm:px-3 sm:py-1.5 sm:text-sm " +
                (pathname === link.href
                  ? "bg-white text-zinc-900 shadow-sm dark:bg-zinc-950 dark:text-zinc-50"
                  : "text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100")
              }
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

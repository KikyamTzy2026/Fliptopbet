import Link from "next/link";
import { getViewer } from "@/lib/data";
import { fmtPts } from "@/lib/utils";
import SignOutButton from "./SignOutButton";

export default async function Header() {
  const { user, profile } = await getViewer();
  const links = [
    { href: "/", label: "Battles" },
    { href: "/leaderboard", label: "Leaderboard" },
    ...(user ? [{ href: "/dashboard", label: "Dashboard" }] : []),
    ...(profile?.is_admin ? [{ href: "/admin", label: "Admin" }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2">
        <Link href="/" className="flex items-baseline gap-2" aria-label="BET by Mark Balen, home">
          <span className="marker text-4xl text-flip-yellow">BET</span>
          <span className="text-xs tracking-wider text-bone/60">by Mark Balen</span>
        </Link>
        <div className="flex items-center gap-2">
          {user && profile ? (
            <>
              <span className="rounded bg-olive px-2 py-1 text-sm font-semibold text-flip-yellow" title="Your points">
                {fmtPts(profile.points)} pts
              </span>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link href="/login" className="btn-ghost btn-sm">Log in</Link>
              <Link href="/register" className="btn-red btn-sm">Join</Link>
            </>
          )}
        </div>
      </div>
      <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 pb-2" aria-label="Main">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="whitespace-nowrap rounded px-3 py-1 text-sm font-semibold text-bone/80 hover:bg-white/10 hover:text-bone">
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}

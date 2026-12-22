"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "./AuthProvider";
import Button from "./ui/Button";
import { ROLE_LABELS } from "@/shared/grading";

export default function Navbar() {
  const { status, user, logout } = useAuth();
  const pathname = usePathname();

  const links = [
    { href: "/", label: "Pocetna" },
    ...(user ? [{ href: "/courses", label: "Predmeti" }] : []),
    ...(user?.role === "ADMIN" ? [{ href: "/admin/users", label: "Korisnici" }] : []),
    ...(user ? [{ href: "/change-password", label: "Promena lozinke" }] : []),
  ];

  return (
    <header className="border-b border-slate-200 bg-white print:hidden">
      <nav className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-6">
          <Link href="/" className="text-lg font-bold text-indigo-700">UniGrade</Link>
          {links.map((l) => (
            <Link key={l.href} href={l.href}
              className={`text-sm ${pathname === l.href ? "font-semibold text-indigo-700" : "text-slate-600 hover:text-slate-900"}`}>
              {l.label}
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-3">
          {status === "authenticated" && user ? (
            <>
              <span className="text-sm text-slate-600">
                {user.name} <span className="text-xs text-slate-400">({ROLE_LABELS[user.role]})</span>
              </span>
              <Button variant="secondary" small onClick={logout}>Odjava</Button>
            </>
          ) : status === "anonymous" ? (
            <>
              <Button small href="/login">Prijava</Button>
            </>
          ) : null}
        </div>
      </nav>
    </header>
  );
}

import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost";

const VARIANTS: Record<Variant, string> = {
  primary: "bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-indigo-300",
  secondary: "border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:text-slate-400",
  danger: "bg-red-600 text-white hover:bg-red-700 disabled:bg-red-300",
  ghost: "text-slate-600 hover:bg-slate-100",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  loading?: boolean;
  href?: string; // ako je zadat, renderuje se Link
  small?: boolean;
  children?: ReactNode;
};

// Reusable dugme - koristi se u gotovo svim stranicama i formama
export default function Button({
  variant = "primary", loading = false, href, small = false, className = "", children, disabled, ...rest
}: Props) {
  const cls = `inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors
    ${small ? "px-3 py-1.5 text-sm" : "px-4 py-2"} ${VARIANTS[variant]} disabled:cursor-not-allowed ${className}`;

  if (href) {
    // API rute (npr. preuzimanje fajla) moraju biti obicni <a>, a ne SPA navigacija
    if (href.startsWith("/api/")) return <a href={href} className={cls}>{children}</a>;
    return <Link href={href} className={cls}>{children}</Link>;
  }
  return (
    <button className={cls} disabled={disabled || loading} {...rest}>
      {loading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />}
      {children}
    </button>
  );
}

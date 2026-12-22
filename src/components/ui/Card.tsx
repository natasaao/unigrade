import Link from "next/link";
import type { ReactNode } from "react";

type Props = {
  title?: string;
  subtitle?: string;
  href?: string;
  footer?: ReactNode;
  actions?: ReactNode;
  children?: ReactNode;
  className?: string;
};

// Reusable kartica: grupise informacije (predmet, zadatak, statistika, ...)
export default function Card({ title, subtitle, href, footer, actions, children, className = "" }: Props) {
  return (
    <div className={`relative rounded-lg border border-slate-200 bg-white p-5 shadow-sm transition-shadow
      ${href ? "hover:shadow-md" : ""} ${className}`}>
      {(title || actions) && (
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            {title && <h3 className="text-lg font-semibold text-slate-900">{title}</h3>}
            {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
          </div>
          {actions && <div className="relative z-10 flex gap-2">{actions}</div>}
        </div>
      )}
      {children}
      {footer && <div className="mt-4 border-t border-slate-100 pt-3 text-sm text-slate-500">{footer}</div>}
      {href && <Link href={href} className="absolute inset-0 rounded-lg" aria-label={title ?? "Otvori"} />}
    </div>
  );
}

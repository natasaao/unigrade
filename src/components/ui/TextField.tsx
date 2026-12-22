import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";

type CommonProps = { label: string; error?: string; hint?: string };

type InputProps = CommonProps & InputHTMLAttributes<HTMLInputElement> & { multiline?: false };
type AreaProps = CommonProps & TextareaHTMLAttributes<HTMLTextAreaElement> & { multiline: true };

// Reusable polje za unos (tekst, e-mail, lozinka, broj, datum, vise redova) sa prikazom greske validacije
export default function TextField(props: InputProps | AreaProps) {
  const { label, error, hint, className = "", ...rest } = props;
  const id = rest.id ?? `f-${label.replace(/\s+/g, "-").toLowerCase()}`;
  const base = `w-full rounded-md border px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-300
    ${error ? "border-red-400" : "border-slate-300"} ${className}`;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-slate-700">{label}</label>
      {props.multiline ? (
        <textarea id={id} rows={4} className={base}
          {...(rest as TextareaHTMLAttributes<HTMLTextAreaElement>)} />
      ) : (
        <input id={id} className={base} {...(rest as InputHTMLAttributes<HTMLInputElement>)} />
      )}
      {error ? <p className="text-xs text-red-600">{error}</p> : hint ? <p className="text-xs text-slate-500">{hint}</p> : null}
    </div>
  );
}

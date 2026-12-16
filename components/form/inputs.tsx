"use client";
import { useState, type ReactNode } from "react";
import { useController, useFormContext, type FieldValues } from "react-hook-form";
import { formatPhone } from "@/lib/app/format";

type P = { name: string; label: ReactNode; required?: boolean; optionalTag?: boolean; help?: ReactNode; className?: string };

function useErr(name: string) {
  const { formState } = useFormContext();
  const parts = name.split(".");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let e: any = formState.errors;
  for (const p of parts) e = e?.[p];
  return (e?.message as string | undefined) ?? undefined;
}

export function Shell({ id, label, required, optionalTag, help, error, children, className = "" }: {
  id: string; label: ReactNode; required?: boolean; optionalTag?: boolean; help?: ReactNode; error?: string; children: ReactNode; className?: string;
}) {
  return (
    <div className={`space-y-1.5 ${className}`} data-field={id}>
      <label htmlFor={id} className="block font-semibold text-navy">
        {label}
        {required && <span className="text-red-600" aria-hidden="true"> *</span>}
        {required && <span className="sr-only"> (required)</span>}
        {optionalTag && <span className="font-normal text-gray-600"> (optional)</span>}
      </label>
      {help && <p id={`${id}-help`} className="text-sm text-gray-600">{help}</p>}
      {children}
      <p id={`${id}-err`} role="alert" aria-live="polite" className="text-sm text-red-700 min-h-0">{error}</p>
    </div>
  );
}

const idOf = (n: string) => "f-" + n.replace(/\./g, "-");

export function TextField(p: P & { type?: string; placeholder?: string; autoComplete?: string; inputMode?: "text" | "numeric" | "email" | "tel"; readOnly?: boolean }) {
  const { control } = useFormContext<FieldValues>();
  const { field } = useController({ control, name: p.name });
  const err = useErr(p.name); const id = idOf(p.name);
  return (
    <Shell id={id} {...p} error={err}>
      <input id={id} className="input" type={p.type ?? "text"} autoComplete={p.autoComplete} inputMode={p.inputMode} placeholder={p.placeholder} readOnly={p.readOnly}
        aria-invalid={!!err} aria-describedby={`${p.help ? id + "-help " : ""}${id}-err`} value={field.value ?? ""} onChange={field.onChange} onBlur={field.onBlur} ref={field.ref} />
    </Shell>
  );
}

export function TextArea(p: P & { rows?: number; maxLength?: number }) {
  const { control } = useFormContext<FieldValues>();
  const { field } = useController({ control, name: p.name });
  const err = useErr(p.name); const id = idOf(p.name);
  return (
    <Shell id={id} {...p} error={err}>
      <textarea id={id} className="input" rows={p.rows ?? 3} maxLength={p.maxLength ?? 500} aria-invalid={!!err} aria-describedby={`${id}-err`}
        value={field.value ?? ""} onChange={field.onChange} onBlur={field.onBlur} ref={field.ref} />
    </Shell>
  );
}

export function SelectField(p: P & { options: readonly (string | [string, string])[]; placeholder?: string }) {
  const { control } = useFormContext<FieldValues>();
  const { field } = useController({ control, name: p.name });
  const err = useErr(p.name); const id = idOf(p.name);
  return (
    <Shell id={id} {...p} error={err}>
      <select id={id} className="input" aria-invalid={!!err} aria-describedby={`${p.help ? id + "-help " : ""}${id}-err`} value={field.value ?? ""} onChange={field.onChange} onBlur={field.onBlur} ref={field.ref}>
        <option value="">{p.placeholder ?? "Select..."}</option>
        {p.options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{l}</option>; })}
      </select>
    </Shell>
  );
}

export function PhoneField(p: P) {
  const { control } = useFormContext<FieldValues>();
  const { field } = useController({ control, name: p.name });
  const err = useErr(p.name); const id = idOf(p.name);
  return (
    <Shell id={id} {...p} error={err}>
      <input id={id} className="input" type="tel" inputMode="tel" autoComplete="tel-national" placeholder="(555) 555-5555" aria-invalid={!!err} aria-describedby={`${id}-err`}
        value={field.value ?? ""} onChange={(e) => field.onChange(formatPhone(e.target.value))} onBlur={field.onBlur} ref={field.ref} />
    </Shell>
  );
}

/** Whole-number field. `currency` shows a $ prefix and thousands separators. */
export function NumberField(p: P & { currency?: boolean; max?: number; suffix?: string; placeholder?: string }) {
  const { control } = useFormContext<FieldValues>();
  const { field } = useController({ control, name: p.name });
  const err = useErr(p.name); const id = idOf(p.name);
  const v = field.value as number | undefined;
  const shown = typeof v === "number" && !Number.isNaN(v) ? (p.currency ? v.toLocaleString("en-US") : String(v)) : "";
  return (
    <Shell id={id} {...p} error={err}>
      <div className="relative">
        {p.currency && <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-600" aria-hidden="true">$</span>}
        <input id={id} className="input" style={{ paddingLeft: p.currency ? "1.9rem" : undefined, paddingRight: p.suffix ? "2.2rem" : undefined }} inputMode="numeric" placeholder={p.placeholder} aria-invalid={!!err} aria-describedby={`${p.help ? id + "-help " : ""}${id}-err`}
          value={shown} ref={field.ref} onBlur={field.onBlur}
          onChange={(e) => { const d = e.target.value.replace(/\D/g, ""); field.onChange(d === "" ? undefined : Number(d)); }} />
        {p.suffix && <span className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-600" aria-hidden="true">{p.suffix}</span>}
      </div>
    </Shell>
  );
}

export function CheckboxField({ name, children, required, optionalTag, error: forced }: { name: string; children: ReactNode; required?: boolean; optionalTag?: boolean; error?: string }) {
  const { control } = useFormContext<FieldValues>();
  const { field } = useController({ control, name });
  const err = useErr(name) ?? forced; const id = idOf(name);
  return (
    <div className="space-y-1" data-field={id}>
      <label className="flex items-start gap-3 cursor-pointer">
        <input id={id} type="checkbox" className="mt-1 h-5 w-5 shrink-0 accent-blue-700" checked={!!field.value} onChange={(e) => field.onChange(e.target.checked)} onBlur={field.onBlur}
          aria-invalid={!!err} aria-describedby={`${id}-err`} ref={field.ref} />
        <span className="text-navy">
          {children}
          {required && <span className="text-red-600" aria-hidden="true"> *</span>}
          {optionalTag && <span className="text-gray-600"> (optional)</span>}
        </span>
      </label>
      <p id={`${id}-err`} role="alert" aria-live="polite" className="text-sm text-red-700">{err}</p>
    </div>
  );
}

/** Group of check boxes writing a string[] value. */
export function CheckGroup({ name, label, options, required, render }: { name: string; label: string; options: readonly string[]; required?: boolean; render?: (opt: string) => ReactNode }) {
  const { control } = useFormContext<FieldValues>();
  const { field } = useController({ control, name });
  const err = useErr(name); const id = idOf(name);
  const cur: string[] = field.value ?? [];
  return (
    <fieldset className="space-y-2" data-field={id} aria-describedby={`${id}-err`}>
      <legend className="font-semibold text-navy">{label}{required && <span className="text-red-600" aria-hidden="true"> *</span>}</legend>
      {options.map((o) => (
        <div key={o} className="space-y-3">
          <label className="flex items-center gap-3 cursor-pointer">
            <input type="checkbox" className="h-5 w-5 accent-blue-700" checked={cur.includes(o)} onChange={(e) => field.onChange(e.target.checked ? [...cur, o] : cur.filter((x) => x !== o))} />
            <span>{o}</span>
          </label>
          {cur.includes(o) && render?.(o)}
        </div>
      ))}
      <p id={`${id}-err`} role="alert" aria-live="polite" className="text-sm text-red-700">{err}</p>
    </fieldset>
  );
}

export function RadioCards({ name, label, options, required, columns = 1 }: { name: string; label: string; options: readonly string[]; required?: boolean; columns?: 1 | 2 | 3 }) {
  const { control } = useFormContext<FieldValues>();
  const { field } = useController({ control, name });
  const err = useErr(name); const id = idOf(name);
  return (
    <fieldset className="space-y-2" data-field={id} aria-describedby={`${id}-err`}>
      <legend className="font-semibold text-navy">{label}{required && <span className="text-red-600" aria-hidden="true"> *</span>}</legend>
      <div className={`grid gap-3 ${columns === 3 ? "sm:grid-cols-3" : columns === 2 ? "sm:grid-cols-2" : ""}`} role="radiogroup">
        {options.map((o) => (
          <label key={o} className={`card flex items-center gap-3 cursor-pointer min-h-[56px] ${field.value === o ? "border-blue-700 ring-2 ring-blue-700 bg-blue-50" : "hover:border-blue-400"}`}>
            <input type="radio" name={name} className="h-5 w-5 accent-blue-700" checked={field.value === o} onChange={() => field.onChange(o)} onBlur={field.onBlur} />
            <span className="font-medium text-navy">{o}</span>
          </label>
        ))}
      </div>
      <p id={`${id}-err`} role="alert" aria-live="polite" className="text-sm text-red-700">{err}</p>
    </fieldset>
  );
}

/** Searchable multi-select with chips. */
export function MultiSelect({ name, label, options, required, help }: { name: string; label: string; options: readonly string[]; required?: boolean; help?: string }) {
  const { control } = useFormContext<FieldValues>();
  const { field } = useController({ control, name });
  const err = useErr(name); const id = idOf(name);
  const [q, setQ] = useState(""); const [open, setOpen] = useState(false);
  const cur: string[] = field.value ?? [];
  const shown = options.filter((o) => !cur.includes(o) && o.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-1.5" data-field={id}>
      <label htmlFor={id} className="block font-semibold text-navy">{label}{required && <span className="text-red-600" aria-hidden="true"> *</span>}</label>
      {help && <p className="text-sm text-gray-600">{help}</p>}
      {cur.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Selected">
          {cur.map((c) => (
            <li key={c} className="inline-flex items-center gap-1 rounded-full bg-blue-100 text-navy px-3 py-1 text-sm">
              {c}
              <button type="button" aria-label={`Remove ${c}`} className="font-bold px-1" onClick={() => field.onChange(cur.filter((x) => x !== c))}>×</button>
            </li>
          ))}
        </ul>
      )}
      <div className="relative">
        <input id={id} className="input" placeholder="Search and select..." value={q} role="combobox" aria-expanded={open} aria-controls={`${id}-list`} aria-invalid={!!err} aria-describedby={`${id}-err`}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
          onBlur={() => { setTimeout(() => setOpen(false), 150); field.onBlur(); }} />
        {open && shown.length > 0 && (
          <ul id={`${id}-list`} role="listbox" className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-lg border bg-white shadow-lg">
            {shown.map((o) => (
              <li key={o} role="option" aria-selected={false} tabIndex={0} className="cursor-pointer px-3 py-2 hover:bg-blue-50 focus:bg-blue-50"
                onMouseDown={(e) => { e.preventDefault(); field.onChange([...cur, o]); setQ(""); setOpen(false); }}
                onKeyDown={(e) => { if (e.key === "Enter") { field.onChange([...cur, o]); setQ(""); setOpen(false); } }}>{o}</li>
            ))}
          </ul>
        )}
      </div>
      <p id={`${id}-err`} role="alert" aria-live="polite" className="text-sm text-red-700">{err}</p>
    </div>
  );
}

/** Month and year picker storing "YYYY-MM". */
export function MonthField({ name, label, required, help, yearsBack = 60 }: { name: string; label: string; required?: boolean; help?: string; yearsBack?: number }) {
  const { control } = useFormContext<FieldValues>();
  const { field } = useController({ control, name });
  const err = useErr(name); const id = idOf(name);
  const [y, m] = String(field.value ?? "").split("-");
  // Everything below is computed from today's date, so the lists roll over by themselves each month and year.
  const now = new Date();
  const thisYear = now.getFullYear(), thisMonth = now.getMonth() + 1;
  const years = Array.from({ length: yearsBack + 1 }, (_, i) => thisYear - i);
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const set = (ny: string, nm: string) => {
    if (ny && nm && Number(ny) === thisYear && Number(nm) > thisMonth) nm = String(thisMonth).padStart(2, "0"); // never a future month
    field.onChange(ny && nm ? `${ny}-${nm}` : ny || nm ? `${ny || ""}-${nm || ""}` : "");
  };
  return (
    <Shell id={id} label={label} required={required} help={help} error={err}>
      <div className="grid grid-cols-2 gap-3">
        <select id={id} className="input" aria-label={`${label} month`} aria-invalid={!!err} value={m ?? ""} onChange={(e) => set(y ?? "", e.target.value)} onBlur={field.onBlur}>
          <option value="">Month</option>
          {months.map((n, i) => <option key={n} value={String(i + 1).padStart(2, "0")} disabled={Number(y) === thisYear && i + 1 > thisMonth}>{n}</option>)}
        </select>
        <select className="input" aria-label={`${label} year`} aria-invalid={!!err} value={y ?? ""} onChange={(e) => set(e.target.value, m ?? "")} onBlur={field.onBlur}>
          <option value="">Year</option>
          {years.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </div>
    </Shell>
  );
}

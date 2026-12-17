import Link from "next/link";
import type { InputHTMLAttributes, ReactNode } from "react";
import { PLATFORMS } from "@/lib/format";
import { Icon } from "./Icon";

export function PageHeader({
  eyebrow,
  title,
  intro,
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
}) {
  return (
    <header className="mb-6">
      {eyebrow && <p className="eyebrow mb-1.5">{eyebrow}</p>}
      <h1 className="text-3xl font-extrabold leading-[1.05] tracking-tight sm:text-4xl">{title}</h1>
      {intro && <p className="mt-2 max-w-prose text-muted">{intro}</p>}
    </header>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-muted">
      {children}
    </p>
  );
}

export function LockPanel({ title, text, cta }: { title: string; text: string; cta: string }) {
  return (
    <div className="rounded-xl border border-gold bg-gold-tint p-4">
      <p className="flex items-center gap-2 font-display text-lg font-bold leading-snug">
        <Icon name="lock" /> {title}
      </p>
      <p className="mt-1 text-[15px] text-ink/80">{text}</p>
      <Link href="/compte#premium" className="btn btn-gold mt-3">
        {cta}
      </Link>
    </div>
  );
}

export function PlatformTag({ id, other }: { id: string; other: string }) {
  const platform = PLATFORMS.find((p) => p.id === id);
  return (
    <span className="tag bg-ink text-white">
      {platform && platform.id !== "other" ? platform.label : other}
    </span>
  );
}

export function ExternalLink({
  href,
  children,
  className = "btn btn-primary",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer nofollow" className={className}>
      {children}
      <Icon name="external" className="size-4" />
    </a>
  );
}

type FieldProps = {
  label: string;
  hint?: string;
  textarea?: boolean;
  rows?: number;
  defaultValue?: string | number | null;
} & Omit<InputHTMLAttributes<HTMLInputElement>, "className" | "defaultValue">;

export function Field({ label, hint, textarea, rows = 4, defaultValue, ...rest }: FieldProps) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {textarea ? (
        <textarea
          className="input"
          rows={rows}
          name={rest.name}
          required={rest.required}
          maxLength={rest.maxLength}
          placeholder={rest.placeholder}
          defaultValue={defaultValue ?? ""}
        />
      ) : (
        <input className="input" defaultValue={defaultValue ?? undefined} {...rest} />
      )}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export function Select({
  label,
  name,
  options,
  defaultValue,
}: {
  label: string;
  name: string;
  options: readonly { value: string; label: string }[];
  defaultValue?: string;
}) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      <select name={name} defaultValue={defaultValue} className="input" required>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Check({
  label,
  name,
  defaultChecked,
}: {
  label: string;
  name: string;
  defaultChecked?: boolean;
}) {
  return (
    <label className="flex items-center gap-2.5 text-sm font-medium">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="size-5 accent-leaf" />
      {label}
    </label>
  );
}

import type { ReactNode } from "react";
import { deleteItem } from "@/app/actions/admin";
import { ConfirmButton } from "./ConfirmButton";
import { Icon } from "./Icon";

export function AdminTitle({ title, intro }: { title: string; intro?: string }) {
  return (
    <header className="mb-5">
      <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h1>
      {intro && <p className="mt-1 max-w-prose text-muted">{intro}</p>}
    </header>
  );
}

/** Collapsible "add" panel placed above each list. */
export function AddPanel({
  label,
  open,
  children,
}: {
  label: string;
  open?: boolean;
  children: ReactNode;
}) {
  return (
    <details className="card mb-5" open={open}>
      <summary className="p-4 font-display text-lg font-bold text-leaf">+ {label}</summary>
      <div className="border-t border-line p-4">{children}</div>
    </details>
  );
}

/** One collapsible list row: summary line, then the edit form and actions. */
export function Row({ summary, children }: { summary: ReactNode; children: ReactNode }) {
  return (
    <details className="card group">
      <summary className="flex list-none items-center gap-3 p-3.5 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1.5">{summary}</span>
        <Icon name="arrow" className="size-4 text-muted transition-transform group-open:rotate-90" />
      </summary>
      <div className="space-y-4 border-t border-line p-4">{children}</div>
    </details>
  );
}

export function DeleteForm({ kind, id }: { kind: string; id: number }) {
  return (
    <form action={deleteItem} className="border-t border-line pt-4">
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <ConfirmButton confirm="Supprimer définitivement ?" className="btn btn-danger btn-sm">
        Supprimer
      </ConfirmButton>
    </form>
  );
}

export function EmptyAdmin({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-muted">
      {children}
    </p>
  );
}

"use client";

import { startTransition, useActionState, useEffect, useRef, type ReactNode } from "react";
import type { FormAction, FormState } from "@/lib/forms";

const initial: FormState = {};

/**
 * Form wired to a server action. Shows the pending state, the returned error or
 * success message, and keeps what the user typed when the action fails.
 */
export function ActionForm({
  action,
  children,
  submitLabel,
  pendingLabel = "…",
  className,
  submitClassName = "btn btn-primary",
  resetOnSuccess = false,
}: {
  action: FormAction;
  children: ReactNode;
  submitLabel: string;
  pendingLabel?: string;
  className?: string;
  submitClassName?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, dispatch, pending] = useActionState(action, initial);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.ok && resetOnSuccess) ref.current?.reset();
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={ref}
      action={dispatch}
      onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        startTransition(() => dispatch(data));
      }}
      className={className}
    >
      {children}
      {state.error && (
        <p role="alert" className="notice notice-error">
          {state.error}
        </p>
      )}
      {state.ok && (
        <p role="status" className="notice notice-ok break-words">
          {state.ok}
        </p>
      )}
      <div>
        <button type="submit" disabled={pending} className={submitClassName}>
          {pending ? pendingLabel : submitLabel}
        </button>
      </div>
    </form>
  );
}

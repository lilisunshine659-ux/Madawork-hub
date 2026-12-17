"use client";

import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";

/** Submit button with a pending state and an optional confirmation prompt. */
export function ConfirmButton({
  children,
  confirm,
  className = "btn btn-ghost btn-sm",
  name,
  value,
}: {
  children: ReactNode;
  confirm?: string;
  className?: string;
  name?: string;
  value?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending}
      className={className}
      onClick={(event) => {
        if (confirm && !window.confirm(confirm)) event.preventDefault();
      }}
    >
      {children}
    </button>
  );
}

"use client";

import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

export function SubmitButton({ children, pending, className }: { children: ReactNode; pending?: string; className?: string }) {
  const status = useFormStatus();
  return (
    <button type="submit" disabled={status.pending} className={className ?? "btn btn-primary"}>
      {status.pending ? (pending ?? "Yuborilmoqda…") : children}
    </button>
  );
}

export function FormMessage({ state }: { state: { error?: string; ok?: string } | undefined }) {
  if (!state) return null;
  if (state.error)
    return (
      <p role="alert" className="rounded-lg bg-danger/10 px-3 py-2 text-sm text-danger">
        {state.error}
      </p>
    );
  if (state.ok) return <p className="rounded-lg bg-teal/10 px-3 py-2 text-sm text-teal">{state.ok}</p>;
  return null;
}

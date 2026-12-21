"use client";

import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionResult } from "@/lib/admin/action";
import { btnDanger, btnPrimary, btnSecondary } from "./ui";

export function SubmitButton({ children, variant = "primary", pendingText = "Saving…" }: { children: ReactNode; variant?: "primary" | "secondary" | "danger"; pendingText?: string }) {
  const { pending } = useFormStatus();
  const cls = variant === "danger" ? btnDanger : variant === "secondary" ? btnSecondary : btnPrimary;
  return (
    <button type="submit" className={cls} disabled={pending}>
      {pending ? pendingText : children}
    </button>
  );
}

export function Result({ state }: { state: ActionResult }) {
  if (state.error)
    return (
      <p role="alert" className="text-sm font-semibold text-red-700">
        {state.error}
      </p>
    );
  if (state.ok)
    return (
      <p role="status" className="text-sm font-semibold text-emerald-700">
        {state.message ?? "Saved."}
      </p>
    );
  return null;
}

/** A form bound to a server action, showing its result inline. */
export function ActionForm({
  action,
  children,
  className = "",
  resetOnSuccess = false,
}: {
  action: (prev: ActionResult, fd: FormData) => Promise<ActionResult>;
  children: (state: ActionResult) => ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (resetOnSuccess && state.ok) ref.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form ref={ref} action={formAction} className={className}>
      {children(state)}
    </form>
  );
}

/** Destructive or consequential one-click actions ask first. */
export function ConfirmButton({
  action,
  fields,
  label,
  confirm,
  variant = "danger",
}: {
  action: (prev: ActionResult, fd: FormData) => Promise<ActionResult>;
  fields: Record<string, string>;
  label: string;
  confirm: string;
  variant?: "primary" | "secondary" | "danger";
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!window.confirm(confirm)) e.preventDefault();
      }}
      className="inline-flex flex-col gap-1"
    >
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <SubmitButton variant={variant} pendingText="Working…">
        {label}
      </SubmitButton>
      {state.error && <span className="text-xs font-semibold text-red-700">{state.error}</span>}
    </form>
  );
}

/** Small inline action button (toggles etc.) without confirmation. */
export function InlineAction({
  action,
  fields,
  label,
  variant = "secondary",
}: {
  action: (prev: ActionResult, fd: FormData) => Promise<ActionResult>;
  fields: Record<string, string>;
  label: ReactNode;
  variant?: "primary" | "secondary" | "danger";
}) {
  const [state, formAction] = useActionState(action, {});
  return (
    <form action={formAction} className="inline-flex flex-col">
      {Object.entries(fields).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <SubmitButton variant={variant} pendingText="…">
        {label}
      </SubmitButton>
      {state.error && <span className="text-xs font-semibold text-red-700">{state.error}</span>}
    </form>
  );
}

"use client";

import Link from "next/link";
import { useActionState } from "react";
import { requestPasswordReset, signIn, signUp, updatePassword, type AuthState } from "./actions";

function Input({ name, label, error, ...rest }: { name: string; label: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={`f-${name}`} className="label">
        {label}
      </label>
      <input id={`f-${name}`} name={name} className="field" aria-invalid={Boolean(error)} aria-describedby={error ? `f-${name}-e` : undefined} {...rest} />
      {error && (
        <p id={`f-${name}-e`} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

function Messages({ state }: { state: AuthState }) {
  return (
    <>
      {state.error && (
        <p className="field-error" role="alert">
          {state.error}
        </p>
      )}
      {state.message && (
        <p className="rounded-xl bg-turmeric px-4 py-3 font-semibold" role="status">
          {state.message}
        </p>
      )}
    </>
  );
}

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(signIn, {});
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next ?? ""} />
      <Input name="email" label="Email" type="email" autoComplete="email" required error={state.fields?.email} />
      <Input name="password" label="Password" type="password" autoComplete="current-password" required error={state.fields?.password} />
      <Messages state={state} />
      <button className="btn btn-chilli w-full" disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <div className="flex justify-between text-sm font-semibold">
        <Link href="/forgot-password" className="underline underline-offset-4">
          Forgot password?
        </Link>
        <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ""}`} className="underline underline-offset-4">
          Create an account
        </Link>
      </div>
    </form>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(signUp, {});
  return (
    <form action={action} className="space-y-4" noValidate>
      <Input name="fullName" label="Your name" autoComplete="name" required error={state.fields?.fullName} />
      <Input name="email" label="Email" type="email" autoComplete="email" required error={state.fields?.email} />
      <Input name="password" label="Password" type="password" autoComplete="new-password" required minLength={8} error={state.fields?.password} />
      <p className="text-sm text-ink-soft">At least 8 characters, with a letter and a number.</p>
      <Messages state={state} />
      <button className="btn btn-chilli w-full" disabled={pending}>
        {pending ? "Creating account…" : "Create account"}
      </button>
      <p className="text-sm font-semibold">
        Already have one?{" "}
        <Link href="/login" className="underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </form>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, {});
  return (
    <form action={action} className="space-y-4" noValidate>
      <Input name="email" label="Email" type="email" autoComplete="email" required error={state.fields?.email} />
      <Messages state={state} />
      <button className="btn btn-chilli w-full" disabled={pending}>
        {pending ? "Sending…" : "Send reset link"}
      </button>
    </form>
  );
}

export function ResetForm() {
  const [state, action, pending] = useActionState(updatePassword, {});
  return (
    <form action={action} className="space-y-4" noValidate>
      <Input name="password" label="New password" type="password" autoComplete="new-password" required minLength={8} error={state.fields?.password} />
      <Messages state={state} />
      <button className="btn btn-chilli w-full" disabled={pending}>
        {pending ? "Saving…" : "Save new password"}
      </button>
    </form>
  );
}

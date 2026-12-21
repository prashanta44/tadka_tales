"use client";

import { useActionState } from "react";
import { adminSignIn } from "./actions";
import { btnPrimary, inputCls } from "@/components/admin/ui";

export function LoginForm() {
  const [state, action, pending] = useActionState(adminSignIn, {});
  return (
    <form action={action} className="mt-6 space-y-4">
      <div>
        <label htmlFor="email" className="mb-1 block text-sm font-medium">
          Email
        </label>
        <input id="email" name="email" type="email" autoComplete="username" required className={inputCls} />
      </div>
      <div>
        <label htmlFor="password" className="mb-1 block text-sm font-medium">
          Password
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={inputCls} />
      </div>
      {state.error && (
        <p className="text-sm font-semibold text-red-700" role="alert">
          {state.error}
        </p>
      )}
      <button className={`${btnPrimary} w-full`} disabled={pending}>
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

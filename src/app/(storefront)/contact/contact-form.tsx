"use client";

import { useActionState } from "react";
import { Mascot } from "@/components/brand/mascot";
import { sendEnquiry, type ContactState } from "./actions";

export function ContactForm() {
  const [state, action, pending] = useActionState<ContactState, FormData>(sendEnquiry, {});
  if (state.ok) {
    return (
      <div className="flex items-center gap-5 rounded-[1.5rem] border-2 border-charcoal bg-turmeric p-6" role="status">
        <Mascot mood="cheer" className="h-28 w-20 shrink-0" />
        <div>
          <p className="font-display text-3xl font-bold">Message sent</p>
          <p className="mt-1">We&apos;ll reply within a day.</p>
        </div>
      </div>
    );
  }
  const f = state.fields ?? {};
  return (
    <form action={action} className="space-y-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="c-name" className="label">
            Name
          </label>
          <input id="c-name" name="name" className="field" required autoComplete="name" aria-invalid={Boolean(f.name)} />
          {f.name && <p className="field-error">{f.name}</p>}
        </div>
        <div>
          <label htmlFor="c-email" className="label">
            Email
          </label>
          <input id="c-email" name="email" type="email" className="field" required autoComplete="email" aria-invalid={Boolean(f.email)} />
          {f.email && <p className="field-error">{f.email}</p>}
        </div>
      </div>
      <div>
        <label htmlFor="c-phone" className="label">
          Phone (optional)
        </label>
        <input id="c-phone" name="phone" type="tel" className="field" autoComplete="tel-national" aria-invalid={Boolean(f.phone)} />
        {f.phone && <p className="field-error">{f.phone}</p>}
      </div>
      <div>
        <label htmlFor="c-message" className="label">
          Message
        </label>
        <textarea id="c-message" name="message" className="field min-h-40" required maxLength={2000} aria-invalid={Boolean(f.message)} />
        {f.message && <p className="field-error">{f.message}</p>}
      </div>
      {/* Honeypot field, hidden from people and assistive tech. */}
      <div className="hidden" aria-hidden>
        <label>
          Website <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>
      {state.error && (
        <p className="field-error" role="alert">
          {state.error}
        </p>
      )}
      <button className="btn btn-chilli" disabled={pending}>
        {pending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}

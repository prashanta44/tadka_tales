"use client";

import { useActionState, useRef, useEffect } from "react";
import { addAddress, saveProfile, type FormState } from "./actions";

function F({ name, label, error, ...rest }: { name: string; label: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={`a-${name}`} className="label">
        {label}
      </label>
      <input id={`a-${name}`} name={name} className="field" aria-invalid={Boolean(error)} {...rest} />
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}

export function ProfileForm({ defaults }: { defaults: { fullName: string; phone: string } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProfile, {});
  return (
    <form action={action} className="mt-5 space-y-4">
      <F name="fullName" label="Name" defaultValue={defaults.fullName} autoComplete="name" error={state.fields?.fullName} />
      <F name="phone" label="Mobile number" defaultValue={defaults.phone} type="tel" autoComplete="tel-national" error={state.fields?.phone} />
      {state.error && <p className="field-error">{state.error}</p>}
      {state.ok && (
        <p className="font-semibold text-leaf" role="status">
          Saved.
        </p>
      )}
      <button className="btn btn-turmeric" disabled={pending}>
        {pending ? "Saving…" : "Save details"}
      </button>
    </form>
  );
}

export function AddressForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(addAddress, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.ok) ref.current?.reset();
  }, [state]);
  const e = state.fields ?? {};
  return (
    <details className="mt-6 rounded-2xl border-2 border-dashed border-charcoal/40 p-4">
      <summary className="cursor-pointer font-bold">Add an address</summary>
      <form ref={ref} action={action} className="mt-4 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <F name="label" label="Label" placeholder="Home, Work…" error={e.label} />
          <F name="recipientName" label="Recipient name" autoComplete="name" required error={e.recipientName} />
        </div>
        <F name="phone" label="Mobile number" type="tel" autoComplete="tel-national" required error={e.phone} />
        <F name="line1" label="House, flat and street" autoComplete="address-line1" required error={e.line1} />
        <F name="line2" label="Area (optional)" autoComplete="address-line2" error={e.line2} />
        <F name="landmark" label="Landmark (optional)" error={e.landmark} />
        <div className="grid gap-4 sm:grid-cols-2">
          <F name="city" label="City" autoComplete="address-level2" defaultValue="Bengaluru" required error={e.city} />
          <F name="pincode" label="PIN code" inputMode="numeric" autoComplete="postal-code" maxLength={6} required error={e.pincode} />
        </div>
        <label className="flex items-center gap-2 font-semibold">
          <input type="checkbox" name="isDefault" className="h-5 w-5 accent-chilli" /> Make this my default
        </label>
        {state.error && <p className="field-error">{state.error}</p>}
        {state.ok && <p className="font-semibold text-leaf">Address saved.</p>}
        <button className="btn btn-turmeric" disabled={pending}>
          {pending ? "Saving…" : "Save address"}
        </button>
      </form>
    </details>
  );
}

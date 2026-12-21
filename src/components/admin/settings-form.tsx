"use client";

import { useActionState, type ReactNode } from "react";
import { saveSettings } from "@/app/admin/(panel)/settings/actions";
import { Result, SubmitButton } from "./form-bits";

/** Wraps server-rendered fields for one site_settings key. */
export function SettingsForm({ settingsKey, children, submitLabel = "Save" }: { settingsKey: string; children: ReactNode; submitLabel?: string }) {
  const [state, action] = useActionState(saveSettings, {});
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="key" value={settingsKey} />
      {children}
      {state.fields && Object.keys(state.fields).length > 0 && (
        <ul className="text-sm font-semibold text-red-700">
          {Object.entries(state.fields).map(([k, v]) => (
            <li key={k}>
              {k.replace(/_/g, " ")}: {v}
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center gap-3">
        <SubmitButton>{submitLabel}</SubmitButton>
        <Result state={state} />
      </div>
    </form>
  );
}

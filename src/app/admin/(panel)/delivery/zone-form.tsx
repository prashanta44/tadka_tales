"use client";

import { ActionForm, SubmitButton } from "@/components/admin/form-bits";
import { inputCls } from "@/components/admin/ui";
import { saveZone } from "./actions";

interface Zone {
  id: string;
  pincode: string;
  area_name: string;
  delivery_fee_paise: number | null;
  eta_minutes: number;
  is_active: boolean;
}

export function ZoneForm({ initial }: { initial?: Zone }) {
  return (
    <ActionForm action={saveZone} resetOnSuccess={!initial} className="flex flex-wrap items-end gap-2">
      {(state) => (
        <>
          {initial && <input type="hidden" name="id" value={initial.id} />}
          <label className="w-28 text-xs font-medium">
            PIN code
            <input name="pincode" required inputMode="numeric" maxLength={6} defaultValue={initial?.pincode} className={`${inputCls} mt-1`} />
          </label>
          <label className="min-w-40 flex-1 text-xs font-medium">
            Area
            <input name="area_name" required maxLength={80} defaultValue={initial?.area_name} className={`${inputCls} mt-1`} />
          </label>
          <label className="w-32 text-xs font-medium">
            Fee (₹)
            <input
              name="fee"
              inputMode="decimal"
              placeholder="Default"
              defaultValue={initial?.delivery_fee_paise == null ? "" : String(initial.delivery_fee_paise / 100)}
              className={`${inputCls} mt-1`}
            />
          </label>
          <label className="w-28 text-xs font-medium">
            ETA (min)
            <input name="eta_minutes" type="number" min={5} max={240} defaultValue={initial?.eta_minutes ?? 40} className={`${inputCls} mt-1`} />
          </label>
          <label className="flex items-center gap-1 pb-2 text-xs">
            <input type="checkbox" name="is_active" defaultChecked={initial?.is_active ?? true} className="h-4 w-4" /> Delivering
          </label>
          <SubmitButton variant={initial ? "secondary" : "primary"}>{initial ? "Save" : "Add zone"}</SubmitButton>
          {state.error && <span className="w-full text-xs font-semibold text-red-700">{Object.values(state.fields ?? {})[0] ?? state.error}</span>}
          {state.ok && !initial && <span className="text-xs font-semibold text-emerald-700">Added.</span>}
        </>
      )}
    </ActionForm>
  );
}

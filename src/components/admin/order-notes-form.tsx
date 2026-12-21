"use client";

import { saveOrderNotes } from "@/app/admin/(panel)/orders/actions";
import { ActionForm, Result, SubmitButton } from "./form-bits";
import { Field, inputCls } from "./ui";

export function OrderNotesForm({ orderId, notes, prep, eta }: { orderId: string; notes: string; prep: number; eta: number }) {
  return (
    <ActionForm action={saveOrderNotes} className="space-y-3">
      {(state) => (
        <>
          <input type="hidden" name="orderId" value={orderId} />
          <Field label="Internal notes (not shown to the customer)" htmlFor="internalNotes">
            <textarea id="internalNotes" name="internalNotes" defaultValue={notes} maxLength={2000} rows={3} className={inputCls} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Prep time (minutes)" htmlFor="prepMinutes">
              <input id="prepMinutes" name="prepMinutes" type="number" min={1} max={240} defaultValue={prep} className={inputCls} />
            </Field>
            <Field label="Customer ETA (minutes from order)" htmlFor="etaMinutes" hint="Shown on the tracking page">
              <input id="etaMinutes" name="etaMinutes" type="number" min={1} max={360} defaultValue={eta} className={inputCls} />
            </Field>
          </div>
          <div className="flex items-center gap-3">
            <SubmitButton>Save notes</SubmitButton>
            <Result state={state} />
          </div>
        </>
      )}
    </ActionForm>
  );
}

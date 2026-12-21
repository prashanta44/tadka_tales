import { requireStaffPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/data/site";
import { DAY_NAMES } from "@/lib/hours";
import { onlinePaymentMode } from "@/lib/payments/razorpay";
import { Field, PageHeader, Panel, inputCls } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/form-bits";
import { SettingsForm } from "@/components/admin/settings-form";
import { ZoneForm } from "./zone-form";
import { deleteZone } from "./actions";

export const metadata = { title: "Delivery & hours" };
const rupees = (p: number) => String(p / 100);

export default async function DeliveryPage() {
  await requireStaffPage("admin");
  const [s, db] = await Promise.all([getSettings(), createClient()]);
  const { data: zones } = await db.from("delivery_zones").select("*").order("pincode");
  const o = s.ordering;

  return (
    <>
      <PageHeader title="Delivery & hours" description="Where you deliver, what it costs, and when the kitchen takes orders." />
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Ordering">
          <SettingsForm settingsKey="ordering">
            <label className="flex items-start gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm">
              <input type="checkbox" name="temporarily_closed" defaultChecked={o.temporarily_closed} className="mt-0.5 h-4 w-4" />
              <span>
                <span className="font-semibold">Pause all orders now</span>
                <span className="block text-neutral-700">Use this when the kitchen is overloaded or closed unexpectedly.</span>
              </span>
            </label>
            <Field label="Message while paused" htmlFor="closed_message">
              <input id="closed_message" name="closed_message" maxLength={160} defaultValue={o.closed_message} placeholder="Back at 6 pm" className={inputCls} />
            </Field>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Delivery fee (₹)" htmlFor="delivery_fee" hint="Unless a zone sets its own">
                <input id="delivery_fee" name="delivery_fee" inputMode="decimal" defaultValue={rupees(o.delivery_fee_paise)} className={inputCls} />
              </Field>
              <Field label="Free delivery over (₹)" htmlFor="free_delivery_threshold" hint="0 turns it off">
                <input id="free_delivery_threshold" name="free_delivery_threshold" inputMode="decimal" defaultValue={rupees(o.free_delivery_threshold_paise)} className={inputCls} />
              </Field>
              <Field label="Minimum order (₹)" htmlFor="min_order">
                <input id="min_order" name="min_order" inputMode="decimal" defaultValue={rupees(o.min_order_paise)} className={inputCls} />
              </Field>
              <Field label="Tax (%)" htmlFor="tax_percent" hint="Check with your accountant">
                <input id="tax_percent" name="tax_percent" type="number" step="0.01" min={0} max={28} defaultValue={o.tax_percent} className={inputCls} />
              </Field>
              <Field label="Base delivery time (min)" htmlFor="base_eta_minutes">
                <input id="base_eta_minutes" name="base_eta_minutes" type="number" min={5} max={240} defaultValue={o.base_eta_minutes} className={inputCls} />
              </Field>
            </div>
            <fieldset className="space-y-1 text-sm">
              <legend className="mb-1 font-medium">Options at checkout</legend>
              <label className="flex items-center gap-2">
                <input type="checkbox" name="pickup_enabled" defaultChecked={o.pickup_enabled} className="h-4 w-4" /> Pickup from the kitchen
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" name="cod_enabled" defaultChecked={o.cod_enabled} className="h-4 w-4" /> Cash on delivery
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" name="online_enabled" defaultChecked={o.online_enabled} className="h-4 w-4" /> Online payment (Razorpay)
                {onlinePaymentMode() === "demo" && <span className="text-xs text-amber-800">Demo checkout: customers see a simulated payment and no money moves. Add Razorpay keys to take real payments.</span>}
                {onlinePaymentMode() === "off" && <span className="text-xs text-amber-800">Not configured yet: add Razorpay keys to the environment.</span>}
              </label>
            </fieldset>
          </SettingsForm>
        </Panel>

        <Panel title="Opening hours (India time)">
          <SettingsForm settingsKey="hours" submitLabel="Save hours">
            <div className="space-y-2">
              {s.hours.days
                .slice()
                .sort((a, b) => ((a.day + 6) % 7) - ((b.day + 6) % 7))
                .map((d) => (
                  <div key={d.day} className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="w-24 font-medium">{DAY_NAMES[d.day]}</span>
                    <input type="time" name={`open_${d.day}`} defaultValue={d.open} aria-label={`${DAY_NAMES[d.day]} opens`} className={`${inputCls} w-32`} />
                    <span>to</span>
                    <input type="time" name={`close_${d.day}`} defaultValue={d.close} aria-label={`${DAY_NAMES[d.day]} closes`} className={`${inputCls} w-32`} />
                    <label className="flex items-center gap-1">
                      <input type="checkbox" name={`closed_${d.day}`} defaultChecked={d.closed} className="h-4 w-4" /> Closed
                    </label>
                  </div>
                ))}
            </div>
            <p className="text-xs text-neutral-500">A closing time earlier than the opening time means the kitchen closes after midnight.</p>
          </SettingsForm>
        </Panel>

        <Panel title="Delivery zones" className="xl:col-span-2">
          <p className="mb-3 text-sm text-neutral-600">Customers can only order delivery to these PIN codes. Leave the fee blank to use the default.</p>
          <div className="space-y-2">
            {(zones ?? []).map((z) => (
              <div key={z.id} className="flex items-end gap-2 border-b border-neutral-100 pb-2">
                <div className="flex-1">
                  <ZoneForm initial={z} />
                </div>
                <ConfirmButton action={deleteZone} fields={{ id: z.id }} label="Remove" confirm={`Stop delivering to ${z.pincode}?`} />
              </div>
            ))}
            <div className="pt-2">
              <ZoneForm />
            </div>
          </div>
        </Panel>
      </div>
    </>
  );
}

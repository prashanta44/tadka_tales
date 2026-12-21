import { requireStaffPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { getSettings } from "@/lib/data/site";
import { Field, PageHeader, Panel, inputCls } from "@/components/admin/ui";
import { SettingsForm } from "@/components/admin/settings-form";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireStaffPage("admin");
  const s = await getSettings();
  const db = await createClient();
  // Security settings are readable by admins only (RLS).
  const { data: security } = await db.from("site_settings").select("value").eq("key", "security").maybeSingle();
  const { data: media } = await db.from("media_assets").select("url, alt").in("kind", ["logo", "banner", "general"]).order("created_at", { ascending: false }).limit(100);
  const imageSelect = (name: string, value: string | null | undefined) => (
    <select id={name} name={name} defaultValue={value ?? ""} className={inputCls}>
      <option value="">None</option>
      {value && !(media ?? []).some((m) => m.url === value) && <option value={value}>Current image</option>}
      {(media ?? []).map((m) => (
        <option key={m.url} value={m.url}>
          {m.alt || m.url.split("/").pop()}
        </option>
      ))}
    </select>
  );

  return (
    <>
      <PageHeader title="Settings" description="Brand, contact details, search listing and social links. Delivery fees and opening hours are under Delivery & hours." />
      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Brand">
          <SettingsForm settingsKey="brand">
            <Field label="Restaurant name" htmlFor="name">
              <input id="name" name="name" required maxLength={40} defaultValue={s.brand.name} className={inputCls} />
            </Field>
            <Field label="Tagline" htmlFor="tagline">
              <input id="tagline" name="tagline" maxLength={80} defaultValue={s.brand.tagline} className={inputCls} />
            </Field>
            <Field label="Logo" htmlFor="logo_url" hint="Upload images in the media library first">
              {imageSelect("logo_url", s.brand.logo_url)}
            </Field>
            <Field label="Favicon" htmlFor="favicon_url">
              {imageSelect("favicon_url", s.brand.favicon_url)}
            </Field>
          </SettingsForm>
        </Panel>

        <Panel title="Contact details">
          <SettingsForm settingsKey="contact">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Phone" htmlFor="phone">
                <input id="phone" name="phone" maxLength={30} defaultValue={s.contact.phone} className={inputCls} />
              </Field>
              <Field label="WhatsApp" htmlFor="whatsapp">
                <input id="whatsapp" name="whatsapp" maxLength={30} defaultValue={s.contact.whatsapp} className={inputCls} />
              </Field>
            </div>
            <Field label="Email" htmlFor="email">
              <input id="email" name="email" type="email" defaultValue={s.contact.email} className={inputCls} />
            </Field>
            <Field label="Address" htmlFor="address">
              <textarea id="address" name="address" rows={2} maxLength={240} defaultValue={s.contact.address} className={inputCls} />
            </Field>
            <Field label="Map link" htmlFor="map_url" hint="An https:// link to your location">
              <input id="map_url" name="map_url" defaultValue={s.contact.map_url} className={inputCls} />
            </Field>
          </SettingsForm>
        </Panel>

        <Panel title="Search and sharing">
          <SettingsForm settingsKey="seo">
            <Field label="Page title" htmlFor="title" hint="Up to 70 characters">
              <input id="title" name="title" required maxLength={70} defaultValue={s.seo.title} className={inputCls} />
            </Field>
            <Field label="Description" htmlFor="description" hint="Up to 170 characters, shown in search results">
              <textarea id="description" name="description" rows={2} maxLength={170} defaultValue={s.seo.description} className={inputCls} />
            </Field>
            <Field label="Sharing image" htmlFor="og_image_url">
              {imageSelect("og_image_url", s.seo.og_image_url)}
            </Field>
          </SettingsForm>
        </Panel>

        <Panel title="Social links">
          <SettingsForm settingsKey="social">
            {(["instagram", "facebook", "x", "youtube"] as const).map((k) => (
              <Field key={k} label={k === "x" ? "X" : k[0].toUpperCase() + k.slice(1)} htmlFor={k} hint="Full https:// link, or leave blank">
                <input id={k} name={k} type="url" defaultValue={s.social[k]} className={inputCls} />
              </Field>
            ))}
          </SettingsForm>
        </Panel>

        <Panel title="Admin security">
          {user.role === "owner" ? (
            <SettingsForm settingsKey="security">
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" name="require_admin_mfa" defaultChecked={Boolean((security?.value as { require_admin_mfa?: boolean } | null)?.require_admin_mfa)} className="mt-0.5 h-4 w-4" />
                <span>
                  Require two-step verification for every staff and admin account.
                  <span className="block text-neutral-600">Staff who haven&apos;t set up an authenticator app will be asked to on their next sign-in. The database enforces this as well.</span>
                </span>
              </label>
            </SettingsForm>
          ) : (
            <p className="text-sm text-neutral-600">
              Two-step verification is {(security?.value as { require_admin_mfa?: boolean } | null)?.require_admin_mfa ? "required" : "optional"} for staff. Only the owner can change this.
            </p>
          )}
          <p className="mt-4 text-sm text-neutral-600">
            Staff accounts and roles are created by the owner with the provisioning script (see README). There is no sign-up page for admin accounts.
          </p>
        </Panel>
      </div>
    </>
  );
}

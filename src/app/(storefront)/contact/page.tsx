import type { Metadata } from "next";
import { getBlock, getSettings } from "@/lib/data/site";
import { PageHero } from "@/components/storefront/page-hero";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = { title: "Contact us", alternates: { canonical: "/contact" } };

export default async function ContactPage() {
  const [block, settings] = await Promise.all([getBlock("contact.main"), getSettings()]);
  const { contact } = settings;
  return (
    <>
      <PageHero title={block?.data.title ?? "Contact us"} intro={block?.data.body} />
      <div className="mx-auto grid max-w-[1440px] gap-12 px-4 py-14 md:grid-cols-12 md:px-8 md:py-20">
        <div className="md:col-span-7">
          <ContactForm />
        </div>
        <aside className="md:col-span-4 md:col-start-9">
          <dl className="space-y-6">
            {contact.phone && (
              <div>
                <dt className="font-display text-xl font-bold">Call the kitchen</dt>
                <dd className="mt-1 text-lg">
                  <a href={`tel:${contact.phone.replace(/\s/g, "")}`} className="underline underline-offset-4">
                    {contact.phone}
                  </a>
                </dd>
              </div>
            )}
            {contact.whatsapp && (
              <div>
                <dt className="font-display text-xl font-bold">WhatsApp</dt>
                <dd className="mt-1 text-lg">{contact.whatsapp}</dd>
              </div>
            )}
            {contact.email && (
              <div>
                <dt className="font-display text-xl font-bold">Email</dt>
                <dd className="mt-1 text-lg">
                  <a href={`mailto:${contact.email}`} className="underline underline-offset-4">
                    {contact.email}
                  </a>
                </dd>
              </div>
            )}
            {contact.address && (
              <div>
                <dt className="font-display text-xl font-bold">Find us</dt>
                <dd className="mt-1">{contact.address}</dd>
                {contact.map_url && (
                  <dd className="mt-1">
                    <a href={contact.map_url} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">
                      Open in maps
                    </a>
                  </dd>
                )}
              </div>
            )}
          </dl>
        </aside>
      </div>
    </>
  );
}

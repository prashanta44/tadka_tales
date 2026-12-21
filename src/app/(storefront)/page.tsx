import { HomeSections } from "@/components/storefront/home/home-sections";
import { getBlocks, getSettings } from "@/lib/data/site";
import { publicEnv } from "@/lib/public-env";

export default async function HomePage() {
  const [blocks, settings] = await Promise.all([getBlocks("home"), getSettings()]);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: settings.brand.name,
    slogan: settings.brand.tagline,
    url: publicEnv.siteUrl,
    servesCuisine: ["North Indian", "South Indian"],
    telephone: settings.contact.phone || undefined,
    address: settings.contact.address || undefined,
    hasMenu: `${publicEnv.siteUrl}/menu`,
    acceptsReservations: false,
  };
  return (
    <>
      <script
        type="application/ld+json"
        // JSON-LD is data, not executable; "<" is escaped so content can't close the tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <HomeSections blocks={blocks} />
    </>
  );
}

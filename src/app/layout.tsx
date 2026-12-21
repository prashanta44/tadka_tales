import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Fraunces } from "next/font/google";
import { getSettings, DEFAULT_SETTINGS } from "@/lib/data/site";
import { publicEnv } from "@/lib/public-env";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
  axes: ["wdth", "opsz"],
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  axes: ["SOFT", "opsz"],
  style: ["normal", "italic"],
  display: "swap",
});

// Every page reads live data (menu availability, CMS content, kitchen hours, session), and the
// CSP nonce is per request, so nothing is prerendered at build time.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings().catch(() => DEFAULT_SETTINGS);
  const { seo, brand } = settings;
  return {
    metadataBase: new URL(publicEnv.siteUrl),
    title: { default: seo.title, template: `%s · ${brand.name}` },
    description: seo.description,
    openGraph: {
      type: "website",
      siteName: brand.name,
      title: seo.title,
      description: seo.description,
      locale: "en_IN",
      images: seo.og_image_url ? [seo.og_image_url] : undefined,
    },
    icons: brand.favicon_url ? { icon: brand.favicon_url } : undefined,
  };
}

export const viewport: Viewport = {
  themeColor: "#C93425",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // The storefront adds a `motion` class before paint; suppress the expected attribute mismatch.
    <html lang="en-IN" className={`${bricolage.variable} ${fraunces.variable}`} suppressHydrationWarning>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}

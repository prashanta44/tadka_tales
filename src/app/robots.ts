import type { MetadataRoute } from "next";
import { publicEnv } from "@/lib/public-env";

// Robots rules keep private pages out of search results. They are not access control:
// admin, account and order pages are protected on the server and in the database.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/checkout", "/orders", "/api", "/auth"] }],
    sitemap: `${publicEnv.siteUrl}/sitemap.xml`,
  };
}

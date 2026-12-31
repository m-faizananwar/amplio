import type { MetadataRoute } from "next";
import { SITE_URL } from "@/config/site";

/** Search engines read the open pages. A workspace has nothing for them. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: ["/api/", "/brand/", "/creator/", "/onboarding", "/r/"] }, sitemap: `${SITE_URL}/sitemap.xml` };
}

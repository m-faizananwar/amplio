import type { MetadataRoute } from "next";
import { SITE_URL } from "@/config/site";

// The public routes that exist. /benchmarks, /case-study, /about,
// /for-agencies and /book-a-call were removed with the claims they carried.
const ROUTES = ["", "/for-creators", "/pricing", "/faq", "/login", "/register", "/privacy", "/terms"];

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((route) => ({ url: `${SITE_URL}${route}`, lastModified: new Date() }));
}

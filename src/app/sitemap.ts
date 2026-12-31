import type { MetadataRoute } from "next";
import { SITE_URL } from "@/config/site";

// The pages worth finding. Sign-in is not one, and no date is better than a made-up one.
const ROUTES = ["", "/how-it-works", "/for-brands", "/for-creators", "/pricing", "/faq", "/privacy", "/terms"];

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((route) => ({ url: `${SITE_URL}${route}` }));
}

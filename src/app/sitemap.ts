import type { MetadataRoute } from "next";
import { SITE_URL } from "@/config/site";

// The public routes that exist.
const ROUTES = ["", "/how-it-works", "/for-brands", "/for-creators", "/pricing", "/faq", "/login", "/register", "/privacy", "/terms"];

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map((route) => ({ url: `${SITE_URL}${route}`, lastModified: new Date() }));
}

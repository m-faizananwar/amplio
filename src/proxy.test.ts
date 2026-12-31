import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { PUBLIC_PAGES_ORIGIN } from "@/config/public-pages";
import { FORMER_HOST, SITE_URL } from "@/config/site";
import { proxy } from "./proxy";

const target = (path: string, headers: Record<string, string> = {}) =>
  proxy(new NextRequest(`https://site.test${path}`, { headers })).headers.get("x-middleware-rewrite");

const former = (path: string, headers: Record<string, string> = {}, method = "GET") =>
  proxy(new NextRequest(`https://${FORMER_HOST}${path}`, { method, headers: { host: FORMER_HOST, ...headers } })).headers.get("location");

describe("proxy", () => {
  it("sends visitors of the former address to the same page here", () => {
    expect(former("/pricing")).toBe(`${SITE_URL}/pricing`);
    expect(former("/reset-password/abc?next=%2Fbrand")).toBe(`${SITE_URL}/reset-password/abc?next=%2Fbrand`);
  });

  it("never sends anybody in a circle, and leaves forms alone", () => {
    expect(former("/pricing", { "cf-connecting-ip": "203.0.113.7" })).toBeNull();
    expect(former("/login", {}, "POST")).toBeNull();
    expect(target("/pricing", { host: "amplio.m-faizananwar.com" })).toContain("/en/pricing");
  });

  it("shows the public pages in the visitor's language", () => {
    expect(target("/", { "accept-language": "en" })).toBe(`${PUBLIC_PAGES_ORIGIN}/en/home`);
    expect(target("/pricing", { cookie: "NEXT_LOCALE=fr" })).toBe(`${PUBLIC_PAGES_ORIGIN}/fr/pricing`);
  });

  it("keeps sign-in and sign-up on this site", () => {
    expect(target("/login", { "accept-language": "en" })).toBe("https://site.test/en/login");
    expect(target("/register/brand", { "accept-language": "en" })).toBe("https://site.test/en/register/brand");
  });
});

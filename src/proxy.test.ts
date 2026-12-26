import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { PUBLIC_PAGES_ORIGIN } from "@/config/public-pages";
import { proxy } from "./proxy";

const target = (path: string, headers: Record<string, string> = {}) =>
  proxy(new NextRequest(`https://site.test${path}`, { headers })).headers.get("x-middleware-rewrite");

describe("proxy", () => {
  it("shows the public pages in the visitor's language", () => {
    expect(target("/", { "accept-language": "en" })).toBe(`${PUBLIC_PAGES_ORIGIN}/en/home`);
    expect(target("/pricing", { cookie: "NEXT_LOCALE=fr" })).toBe(`${PUBLIC_PAGES_ORIGIN}/fr/pricing`);
  });

  it("keeps sign-in and sign-up on this site", () => {
    expect(target("/login", { "accept-language": "en" })).toBe("https://site.test/en/login");
    expect(target("/register/brand", { "accept-language": "en" })).toBe("https://site.test/en/register/brand");
  });
});

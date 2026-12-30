import { describe, expect, it } from "vitest";
import { isCloudflare, visitorOrigin } from "./visitor-origin";

const VISITOR = "203.0.113.7";

describe("visitorOrigin", () => {
  it("reads the visitor's own address behind Cloudflare", () => {
    const headers = new Headers({ "x-forwarded-for": "172.70.1.2", "x-vercel-ip-country": "US", "cf-connecting-ip": VISITOR, "cf-ipcountry": "PK" });
    expect(visitorOrigin(headers)).toEqual({ ip: VISITOR, country: "PK" });
  });

  it("does not believe the Cloudflare headers from anybody else", () => {
    const headers = new Headers({ "x-forwarded-for": "198.51.100.9", "x-vercel-ip-country": "DE", "cf-connecting-ip": VISITOR, "cf-ipcountry": "PK" });
    expect(visitorOrigin(headers)).toEqual({ ip: "198.51.100.9", country: "DE" });
  });

  it("works without Cloudflare, and without an address", () => {
    expect(visitorOrigin(new Headers({ "x-forwarded-for": `${VISITOR}, 10.0.0.1`, "x-vercel-ip-country": "FR" }))).toEqual({ ip: VISITOR, country: "FR" });
    expect(visitorOrigin(new Headers())).toEqual({ ip: null, country: null });
  });

  it("leaves the country out when Cloudflare does not know it", () => {
    expect(visitorOrigin(new Headers({ "x-forwarded-for": "104.16.0.1", "cf-connecting-ip": VISITOR, "cf-ipcountry": "XX" })).country).toBeNull();
  });
});

describe("isCloudflare", () => {
  it("knows where the ranges begin and end", () => {
    expect(["104.16.0.0", "104.27.255.255", "172.64.0.0", "172.71.255.255"].every(isCloudflare)).toBe(true);
    expect(["104.15.255.255", "104.28.0.0", "172.72.0.0", "2606:4700::1", "104.16.0", ""].some(isCloudflare)).toBe(false);
  });
});

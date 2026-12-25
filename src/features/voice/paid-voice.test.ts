import { beforeEach, describe, expect, it, vi } from "vitest";
import { PAID_VOICE, voiceProvider } from "@/lib/voice-provider";

vi.mock("server-only", () => ({}));
vi.mock("next-intl/server", () => ({ getLocale: async () => "en" }));
vi.mock("@/features/agent/server/flag", () => ({ agentEnabled: () => true }));
vi.mock("@/features/agent/server/memory", () => ({ openThread: async () => ({ threadId: "t1" }) }));
const createHeadlessSession = vi.fn(async () => "token");
vi.mock("@/features/auth/server/session", () => ({ getViewer: async () => ({ userId: "u1" }), createHeadlessSession }));

const KEYS = { NEXT_PUBLIC_VAPI_PUBLIC_KEY: "public", VAPI_PRIVATE_KEY: "private" };
const outside = vi.fn(async () => new Response("[]"));

describe("paid voice calls", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("fetch", outside);
    Object.entries(KEYS).forEach(([name, value]) => vi.stubEnv(name, value));
  });

  it("are off, even with both keys set", () => {
    expect(PAID_VOICE).toBe(false);
    expect(voiceProvider(KEYS)).toBe("web-speech");
  });

  it("come back with the switch, and only with both keys", () => {
    expect(voiceProvider(KEYS, true)).toBe("vapi");
    expect(voiceProvider({ ...KEYS, VAPI_PRIVATE_KEY: undefined }, true)).toBe("web-speech");
  });

  it("can't be started through the session route: no key, no token, no request to the call service", async () => {
    const { GET } = await import("@/app/api/voice/session/route");
    const res = await GET(new Request("https://x.test/api/voice/session?agent=1"));
    expect(await res.json()).toEqual({ provider: "web-speech" });
    expect(outside).not.toHaveBeenCalled();
    expect(createHeadlessSession).not.toHaveBeenCalled();
  });
});

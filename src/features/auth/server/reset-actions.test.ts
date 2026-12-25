import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ canSend: false, found: true, sent: [] as string[], later: [] as Array<() => unknown> }));

vi.mock("next-intl/server", () => ({ getTranslations: async () => (key: string) => key }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ host: "evil.example" }) }));
vi.mock("next/server", () => ({ after: (work: () => unknown) => state.later.push(work) }));
vi.mock("@/db", () => ({
  isDbConfigured: () => true,
  getDb: () => ({ select: () => ({ from: () => ({ where: async () => (state.found ? [{ id: "u1" }] : []) }) }) }),
}));
vi.mock("./session", () => ({ createSession: vi.fn() }));
vi.mock("./password", () => ({ hashPassword: vi.fn() }));
vi.mock("./reset-tokens", () => ({ issueResetToken: async () => "raw-token", lookupResetToken: vi.fn(), consumeResetToken: vi.fn() }));
vi.mock("./reset-email", () => ({ canSendEmail: () => state.canSend, sendResetEmail: async (_to: string, url: string) => state.sent.push(url) }));

const ask = async (email: string) => {
  const { requestPasswordReset } = await import("./reset-actions");
  const result = await requestPasswordReset({ email });
  for (const work of state.later.splice(0)) await work();
  return result;
};

describe("requestPasswordReset", () => {
  beforeEach(() => Object.assign(state, { canSend: false, found: true, sent: [], later: [] }));
  afterEach(() => vi.unstubAllEnvs());

  it("never gives the link to the page outside local development", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.resetModules();
    expect(await ask("owner@company.com")).toEqual({ ok: true, data: { state: "noEmail" } });
    state.canSend = true;
    expect(await ask("owner@company.com")).toEqual({ ok: true, data: { state: "sent" } });
    expect(JSON.stringify(state.sent)).toContain("raw-token");
    expect(JSON.stringify(state.sent)).not.toContain("evil.example");
  });

  it("answers the same whether or not the account exists", async () => {
    state.canSend = true;
    const known = await ask("owner@company.com");
    state.found = false;
    expect(await ask("nobody@company.com")).toEqual(known);
    expect(state.sent).toHaveLength(1);
  });

  it("never sends a link for a shared demo account", async () => {
    state.canSend = true;
    await ask("brand@demo.amplio");
    expect(state.sent).toEqual([]);
  });
});

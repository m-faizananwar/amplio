import { voiceProvider, type VoiceProviderName } from "./voice-provider";

// What /api/health shows to anyone: categories and presence only. Env var
// names, provider error text and probe details stay in the server log.
export type PublicHealthInput = {
  db: { ok: boolean; reason?: string };
  ai: { provider: string };
  env: Record<string, string | undefined>;
};

export type PublicHealth = { ok: boolean; db: string; ai: string; voice: VoiceProviderName; email: "resend" | "on-screen"; commit: string };

export function publicHealth({ db, ai, env }: PublicHealthInput): PublicHealth {
  return {
    ok: db.ok,
    db: db.ok ? "ok" : (db.reason ?? "unreachable"),
    // the provider that actually answered a probe (cached 10 min)
    ai: ai.provider,
    voice: voiceProvider(env),
    email: env.RESEND_API_KEY ? "resend" : "on-screen",
    commit: env.VERCEL_GIT_COMMIT_SHA ?? env.GITHUB_SHA ?? "local",
  };
}

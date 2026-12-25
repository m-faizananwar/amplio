"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { after } from "next/server";
import { SITE_URL } from "@/config/site";
import { getDb, isDbConfigured } from "@/db";
import { sessions, users } from "@/db/schema";
import { isDemoEmail, ROLE_HOME } from "../constants";
import { type ActionResult, type ForgotPasswordInput, type ResetPasswordInput, forgotPasswordSchema, resetPasswordSchema } from "../schemas";
import { hashPassword } from "./password";
import { canSendEmail, sendResetEmail } from "./reset-email";
import { consumeResetToken, issueResetToken, lookupResetToken } from "./reset-tokens";
import { createSession } from "./session";

const NOT_CONFIGURED = "The database is not configured on this deployment, so password reset is unavailable.";

// Same zod/ActionResult pattern as register and login. Like them it runs
// without a session (so no csrf token exists yet); the token itself is the
// proof of possession.

// sent: the same words whether or not the account exists.
// noEmail: this deployment cannot send email, so there is no way to prove who asks.
export type ResetRequest = { state: "sent" | "noEmail"; /** Only ever set on a developer's own machine. */ devLink?: string };

const isDev = process.env.NODE_ENV === "development";

// The link proves that the reader owns the inbox, so it only ever travels by
// email. It is never returned to the page: whoever typed the address could
// use it. The answer does not reveal whether an account exists, and the work
// happens after the reply so that the time it takes does not either.
export async function requestPasswordReset(input: ForgotPasswordInput): Promise<ActionResult<ResetRequest>> {
  if (!isDbConfigured()) return { ok: false, error: NOT_CONFIGURED };
  const parsed = forgotPasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const { email } = parsed.data;
  if (canSendEmail()) {
    after(() => sendLink(email));
    return { ok: true, data: { state: "sent" } };
  }
  if (!isDev) return { ok: true, data: { state: "noEmail" } };
  return { ok: true, data: { state: "noEmail", devLink: (await linkFor(email)) ?? undefined } };
}

async function sendLink(email: string) {
  try {
    const url = await linkFor(email);
    if (url) await sendResetEmail(email, url);
  } catch (error) {
    console.error("[auth] password reset request failed", { error });
  }
}

/** Null when no account matches, or for the shared demo accounts, which nobody may lock. */
async function linkFor(email: string): Promise<string | null> {
  if (isDemoEmail(email)) return null;
  const [user] = await getDb().select({ id: users.id }).from(users).where(eq(users.email, email));
  if (!user) return null;
  // the configured address, not the request's Host header, which the sender controls
  const origin = isDev ? `http://${(await headers()).get("host")}` : SITE_URL;
  return `${origin}/reset-password/${await issueResetToken(user.id)}`;
}

// Validates the token, sets the password, invalidates the token and every
// other session, signs the user in and sends them to their shell.
export async function resetPassword(input: ResetPasswordInput): Promise<ActionResult<{ redirectTo: string }>> {
  if (!isDbConfigured()) return { ok: false, error: NOT_CONFIGURED };
  const parsed = resetPasswordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input" };
  const token = await lookupResetToken(parsed.data.token);
  if (token.state !== "valid" || !token.userId || !token.id) return { ok: false, error: "This reset link is no longer valid. Request a new one." };
  try {
    if (!(await consumeResetToken(token.id))) return { ok: false, error: "This reset link was already used. Request a new one." };
    const db = getDb();
    const [user] = await db
      .update(users)
      .set({ passwordHash: await hashPassword(parsed.data.password) })
      .where(eq(users.id, token.userId))
      .returning({ role: users.role });
    if (!user) return { ok: false, error: "This account no longer exists." };
    await db.delete(sessions).where(eq(sessions.userId, token.userId));
    await createSession(token.userId);
    return { ok: true, data: { redirectTo: ROLE_HOME[user.role] } };
  } catch (error) {
    console.error("[auth] password reset failed", { error });
    return { ok: false, error: "We couldn't reset the password. Try again." };
  }
}

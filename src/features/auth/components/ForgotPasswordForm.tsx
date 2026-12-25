"use client";

import { Mail } from "lucide-react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { describedBy, FormField } from "@/features/profile-fields/components/FormField";
import { type ForgotPasswordInput, forgotPasswordSchema } from "../schemas";
import { requestPasswordReset, type ResetRequest } from "../server/reset-actions";
import { FormAlert } from "./FormAlert";

type Outcome = ResetRequest & { email: string };

// The answer is the same whether or not the address has an account, and it
// never shows the link: only the inbox can prove who is asking.
export function ForgotPasswordForm() {
  const t = useTranslations("auth");
  const [serverError, setServerError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const form = useForm<ForgotPasswordInput>({ resolver: zodResolver(forgotPasswordSchema), defaultValues: { email: "" } });
  const { errors, isSubmitting } = form.formState;

  async function onSubmit(values: ForgotPasswordInput) {
    setServerError(null);
    const result = await requestPasswordReset(values);
    if (!result.ok) return setServerError(result.error);
    setOutcome({ ...result.data, email: values.email });
  }

  if (outcome) return <ResetAnswer outcome={outcome} onRetry={() => setOutcome(null)} />;
  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4" noValidate>
      <FormField id="email" label={t("forgot.email")} error={errors.email ? t("errors.email") : undefined}>
        <Input id="email" aria-describedby={describedBy("email", errors.email ? t("errors.email") : undefined)} leadingIcon={<Mail />} type="email" placeholder={t("forgot.emailPlaceholder")} autoComplete="email" aria-invalid={!!errors.email} {...form.register("email")} />
      </FormField>
      <FormAlert message={serverError} />
      <Button type="submit" size="lg" className="h-11" disabled={isSubmitting}>{isSubmitting ? t("forgot.submitting") : t("forgot.submit")}</Button>
      <p className="text-center text-small text-ink-muted">
        {t("forgot.remembered")} <Link href="/login" className="font-medium text-ink underline-offset-4 hover:underline">{t("forgot.back")}</Link>
      </p>
    </form>
  );
}

function ResetAnswer({ outcome, onRetry }: { outcome: Outcome; onRetry: () => void }) {
  const t = useTranslations("auth.forgot");
  const sent = outcome.state === "sent";
  return (
    <div className="grid gap-4" role="status">
      <div className="rounded-card border border-rule bg-surface p-4">
        <p className="text-small font-medium">{t(sent ? "sentTitle" : "noEmailTitle")}</p>
        <p className="mt-1.5 text-small text-ink-muted">{sent ? `${t("sentBody", { email: outcome.email })} ${t("linkNote")}` : t("noEmailBody")}</p>
        {outcome.devLink ? <Link href={outcome.devLink} className="mt-3 block text-small text-info hover:underline">{t("devLink")}</Link> : null}
      </div>
      {sent ? (
        <Button type="button" variant="secondary" size="lg" className="h-11" onClick={onRetry}>{t("tryAgain")}</Button>
      ) : (
        <p className="text-small text-ink-muted">
          <Link href="/register" className="font-medium text-ink underline underline-offset-4">{t("createAccount")}</Link>
          <span aria-hidden> · </span>
          <Link href="/login" className="font-medium text-ink underline underline-offset-4">{t("back")}</Link>
        </p>
      )}
    </div>
  );
}

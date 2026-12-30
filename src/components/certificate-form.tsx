"use client";

import { useLocale, useTranslations } from "next-intl";
import { useActionState } from "react";
import { issueCertificate } from "@/server/actions/account";
import { SubmitButton } from "./submit-button";

export function CertificateForm({ gameId }: { gameId: string }) {
  const t = useTranslations("Certificate");
  const locale = useLocale();
  const [state, action] = useActionState(issueCertificate, {});

  return (
    <section className="border-success mt-8 rounded-lg border-2 p-5">
      <h2 className="text-lg font-semibold">{t("earned")}</h2>
      <p className="text-muted-foreground mt-1 text-sm">{t("keepsBest")}</p>
      <form action={action} className="mt-4 space-y-3">
        <input type="hidden" name="gameId" value={gameId} />
        <input type="hidden" name="locale" value={locale} />
        <label htmlFor="displayName" className="block font-medium">
          {t("nameLabel")}
        </label>
        <input
          id="displayName"
          name="displayName"
          required
          minLength={2}
          maxLength={60}
          autoComplete="name"
          aria-describedby="public-warning"
          className="min-h-11 w-full rounded-md border px-3"
        />
        <p id="public-warning" className="text-sm">
          {t("publicWarning")}
        </p>
        {state.error && (
          <p role="alert" className="text-danger text-sm">
            {t(state.error)}
          </p>
        )}
        <SubmitButton>{t("issue")}</SubmitButton>
      </form>
    </section>
  );
}

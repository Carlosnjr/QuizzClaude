"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { updateNickname } from "@/server/actions/account";
import { SubmitButton } from "./submit-button";

export function NicknameForm({ current }: { current: string | null }) {
  const t = useTranslations("Profile");
  const [state, action] = useActionState(updateNickname, {});

  return (
    <form action={action} className="mt-4 max-w-sm space-y-3">
      <label htmlFor="nickname" className="block font-medium">
        {t("nickname")}
      </label>
      <input
        id="nickname"
        name="nickname"
        key={current}
        defaultValue={current ?? ""}
        required
        minLength={3}
        maxLength={20}
        autoComplete="nickname"
        aria-describedby="nickname-rules"
        aria-invalid={state.error ? true : undefined}
        className="min-h-11 w-full rounded-md border px-3"
      />
      <p id="nickname-rules" className="text-muted-foreground text-sm">
        {t("nicknameRules")} {t("nicknameNote")}
      </p>
      {state.error && (
        <p role="alert" className="text-danger text-sm">
          {t(state.error)}
        </p>
      )}
      {state.saved && (
        <p role="status" className="text-success text-sm">
          {t("saved")}
        </p>
      )}
      <SubmitButton>{t("save")}</SubmitButton>
    </form>
  );
}

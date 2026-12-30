"use client";

import { useTranslations } from "next-intl";
import { useId, useState } from "react";
import { reportQuestion } from "@/server/actions/game";
import { SubmitButton } from "./submit-button";

export function ReportForm({
  gameId,
  questionId,
  reported = false,
}: {
  gameId: string;
  questionId: string;
  reported?: boolean;
}) {
  const t = useTranslations("Report");
  const id = useId();
  const [state, setState] = useState<"idle" | "sent" | "failed">(reported ? "sent" : "idle");

  if (state === "sent") {
    return (
      <p role="status" className="text-muted-foreground text-sm">
        {t("sent")}
      </p>
    );
  }

  return (
    <details className="text-sm">
      <summary className="text-muted-foreground w-fit cursor-pointer py-2 underline underline-offset-4">
        {t("open")}
      </summary>
      <form
        className="mt-2 space-y-3"
        action={async (form) => {
          const message = String(form.get("message"));
          const ok = await reportQuestion({ gameId, questionId, message }).catch(() => false);
          setState(ok ? "sent" : "failed");
        }}
      >
        <label htmlFor={id} className="block font-medium">
          {t("label")}
        </label>
        <textarea id={id} name="message" required maxLength={500} rows={3} className="w-full rounded-md border p-2" />
        {state === "failed" && (
          <p role="alert" className="text-danger">
            {t("failed")}
          </p>
        )}
        <SubmitButton variant="outline">{t("submit")}</SubmitButton>
      </form>
    </details>
  );
}

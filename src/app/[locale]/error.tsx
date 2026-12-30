"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("Error");

  useEffect(() => {
    console.error(error);
  }, [error]);

  // Não exibe error.message, que pode conter detalhes internos.
  return (
    <div role="alert">
      <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="text-muted-foreground mt-3">{t("description")}</p>
      <button
        type="button"
        onClick={() => retry()}
        className="bg-primary text-primary-foreground mt-6 cursor-pointer rounded-md px-4 py-2 font-medium"
      >
        {t("retry")}
      </button>
    </div>
  );
}

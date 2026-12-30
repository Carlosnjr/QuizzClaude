import { useLocale, useTranslations } from "next-intl";
import { startGame } from "@/server/actions/game";
import { SubmitButton } from "./submit-button";

/** Trocar de partida abandona a atual, por isso pede confirmação (RN07). */
export function RestartGame() {
  const t = useTranslations("Play");
  return (
    <details className="mt-12 border-t pt-4 text-sm">
      <summary className="text-muted-foreground w-fit cursor-pointer py-2 underline underline-offset-4">
        {t("restart")}
      </summary>
      <form action={startGame.bind(null, useLocale(), true)} className="mt-2 space-y-3">
        <p>{t("restartWarning")}</p>
        <SubmitButton variant="danger">{t("restartConfirm")}</SubmitButton>
      </form>
    </details>
  );
}

import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { GameBoard } from "@/components/game-board";
import { RestartGame } from "@/components/restart-game";
import { StartButton } from "@/components/start-button";
import { getDb } from "@/server/db/client";
import { getCurrentGame } from "@/server/games";
import { getOwner } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Play"))("title") };
}

export default async function PlayPage({ searchParams }: PageProps<"/[locale]/play">) {
  const [t, locale, owner, { error }] = await Promise.all([
    getTranslations("Play"),
    getLocale(),
    getOwner(),
    searchParams,
  ]);
  const question = owner && (await getCurrentGame(getDb(), owner, locale));

  const alert = (error === "not_enough_questions" || error === "rate_limited") && (
    <p role="alert" className="border-danger mb-6 rounded-lg border p-4">
      {t(error)}
    </p>
  );

  if (question) {
    return (
      <>
        {alert}
        <GameBoard key={question.gameId} initial={question} />
        <RestartGame />
      </>
    );
  }
  return (
    <>
      {alert}
      <h1 className="text-3xl font-semibold tracking-tight">{t("startTitle")}</h1>
      <p className="text-muted-foreground mt-3 mb-8 max-w-xl">{t("startText")}</p>
      <StartButton>{t("start")}</StartButton>
    </>
  );
}

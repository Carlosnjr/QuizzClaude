import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { z } from "zod";
import { CertificateForm } from "@/components/certificate-form";
import { ReportForm } from "@/components/report-form";
import { ScoreBars } from "@/components/score-bars";
import { SignInButton } from "@/components/sign-in-button";
import { StartButton } from "@/components/start-button";
import { buttonVariants } from "@/components/ui/button";
import { LEVELS, QUESTIONS_PER_GAME, QUESTIONS_PER_LEVEL } from "@/domain/quiz";
import { earnsCertificate } from "@/domain/scoring";
import { Link } from "@/i18n/navigation";
import { getDb } from "@/server/db/client";
import { getResult } from "@/server/games";
import { getOwner } from "@/server/session";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("Result"))("title") };
}

export default async function ResultPage({ params }: PageProps<"/[locale]/result/[id]">) {
  const { id } = await params;
  const [t, play, levels, topics, locale, owner] = await Promise.all([
    getTranslations("Result"),
    getTranslations("Play"),
    getTranslations("Levels"),
    getTranslations("Topics"),
    getLocale(),
    getOwner(),
  ]);
  if (!owner || !z.uuid().safeParse(id).success) notFound();
  const result = await getResult(getDb(), owner, id, locale);
  if (!result) notFound();

  const isGuest = "guestHash" in owner;
  const certified = earnsCertificate(result.score);

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
        {t("score", { score: result.score, total: QUESTIONS_PER_GAME })}
      </h1>
      <p className="text-muted-foreground mt-3 text-lg">
        {t(certified ? "high" : result.score >= 10 ? "mid" : "low")}
      </p>

      {isGuest && (
        <section className="bg-muted mt-8 rounded-lg p-5">
          <h2 className="text-lg font-semibold">{t("saveTitle")}</h2>
          <p className="mt-1 mb-4">{t("saveText")}</p>
          <SignInButton variant="primary" />
        </section>
      )}
      {!isGuest && certified && <CertificateForm gameId={result.id} />}

      <div className="mt-12 grid gap-10 sm:grid-cols-2">
        <section>
          <h2 className="text-xl font-semibold">{t("byLevel")}</h2>
          <ScoreBars
            items={LEVELS.map((level) => ({
              label: levels(`${level}.name`),
              correct: result.byLevel[level],
              total: QUESTIONS_PER_LEVEL,
            }))}
          />
        </section>
        <section>
          <h2 className="text-xl font-semibold">{t("byTopic")}</h2>
          <ScoreBars items={result.byTopic.map((item) => ({ ...item, label: topics(item.topic) }))} />
        </section>
      </div>

      <section className="mt-12">
        <h2 className="text-xl font-semibold">{t("review")}</h2>
        {result.wrong.length === 0 ? (
          <p className="mt-3">{t("allCorrect")}</p>
        ) : (
          <ol className="mt-4 divide-y border-y">
            {result.wrong.map((item) => (
              <li key={item.questionId} className="py-5">
                <h3 className="font-medium">{item.statement}</h3>
                <p className="mt-2 font-medium">
                  {play("answerIs", { answer: play(item.correctAnswer ? "true" : "false") })}
                </p>
                <p className="text-muted-foreground mt-1">{item.explanation}</p>
                <a
                  href={item.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary mt-1 inline-block py-2 underline underline-offset-4"
                >
                  {play("source")}
                </a>
                <ReportForm gameId={result.id} questionId={item.questionId} reported={item.reported} />
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-semibold">{t("nextSteps")}</h2>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          <StartButton>{t("playAgain")}</StartButton>
          <Link href="/ranking" className={buttonVariants({ variant: "outline" })}>
            {t("seeRanking")}
          </Link>
        </div>
      </section>
    </>
  );
}

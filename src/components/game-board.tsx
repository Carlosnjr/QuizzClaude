"use client";

import { Check, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState, useTransition } from "react";
import { LEVELS, QUESTIONS_PER_GAME } from "@/domain/quiz";
import { useRouter } from "@/i18n/navigation";
import { cn } from "@/lib/utils";
import { submitAnswer } from "@/server/actions/game";
import type { AnswerResult, OpenQuestion } from "@/server/games";
import { ReportForm } from "./report-form";
import { Button } from "./ui/button";

export function GameBoard({ initial }: { initial: OpenQuestion }) {
  const t = useTranslations("Play");
  const levels = useTranslations("Levels");
  const locale = useLocale();
  const router = useRouter();
  const heading = useRef<HTMLHeadingElement>(null);
  const [question, setQuestion] = useState(initial);
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [showLevel, setShowLevel] = useState(initial.position === 1);
  // Guarda a resposta que falhou, para reenviar a mesma.
  const [failed, setFailed] = useState<boolean | null>(null);
  const [pending, startTransition] = useTransition();

  const levelNumber = LEVELS.indexOf(question.level) + 1;

  function answer(value: boolean) {
    if (pending || result) return;
    setFailed(null);
    startTransition(async () => {
      const response = await submitAnswer({
        gameId: question.gameId,
        position: question.position,
        answer: value,
        locale,
      }).catch(() => null);
      if (response) setResult(response);
      else setFailed(value);
    });
  }

  function advance() {
    if (!result) return;
    if (!result.next) return router.push(`/result/${question.gameId}`);
    setShowLevel(result.next.level !== question.level);
    setQuestion(result.next);
    setResult(null);
  }

  // A cada mudança de etapa, o foco vai ao título, que o leitor de tela anuncia.
  const step = `${question.position}-${showLevel}-${result !== null}`;
  const firstStep = useRef(step);
  useEffect(() => {
    if (firstStep.current !== step) heading.current?.focus();
  }, [step]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return;
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select")) return;
      const key = event.key.toLowerCase();
      if (key === "enter") {
        // Em botões e links, o Enter já aciona o próprio elemento.
        if (target.closest("button, a, summary")) return;
        if (showLevel) setShowLevel(false);
        else advance();
      } else if (!showLevel && (key === "v" || key === "t")) answer(true);
      else if (!showLevel && key === "f") answer(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (showLevel) {
    return (
      <div className="py-8 text-center">
        <p className="text-muted-foreground">{t("levelOf", { level: levelNumber, total: LEVELS.length })}</p>
        <h1 ref={heading} tabIndex={-1} className="mt-2 text-3xl font-semibold tracking-tight outline-none sm:text-4xl">
          {levels(`${question.level}.name`)}
        </h1>
        <p className="text-muted-foreground mt-3">{levels(`${question.level}.description`)}</p>
        <Button className="mt-8" onClick={() => setShowLevel(false)}>
          {t("continue")}
        </Button>
      </div>
    );
  }

  return (
    <div>
      <div className="flex justify-between gap-4 text-sm">
        <span className="font-medium">
          {t("levelName", { level: levelNumber, name: levels(`${question.level}.name`) })}
        </span>
        <span className="text-muted-foreground tabular-nums">
          {question.position}/{QUESTIONS_PER_GAME}
        </span>
      </div>
      <progress
        aria-label={t("progress")}
        value={question.position}
        max={QUESTIONS_PER_GAME}
        className="quiz-progress mt-2 block h-2 w-full"
      />

      <h1
        ref={result ? undefined : heading}
        tabIndex={-1}
        className="mt-10 text-2xl font-semibold text-pretty outline-none sm:text-3xl"
      >
        {question.statement}
      </h1>

      {result ? (
        <section className={cn("mt-8 rounded-lg border-2 p-5", result.isCorrect ? "border-success" : "border-danger")}>
          <h2
            ref={heading}
            tabIndex={-1}
            className={cn(
              "flex items-center gap-2 text-lg font-semibold outline-none",
              result.isCorrect ? "text-success" : "text-danger",
            )}
          >
            {result.isCorrect ? <Check aria-hidden="true" /> : <X aria-hidden="true" />}
            {t(result.isCorrect ? "correct" : "wrong")}
          </h2>
          <p className="mt-2 font-medium">{t("answerIs", { answer: t(result.correctAnswer ? "true" : "false") })}</p>
          <p className="mt-2">{result.explanation}</p>
          <a
            href={result.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary mt-3 inline-block py-1 underline underline-offset-4"
          >
            {t("source")}
          </a>
          <div className="mt-5">
            <Button onClick={advance} className="w-full sm:w-auto">
              {t(result.next ? "next" : "seeResult")}
            </Button>
          </div>
          <div className="mt-4">
            <ReportForm key={result.questionId} gameId={question.gameId} questionId={result.questionId} />
          </div>
        </section>
      ) : (
        <>
          <div className="mt-8 grid grid-cols-2 gap-3">
            {[true, false].map((value) => (
              <Button
                key={String(value)}
                variant="outline"
                className="min-h-14 text-lg"
                disabled={pending}
                onClick={() => answer(value)}
              >
                {value ? <Check aria-hidden="true" /> : <X aria-hidden="true" />}
                {t(value ? "true" : "false")}
              </Button>
            ))}
          </div>
          <p className="text-muted-foreground mt-3 hidden text-sm sm:block">{t("shortcuts")}</p>
          {failed !== null && (
            <div role="alert" className="border-danger mt-6 rounded-lg border p-4">
              <p>{t("sendFailed")}</p>
              <Button variant="outline" className="mt-3" onClick={() => answer(failed)}>
                {t("retry")}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

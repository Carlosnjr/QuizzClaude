import { eq } from "drizzle-orm";
import type { QuestionFile } from "@/domain/question-content";
import { LEVELS, QUESTIONS_PER_GAME, TOPICS } from "@/domain/quiz";
import { gameQuestions, questions } from "@/server/db/schema";
import type { Db } from "@/server/db/types";
import { getCurrentGame, startGame, submitAnswer, type Owner } from "@/server/games";

export const sampleQuestions = (perLevel: number): QuestionFile =>
  LEVELS.flatMap((level, l) =>
    Array.from({ length: perLevel }, (_, i) => ({
      slug: `${level}-${i}`,
      level,
      topic: TOPICS[(l * perLevel + i) % TOPICS.length],
      answer: i % 2 === 0,
      sourceUrl: "https://code.claude.com/docs/en/overview",
      verifiedAt: "2026-12-29",
      translations: {
        pt: { statement: `Afirmação ${level} ${i}`, explanation: `EXPLICACAO ${level} ${i}` },
        en: { statement: `Statement ${level} ${i}`, explanation: `EXPLANATION ${level} ${i}` },
      },
    })),
  );

export async function correctAnswers(db: Db, gameId: string): Promise<boolean[]> {
  const rows = await db
    .select({ answer: questions.answer })
    .from(gameQuestions)
    .innerJoin(questions, eq(questions.id, gameQuestions.questionId))
    .where(eq(gameQuestions.gameId, gameId))
    .orderBy(gameQuestions.position);
  return rows.map((r) => r.answer);
}

/** Joga uma partida inteira errando as posições indicadas (1 a 20). */
export async function playGame(db: Db, owner: Owner, wrong: number[] = []): Promise<string> {
  await startGame(db, owner, { locale: "pt" });
  const { gameId } = (await getCurrentGame(db, owner, "pt"))!;
  const key = await correctAnswers(db, gameId);
  for (let position = 1; position <= QUESTIONS_PER_GAME; position++) {
    const answer = wrong.includes(position) ? !key[position - 1] : key[position - 1];
    await submitAnswer(db, owner, { gameId, position, answer, locale: "pt" });
  }
  return gameId;
}

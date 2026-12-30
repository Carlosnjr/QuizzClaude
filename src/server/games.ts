import { and, asc, count, desc, eq, gt, inArray, isNotNull, isNull, lt, max, sql } from "drizzle-orm";
import { earnedAchievements, type CompletedGame } from "@/domain/achievements";
import { drawQuestions } from "@/domain/draw";
import { QUESTIONS_PER_GAME, type Level, type Topic } from "@/domain/quiz";
import { scoreByLevel, totalScore, type LevelScores } from "@/domain/scoring";
import type { Locale } from "@/i18n/routing";
import type { Db } from "./db/types";
import {
  gameQuestions,
  games,
  questionReports,
  questions,
  questionTranslations,
  userAchievements,
} from "./db/schema";

export type Owner = { userId: string } | { guestHash: string };

const DAY_MS = 86_400_000;
/** Prazo para o visitante vincular a partida (RN17). */
export const GUEST_DAYS = 7;
/** Partidas de visitante não vinculadas são apagadas depois disso (LGPD). */
export const GUEST_RETENTION_DAYS = 30;

const ownedBy = (owner: Owner) =>
  "userId" in owner ? eq(games.userId, owner.userId) : eq(games.guestTokenHash, owner.guestHash);

/** O que o navegador pode ver antes de responder: nunca inclui gabarito nem explicação. */
export type OpenQuestion = {
  gameId: string;
  position: number;
  level: Level;
  statement: string;
};

export type AnswerResult = {
  questionId: string;
  isCorrect: boolean;
  correctAnswer: boolean;
  explanation: string;
  sourceUrl: string;
  next: OpenQuestion | null;
};

async function openQuestion(db: Db, gameId: string, locale: Locale): Promise<OpenQuestion | null> {
  const [row] = await db
    .select({
      gameId: gameQuestions.gameId,
      position: gameQuestions.position,
      level: questions.level,
      statement: questionTranslations.statement,
    })
    .from(gameQuestions)
    .innerJoin(questions, eq(questions.id, gameQuestions.questionId))
    .innerJoin(
      questionTranslations,
      and(eq(questionTranslations.questionId, questions.id), eq(questionTranslations.locale, locale)),
    )
    .where(and(eq(gameQuestions.gameId, gameId), isNull(gameQuestions.answeredAt)))
    .orderBy(asc(gameQuestions.position))
    .limit(1);
  return row ?? null;
}

export async function getCurrentGame(db: Db, owner: Owner, locale: Locale): Promise<OpenQuestion | null> {
  const [game] = await db
    .select({ id: games.id })
    .from(games)
    .where(and(ownedBy(owner), eq(games.status, "in_progress")));
  return game ? openQuestion(db, game.id, locale) : null;
}

export type StartResult = "started" | "has_current" | "not_enough_questions";

export async function startGame(
  db: Db,
  owner: Owner,
  { locale, abandonCurrent = false }: { locale: Locale; abandonCurrent?: boolean },
): Promise<StartResult> {
  return db.transaction(async (tx) => {
    const [current] = await tx
      .select({ id: games.id })
      .from(games)
      .where(and(ownedBy(owner), eq(games.status, "in_progress")))
      .for("update");
    if (current && !abandonCurrent) return "has_current";

    const seen = tx
      .select({ questionId: gameQuestions.questionId, at: max(gameQuestions.answeredAt).as("at") })
      .from(gameQuestions)
      .innerJoin(games, eq(games.id, gameQuestions.gameId))
      .where(and(ownedBy(owner), isNotNull(gameQuestions.answeredAt)))
      .groupBy(gameQuestions.questionId)
      .as("seen");
    const candidates = await tx
      .select({ id: questions.id, level: questions.level, lastSeenAt: seen.at })
      .from(questions)
      .leftJoin(seen, eq(seen.questionId, questions.id))
      .where(eq(questions.status, "published"));

    // Antes de abandonar a atual: sem perguntas suficientes, ela continua valendo.
    const drawn = drawQuestions(candidates);
    if (!drawn) return "not_enough_questions";

    if (current) await tx.update(games).set({ status: "abandoned" }).where(eq(games.id, current.id));

    const [game] = await tx
      .insert(games)
      .values({
        locale,
        ...("userId" in owner ? { userId: owner.userId } : { guestTokenHash: owner.guestHash }),
      })
      // Dois cliques simultâneos: o índice único deixa passar só um (RN07).
      .onConflictDoNothing()
      .returning({ id: games.id });
    if (!game) return "has_current";

    await tx
      .insert(gameQuestions)
      .values(drawn.map((questionId, i) => ({ gameId: game.id, position: i + 1, questionId })));
    return "started";
  });
}

async function completedGames(db: Db, userId: string): Promise<CompletedGame[]> {
  const rows = await db
    .select({
      id: games.id,
      completedAt: games.completedAt,
      level: questions.level,
      correct: sql<number>`(count(*) filter (where ${gameQuestions.isCorrect}))::int`,
    })
    .from(games)
    .innerJoin(gameQuestions, eq(gameQuestions.gameId, games.id))
    .innerJoin(questions, eq(questions.id, gameQuestions.questionId))
    .where(and(eq(games.userId, userId), eq(games.status, "completed")))
    .groupBy(games.id, questions.level);

  const byGame = new Map<string, CompletedGame>();
  for (const { id, completedAt, level, correct } of rows) {
    const game = byGame.get(id) ?? {
      id,
      completedAt: completedAt!,
      scores: { business: 0, beginner: 0, intermediate: 0, advanced: 0 },
    };
    game.scores[level] = correct;
    byGame.set(id, game);
  }
  return [...byGame.values()];
}

async function grantAchievements(db: Db, userId: string) {
  const earned = earnedAchievements(await completedGames(db, userId));
  if (earned.length === 0) return;
  // Cada conquista é concedida uma única vez (RN24).
  await db
    .insert(userAchievements)
    .values(earned.map((a) => ({ userId, ...a })))
    .onConflictDoNothing();
}

/**
 * Idempotente: reenviar a mesma posição devolve o resultado gravado, sem alterá-lo.
 * Devolve null se a partida não é do jogador ou a posição não é a próxima (RN04).
 */
export async function submitAnswer(
  db: Db,
  owner: Owner,
  input: { gameId: string; position: number; answer: boolean; locale: Locale },
): Promise<AnswerResult | null> {
  return db.transaction(async (tx) => {
    // A trava na partida põe envios simultâneos em fila.
    const [game] = await tx
      .select({ id: games.id, status: games.status, userId: games.userId })
      .from(games)
      .where(and(eq(games.id, input.gameId), ownedBy(owner)))
      .for("update");
    if (!game) return null;

    const rows = await tx
      .select({
        position: gameQuestions.position,
        questionId: gameQuestions.questionId,
        level: questions.level,
        answer: questions.answer,
        sourceUrl: questions.sourceUrl,
        answerGiven: gameQuestions.answerGiven,
        isCorrect: gameQuestions.isCorrect,
        statement: questionTranslations.statement,
        explanation: questionTranslations.explanation,
      })
      .from(gameQuestions)
      .innerJoin(questions, eq(questions.id, gameQuestions.questionId))
      .innerJoin(
        questionTranslations,
        and(eq(questionTranslations.questionId, questions.id), eq(questionTranslations.locale, input.locale)),
      )
      .where(eq(gameQuestions.gameId, game.id))
      .orderBy(asc(gameQuestions.position));

    const row = rows.find((r) => r.position === input.position);
    if (!row) return null;

    if (row.isCorrect === null) {
      const nextOpen = rows.find((r) => r.isCorrect === null);
      if (game.status !== "in_progress" || nextOpen !== row) return null;

      row.answerGiven = input.answer;
      row.isCorrect = input.answer === row.answer;
      const now = new Date();
      await tx
        .update(gameQuestions)
        .set({ answerGiven: row.answerGiven, isCorrect: row.isCorrect, answeredAt: now })
        .where(and(eq(gameQuestions.gameId, game.id), eq(gameQuestions.position, row.position)));

      if (row.position === QUESTIONS_PER_GAME) {
        const scores = scoreByLevel(rows);
        await tx
          .update(games)
          .set({
            status: "completed",
            score: totalScore(scores),
            scoreIntermediate: scores.intermediate,
            scoreAdvanced: scores.advanced,
            completedAt: now,
          })
          .where(eq(games.id, game.id));
        if (game.userId) await grantAchievements(tx, game.userId);
      }
    }

    // Sai da consulta já feita, sem outra ida ao banco, e só com os campos que podem ser vistos.
    const next = game.status === "in_progress" ? rows.find((r) => r.isCorrect === null) : undefined;
    return {
      questionId: row.questionId,
      isCorrect: row.isCorrect,
      // Deduzido do que foi gravado: se o gabarito mudar depois, a partida não muda (RN30).
      correctAnswer: row.isCorrect ? row.answerGiven! : !row.answerGiven,
      explanation: row.explanation,
      sourceUrl: row.sourceUrl,
      next: next
        ? { gameId: game.id, position: next.position, level: next.level, statement: next.statement }
        : null,
    };
  });
}

export type GameResult = {
  id: string;
  score: number;
  completedAt: Date;
  byLevel: LevelScores;
  byTopic: { topic: Topic; correct: number; total: number }[];
  wrong: {
    questionId: string;
    position: number;
    statement: string;
    explanation: string;
    sourceUrl: string;
    correctAnswer: boolean;
    reported: boolean;
  }[];
};

export async function getResult(
  db: Db,
  owner: Owner,
  gameId: string,
  locale: Locale,
): Promise<GameResult | null> {
  const rows = await db
    .select({
      score: games.score,
      completedAt: games.completedAt,
      position: gameQuestions.position,
      questionId: questions.id,
      level: questions.level,
      topic: questions.topic,
      sourceUrl: questions.sourceUrl,
      answerGiven: gameQuestions.answerGiven,
      isCorrect: gameQuestions.isCorrect,
      statement: questionTranslations.statement,
      explanation: questionTranslations.explanation,
      reportId: questionReports.id,
    })
    .from(games)
    .innerJoin(gameQuestions, eq(gameQuestions.gameId, games.id))
    .innerJoin(questions, eq(questions.id, gameQuestions.questionId))
    .innerJoin(
      questionTranslations,
      and(eq(questionTranslations.questionId, questions.id), eq(questionTranslations.locale, locale)),
    )
    .leftJoin(
      questionReports,
      and(eq(questionReports.gameId, games.id), eq(questionReports.questionId, questions.id)),
    )
    .where(and(eq(games.id, gameId), ownedBy(owner), eq(games.status, "completed")))
    .orderBy(asc(gameQuestions.position));
  if (rows.length === 0) return null;

  const topics = new Map<Topic, { topic: Topic; correct: number; total: number }>();
  for (const { topic, isCorrect } of rows) {
    const entry = topics.get(topic) ?? { topic, correct: 0, total: 0 };
    entry.total++;
    if (isCorrect) entry.correct++;
    topics.set(topic, entry);
  }

  return {
    id: gameId,
    score: rows[0].score!,
    completedAt: rows[0].completedAt!,
    byLevel: scoreByLevel(rows),
    byTopic: [...topics.values()],
    wrong: rows
      .filter((r) => !r.isCorrect)
      .map((r) => ({
        questionId: r.questionId,
        position: r.position,
        statement: r.statement,
        explanation: r.explanation,
        sourceUrl: r.sourceUrl,
        correctAnswer: !r.answerGiven,
        reported: r.reportId !== null,
      })),
  };
}

/** Só para pergunta já respondida na própria partida (RN29). */
export async function reportQuestion(
  db: Db,
  owner: Owner,
  input: { gameId: string; questionId: string; message: string },
): Promise<boolean> {
  const [answered] = await db
    .select({ gameId: games.id })
    .from(gameQuestions)
    .innerJoin(games, eq(games.id, gameQuestions.gameId))
    .where(
      and(
        eq(games.id, input.gameId),
        ownedBy(owner),
        eq(gameQuestions.questionId, input.questionId),
        isNotNull(gameQuestions.answeredAt),
      ),
    );
  if (!answered) return false;
  await db.insert(questionReports).values(input).onConflictDoNothing();
  return true;
}

/** Passa as partidas do visitante para a conta (RN17 e RN18). */
export async function claimGuestGames(db: Db, userId: string, guestHash: string): Promise<number> {
  return db.transaction(async (tx) => {
    const since = new Date(Date.now() - GUEST_DAYS * DAY_MS);
    const mine = await tx
      .select({ id: games.id, status: games.status })
      .from(games)
      .where(and(eq(games.guestTokenHash, guestHash), gt(games.startedAt, since)))
      .for("update");
    if (mine.length === 0) return 0;

    const guestCurrent = mine.find((g) => g.status === "in_progress");
    if (guestCurrent) {
      const [userCurrent] = await tx
        .select({ id: games.id })
        .from(games)
        .where(and(eq(games.userId, userId), eq(games.status, "in_progress")));
      if (userCurrent) {
        await tx.update(games).set({ status: "abandoned" }).where(eq(games.id, guestCurrent.id));
      }
    }

    await tx
      .update(games)
      .set({ userId, guestTokenHash: null, claimedAt: new Date() })
      .where(inArray(games.id, mine.map((g) => g.id)));
    await grantAchievements(tx, userId);
    return mine.length;
  });
}

export async function deleteOldGuestGames(db: Db): Promise<number> {
  const limit = new Date(Date.now() - GUEST_RETENTION_DAYS * DAY_MS);
  const deleted = await db
    .delete(games)
    .where(and(isNotNull(games.guestTokenHash), lt(games.startedAt, limit)))
    .returning({ id: games.id });
  return deleted.length;
}

export type Profile = {
  history: { id: string; score: number; completedAt: Date }[];
  bestScore: number | null;
  completedAt: Date[];
  achievements: { code: string; earnedAt: Date }[];
  topics: { topic: Topic; correct: number; total: number }[];
};

export async function getProfile(db: Db, userId: string): Promise<Profile> {
  const history = await db
    .select({ id: games.id, score: games.score, completedAt: games.completedAt })
    .from(games)
    .where(and(eq(games.userId, userId), eq(games.status, "completed")))
    .orderBy(desc(games.completedAt));
  const achievements = await db
    .select({ code: userAchievements.code, earnedAt: userAchievements.earnedAt })
    .from(userAchievements)
    .where(eq(userAchievements.userId, userId));
  const topics = await db
    .select({
      topic: questions.topic,
      correct: sql<number>`(count(*) filter (where ${gameQuestions.isCorrect}))::int`,
      total: count(),
    })
    .from(gameQuestions)
    .innerJoin(games, eq(games.id, gameQuestions.gameId))
    .innerJoin(questions, eq(questions.id, gameQuestions.questionId))
    .where(and(eq(games.userId, userId), isNotNull(gameQuestions.answeredAt)))
    .groupBy(questions.topic)
    .orderBy(asc(questions.topic));

  const rows = history.map((g) => ({ id: g.id, score: g.score!, completedAt: g.completedAt! }));
  return {
    history: rows.slice(0, 20),
    bestScore: rows.length > 0 ? Math.max(...rows.map((g) => g.score)) : null,
    completedAt: rows.map((g) => g.completedAt),
    achievements,
    topics,
  };
}

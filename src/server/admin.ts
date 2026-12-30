import { aliasedTable, and, asc, count, desc, eq, sql } from "drizzle-orm";
import { questionContent, type QuestionContent, type QuestionFile } from "@/domain/question-content";
import type { Level } from "@/domain/quiz";
import {
  gameQuestions,
  games,
  questionReports,
  questions,
  questionStatusEnum,
  questionTranslations,
} from "./db/schema";
import type { Db } from "./db/types";

// Quem chama estas funções precisa antes conferir role = 'admin' (requireAdmin).

export const QUESTION_STATUSES = questionStatusEnum.enumValues;
export type QuestionStatus = (typeof QUESTION_STATUSES)[number];

const pt = aliasedTable(questionTranslations, "pt");
const en = aliasedTable(questionTranslations, "en");

export function listQuestions(db: Db, filter: { status?: QuestionStatus; level?: Level }) {
  return db
    .select({
      id: questions.id,
      level: questions.level,
      topic: questions.topic,
      answer: questions.answer,
      status: questions.status,
      statement: pt.statement,
    })
    .from(questions)
    .leftJoin(pt, and(eq(pt.questionId, questions.id), eq(pt.locale, "pt")))
    .where(
      and(
        filter.status && eq(questions.status, filter.status),
        filter.level && eq(questions.level, filter.level),
      ),
    )
    .orderBy(asc(questions.level), asc(questions.slug));
}

export async function getQuestion(db: Db, id: string) {
  const [row] = await db
    .select({ question: questions, pt, en })
    .from(questions)
    .leftJoin(pt, and(eq(pt.questionId, questions.id), eq(pt.locale, "pt")))
    .leftJoin(en, and(eq(en.questionId, questions.id), eq(en.locale, "en")))
    .where(eq(questions.id, id));
  return row ?? null;
}

export async function updateQuestion(db: Db, id: string, content: QuestionContent): Promise<boolean> {
  const { translations, ...fields } = content;
  return db.transaction(async (tx) => {
    const updated = await tx.update(questions).set(fields).where(eq(questions.id, id)).returning({ id: questions.id });
    if (updated.length === 0) return false;
    for (const locale of ["pt", "en"] as const) {
      await tx
        .insert(questionTranslations)
        .values({ questionId: id, locale, ...translations[locale] })
        .onConflictDoUpdate({
          target: [questionTranslations.questionId, questionTranslations.locale],
          set: translations[locale],
        });
    }
    return true;
  });
}

/** Publicar exige todos os campos da RN27 e registra quem revisou. */
export async function setQuestionStatus(
  db: Db,
  adminId: string,
  id: string,
  status: QuestionStatus,
): Promise<"ok" | "not_found" | "incomplete"> {
  return db.transaction(async (tx) => {
    const found = await getQuestion(tx, id);
    if (!found) return "not_found";
    if (status === "published") {
      const complete = questionContent.safeParse({
        ...found.question,
        translations: { pt: found.pt, en: found.en },
      }).success;
      if (!complete) return "incomplete";
    }
    await tx
      .update(questions)
      .set({ status, ...(status === "published" && { reviewedBy: adminId, publishedAt: new Date() }) })
      .where(eq(questions.id, id));
    return "ok";
  });
}

/** Cria as perguntas novas e não toca nas existentes, identificadas pelo slug. */
export async function importQuestions(
  db: Db,
  file: QuestionFile,
  status: "in_review" | "published" = "in_review",
): Promise<number> {
  return db.transaction(async (tx) => {
    let created = 0;
    for (const { translations, ...fields } of file) {
      const [question] = await tx
        .insert(questions)
        .values({ ...fields, status, publishedAt: status === "published" ? new Date() : null })
        .onConflictDoNothing({ target: questions.slug })
        .returning({ id: questions.id });
      if (!question) continue;
      await tx.insert(questionTranslations).values([
        { questionId: question.id, locale: "pt", ...translations.pt },
        { questionId: question.id, locale: "en", ...translations.en },
      ]);
      created++;
    }
    return created;
  });
}

export function listReports(db: Db, status: "open" | "resolved") {
  return db
    .select({
      id: questionReports.id,
      questionId: questionReports.questionId,
      message: questionReports.message,
      createdAt: questionReports.createdAt,
      statement: pt.statement,
    })
    .from(questionReports)
    .leftJoin(pt, and(eq(pt.questionId, questionReports.questionId), eq(pt.locale, "pt")))
    .where(eq(questionReports.status, status))
    .orderBy(desc(questionReports.createdAt))
    .limit(200);
}

export async function setReportStatus(db: Db, id: string, status: "open" | "resolved") {
  await db.update(questionReports).set({ status }).where(eq(questionReports.id, id));
}

/** Métricas da seção 2 do PRD; null quando ainda não há dados. */
export async function getMetrics(db: Db) {
  const [row] = await db
    .select({
      started: sql<number>`(select count(*) from ${games})::int`,
      completed: sql<number>`(select count(*) from ${games} where status = 'completed')::int`,
      players: sql<number>`(select count(distinct user_id) from ${games} where status = 'completed')::int`,
      returning: sql<number>`(select count(*) from (
        select 1 from ${games} where status = 'completed' and user_id is not null
        group by user_id having count(*) >= 2) r)::int`,
      evolution: sql<number | null>`(select avg(second.score - first.score) from
        (select user_id, score, row_number() over (partition by user_id order by completed_at) n
          from ${games} where status = 'completed' and user_id is not null) first
        join (select user_id, score, row_number() over (partition by user_id order by completed_at) n
          from ${games} where status = 'completed' and user_id is not null) second
        on second.user_id = first.user_id and first.n = 1 and second.n = 2)::float8`,
      guests: sql<number>`(select count(distinct coalesce(guest_token_hash, user_id::text)) from ${games}
        where status = 'completed' and completed_at > now() - interval '30 days'
        and (guest_token_hash is not null or claimed_at > completed_at))::int`,
      converted: sql<number>`(select count(distinct user_id) from ${games}
        where status = 'completed' and completed_at > now() - interval '30 days'
        and claimed_at > completed_at)::int`,
    })
    .from(sql`(select 1) as one`);
  return row;
}

export function getQuestionAccuracy(db: Db) {
  const correct = sql<number>`(count(*) filter (where ${gameQuestions.isCorrect}))::int`;
  return db
    .select({ id: questions.id, level: questions.level, statement: pt.statement, correct, answers: count() })
    .from(gameQuestions)
    .innerJoin(questions, eq(questions.id, gameQuestions.questionId))
    .leftJoin(pt, and(eq(pt.questionId, questions.id), eq(pt.locale, "pt")))
    .where(sql`${gameQuestions.answeredAt} is not null`)
    .groupBy(questions.id, pt.statement)
    .orderBy(sql`${correct}::float8 / count(*)`)
    .limit(100);
}

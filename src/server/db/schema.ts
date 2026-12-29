import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { authUsers } from "drizzle-orm/supabase";
import { LEVELS, TOPICS } from "../../domain/quiz";

// O navegador não acessa nenhuma tabela: todas têm RLS ativa e nenhuma policy.
// As permissões são revogadas na migração de segurança.

const timestamptz = (name: string) => timestamp(name, { withTimezone: true });

export const localeEnum = pgEnum("locale", ["pt", "en"]);
export const roleEnum = pgEnum("role", ["player", "admin"]);
export const levelEnum = pgEnum("level", LEVELS);
export const topicEnum = pgEnum("topic", TOPICS);
export const questionStatusEnum = pgEnum("question_status", [
  "draft",
  "in_review",
  "published",
  "archived",
]);
export const gameStatusEnum = pgEnum("game_status", ["in_progress", "completed", "abandoned"]);
export const reportStatusEnum = pgEnum("report_status", ["open", "resolved"]);

export const profiles = pgTable(
  "profiles",
  {
    id: uuid("id")
      .primaryKey()
      .references(() => authUsers.id, { onDelete: "cascade" }),
    nickname: text("nickname"),
    role: roleEnum("role").notNull().default("player"),
    locale: localeEnum("locale").notNull().default("pt"),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("profiles_nickname_unique").on(sql`lower(${t.nickname})`),
    check("profiles_nickname_length", sql`char_length(${t.nickname}) between 3 and 20`),
  ],
).enableRLS();

export const questions = pgTable(
  "questions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    slug: text("slug").notNull().unique(),
    level: levelEnum("level").notNull(),
    topic: topicEnum("topic").notNull(),
    answer: boolean("answer").notNull(),
    sourceUrl: text("source_url").notNull(),
    status: questionStatusEnum("status").notNull().default("draft"),
    verifiedAt: date("verified_at"),
    reviewedBy: uuid("reviewed_by").references(() => profiles.id, { onDelete: "set null" }),
    publishedAt: timestamptz("published_at"),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
    updatedAt: timestamptz("updated_at")
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index("questions_status_level_idx").on(t.status, t.level)],
).enableRLS();

export const questionTranslations = pgTable(
  "question_translations",
  {
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    locale: localeEnum("locale").notNull(),
    statement: text("statement").notNull(),
    explanation: text("explanation").notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.questionId, t.locale] }),
    check("question_translations_statement_length", sql`char_length(${t.statement}) <= 200`),
    check("question_translations_explanation_length", sql`char_length(${t.explanation}) <= 400`),
  ],
).enableRLS();

export const games = pgTable(
  "games",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id").references(() => profiles.id, { onDelete: "cascade" }),
    guestTokenHash: text("guest_token_hash"),
    /** Preenchido quando uma partida de visitante passa para uma conta. */
    claimedAt: timestamptz("claimed_at"),
    locale: localeEnum("locale").notNull(),
    status: gameStatusEnum("status").notNull().default("in_progress"),
    score: smallint("score"),
    scoreIntermediate: smallint("score_intermediate"),
    scoreAdvanced: smallint("score_advanced"),
    startedAt: timestamptz("started_at").notNull().defaultNow(),
    completedAt: timestamptz("completed_at"),
  },
  (t) => [
    check("games_single_owner", sql`num_nonnulls(${t.userId}, ${t.guestTokenHash}) = 1`),
    check("games_score_range", sql`${t.score} between 0 and 20`),
    check(
      "games_completed_fields",
      sql`num_nonnulls(${t.score}, ${t.scoreIntermediate}, ${t.scoreAdvanced}, ${t.completedAt}) = case when ${t.status} = 'completed' then 4 else 0 end`,
    ),
    uniqueIndex("games_one_in_progress_per_user")
      .on(t.userId)
      .where(sql`${t.status} = 'in_progress'`),
    uniqueIndex("games_one_in_progress_per_guest")
      .on(t.guestTokenHash)
      .where(sql`${t.status} = 'in_progress'`),
    index("games_user_idx").on(t.userId),
    index("games_guest_idx").on(t.guestTokenHash),
    index("games_completed_at_idx").on(t.completedAt),
  ],
).enableRLS();

export const gameQuestions = pgTable(
  "game_questions",
  {
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    position: smallint("position").notNull(),
    // Sem cascade: pergunta já usada é arquivada, nunca excluída (RN30).
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id),
    answerGiven: boolean("answer_given"),
    isCorrect: boolean("is_correct"),
    answeredAt: timestamptz("answered_at"),
  },
  (t) => [
    primaryKey({ columns: [t.gameId, t.position] }),
    unique("game_questions_no_repeat").on(t.gameId, t.questionId),
    check("game_questions_position_range", sql`${t.position} between 1 and 20`),
    check(
      "game_questions_answer_complete",
      sql`num_nonnulls(${t.answerGiven}, ${t.isCorrect}, ${t.answeredAt}) in (0, 3)`,
    ),
    index("game_questions_question_idx").on(t.questionId),
  ],
).enableRLS();

export const userAchievements = pgTable(
  "user_achievements",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    code: text("code").notNull(),
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    earnedAt: timestamptz("earned_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.code] })],
).enableRLS();

export const certificates = pgTable(
  "certificates",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    code: text("code").notNull().unique(),
    userId: uuid("user_id")
      .notNull()
      .unique()
      .references(() => profiles.id, { onDelete: "cascade" }),
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    displayName: text("display_name").notNull(),
    score: smallint("score").notNull(),
    locale: localeEnum("locale").notNull(),
    issuedAt: timestamptz("issued_at").notNull().defaultNow(),
  },
  (t) => [check("certificates_minimum_score", sql`${t.score} between 16 and 20`)],
).enableRLS();

export const questionReports = pgTable(
  "question_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    questionId: uuid("question_id")
      .notNull()
      .references(() => questions.id, { onDelete: "cascade" }),
    gameId: uuid("game_id")
      .notNull()
      .references(() => games.id, { onDelete: "cascade" }),
    message: text("message").notNull(),
    status: reportStatusEnum("status").notNull().default("open"),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
  },
  (t) => [
    unique("question_reports_once_per_game").on(t.gameId, t.questionId),
    check("question_reports_message_length", sql`char_length(${t.message}) between 1 and 500`),
  ],
).enableRLS();

export const rateLimits = pgTable(
  "rate_limits",
  {
    ipHash: text("ip_hash").notNull(),
    windowStart: timestamptz("window_start").notNull(),
    count: integer("count").notNull().default(1),
  },
  (t) => [primaryKey({ columns: [t.ipHash, t.windowStart] })],
).enableRLS();

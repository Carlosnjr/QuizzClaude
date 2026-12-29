CREATE TYPE "public"."game_status" AS ENUM('in_progress', 'completed', 'abandoned');--> statement-breakpoint
CREATE TYPE "public"."level" AS ENUM('business', 'beginner', 'intermediate', 'advanced');--> statement-breakpoint
CREATE TYPE "public"."locale" AS ENUM('pt', 'en');--> statement-breakpoint
CREATE TYPE "public"."question_status" AS ENUM('draft', 'in_review', 'published', 'archived');--> statement-breakpoint
CREATE TYPE "public"."report_status" AS ENUM('open', 'resolved');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('player', 'admin');--> statement-breakpoint
CREATE TYPE "public"."topic" AS ENUM('fundamentals', 'security', 'costs', 'context_memory', 'permissions', 'configuration', 'mcp', 'skills_plugins', 'hooks', 'subagents', 'automation', 'workflow');--> statement-breakpoint
CREATE TABLE "certificates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"user_id" uuid NOT NULL,
	"game_id" uuid NOT NULL,
	"display_name" text NOT NULL,
	"score" smallint NOT NULL,
	"locale" "locale" NOT NULL,
	"issued_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "certificates_code_unique" UNIQUE("code"),
	CONSTRAINT "certificates_user_id_unique" UNIQUE("user_id"),
	CONSTRAINT "certificates_minimum_score" CHECK ("certificates"."score" between 16 and 20)
);
--> statement-breakpoint
ALTER TABLE "certificates" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "game_questions" (
	"game_id" uuid NOT NULL,
	"position" smallint NOT NULL,
	"question_id" uuid NOT NULL,
	"answer_given" boolean,
	"is_correct" boolean,
	"answered_at" timestamp with time zone,
	CONSTRAINT "game_questions_game_id_position_pk" PRIMARY KEY("game_id","position"),
	CONSTRAINT "game_questions_no_repeat" UNIQUE("game_id","question_id"),
	CONSTRAINT "game_questions_position_range" CHECK ("game_questions"."position" between 1 and 20),
	CONSTRAINT "game_questions_answer_complete" CHECK (num_nonnulls("game_questions"."answer_given", "game_questions"."is_correct", "game_questions"."answered_at") in (0, 3))
);
--> statement-breakpoint
ALTER TABLE "game_questions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "games" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"guest_token_hash" text,
	"claimed_at" timestamp with time zone,
	"locale" "locale" NOT NULL,
	"status" "game_status" DEFAULT 'in_progress' NOT NULL,
	"score" smallint,
	"score_intermediate" smallint,
	"score_advanced" smallint,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone,
	CONSTRAINT "games_single_owner" CHECK (num_nonnulls("games"."user_id", "games"."guest_token_hash") = 1),
	CONSTRAINT "games_score_range" CHECK ("games"."score" between 0 and 20),
	CONSTRAINT "games_completed_fields" CHECK (num_nonnulls("games"."score", "games"."score_intermediate", "games"."score_advanced", "games"."completed_at") = case when "games"."status" = 'completed' then 4 else 0 end)
);
--> statement-breakpoint
ALTER TABLE "games" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"nickname" text,
	"role" "role" DEFAULT 'player' NOT NULL,
	"locale" "locale" DEFAULT 'pt' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "profiles_nickname_length" CHECK (char_length("profiles"."nickname") between 3 and 20)
);
--> statement-breakpoint
ALTER TABLE "profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "question_reports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"question_id" uuid NOT NULL,
	"game_id" uuid NOT NULL,
	"message" text NOT NULL,
	"status" "report_status" DEFAULT 'open' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "question_reports_once_per_game" UNIQUE("game_id","question_id"),
	CONSTRAINT "question_reports_message_length" CHECK (char_length("question_reports"."message") between 1 and 500)
);
--> statement-breakpoint
ALTER TABLE "question_reports" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "question_translations" (
	"question_id" uuid NOT NULL,
	"locale" "locale" NOT NULL,
	"statement" text NOT NULL,
	"explanation" text NOT NULL,
	CONSTRAINT "question_translations_question_id_locale_pk" PRIMARY KEY("question_id","locale"),
	CONSTRAINT "question_translations_statement_length" CHECK (char_length("question_translations"."statement") <= 200),
	CONSTRAINT "question_translations_explanation_length" CHECK (char_length("question_translations"."explanation") <= 400)
);
--> statement-breakpoint
ALTER TABLE "question_translations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"level" "level" NOT NULL,
	"topic" "topic" NOT NULL,
	"answer" boolean NOT NULL,
	"source_url" text NOT NULL,
	"status" "question_status" DEFAULT 'draft' NOT NULL,
	"verified_at" date,
	"reviewed_by" uuid,
	"published_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "questions_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "questions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "rate_limits" (
	"ip_hash" text NOT NULL,
	"window_start" timestamp with time zone NOT NULL,
	"count" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "rate_limits_ip_hash_window_start_pk" PRIMARY KEY("ip_hash","window_start")
);
--> statement-breakpoint
ALTER TABLE "rate_limits" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "user_achievements" (
	"user_id" uuid NOT NULL,
	"code" text NOT NULL,
	"game_id" uuid NOT NULL,
	"earned_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_achievements_user_id_code_pk" PRIMARY KEY("user_id","code")
);
--> statement-breakpoint
ALTER TABLE "user_achievements" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "certificates" ADD CONSTRAINT "certificates_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_questions" ADD CONSTRAINT "game_questions_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "game_questions" ADD CONSTRAINT "game_questions_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "games" ADD CONSTRAINT "games_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_id_users_id_fk" FOREIGN KEY ("id") REFERENCES "auth"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_reports" ADD CONSTRAINT "question_reports_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_reports" ADD CONSTRAINT "question_reports_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question_translations" ADD CONSTRAINT "question_translations_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_reviewed_by_profiles_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."profiles"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_achievements" ADD CONSTRAINT "user_achievements_user_id_profiles_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_achievements" ADD CONSTRAINT "user_achievements_game_id_games_id_fk" FOREIGN KEY ("game_id") REFERENCES "public"."games"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "game_questions_question_idx" ON "game_questions" USING btree ("question_id");--> statement-breakpoint
CREATE UNIQUE INDEX "games_one_in_progress_per_user" ON "games" USING btree ("user_id") WHERE "games"."status" = 'in_progress';--> statement-breakpoint
CREATE UNIQUE INDEX "games_one_in_progress_per_guest" ON "games" USING btree ("guest_token_hash") WHERE "games"."status" = 'in_progress';--> statement-breakpoint
CREATE INDEX "games_user_idx" ON "games" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "games_guest_idx" ON "games" USING btree ("guest_token_hash");--> statement-breakpoint
CREATE INDEX "games_completed_at_idx" ON "games" USING btree ("completed_at");--> statement-breakpoint
CREATE UNIQUE INDEX "profiles_nickname_unique" ON "profiles" USING btree (lower("nickname"));--> statement-breakpoint
CREATE INDEX "questions_status_level_idx" ON "questions" USING btree ("status","level");
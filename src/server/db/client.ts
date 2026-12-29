import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { serverEnv } from "@/env";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  quizDb?: PostgresJsDatabase<typeof schema>;
};

/** Esta conexão ignora a RLS: quem a usa precisa conferir o dono do recurso. */
export function getDb() {
  // prepare: false é exigido pelo pooler do Supabase em modo transação.
  return (globalForDb.quizDb ??= drizzle(
    postgres(serverEnv().DATABASE_URL, { prepare: false, max: 5 }),
    { schema },
  ));
}

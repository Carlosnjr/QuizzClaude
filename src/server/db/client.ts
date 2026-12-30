import "server-only";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { serverEnv } from "@/env";
import * as schema from "./schema";
import { databaseSsl } from "./ssl";

const globalForDb = globalThis as unknown as {
  quizDb?: PostgresJsDatabase<typeof schema>;
};

/** Esta conexão ignora a RLS: quem a usa precisa conferir o dono do recurso. */
export function getDb() {
  const url = serverEnv().DATABASE_URL;
  // prepare: false é exigido pelo pooler do Supabase em modo transação.
  return (globalForDb.quizDb ??= drizzle(
    postgres(url, { prepare: false, max: 5, ssl: databaseSsl(url) }),
    { schema },
  ));
}

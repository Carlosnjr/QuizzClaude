import { createClient } from "@supabase/supabase-js";
import postgres from "postgres";
import { afterAll, beforeAll, expect, it } from "vitest";
import { parseServerEnv, type ServerEnv } from "@/env";
import { databaseSsl } from "@/server/db/ssl";

let env: ServerEnv;
let sql: postgres.Sql;

beforeAll(() => {
  env = parseServerEnv(process.env);
  if (env.APP_ENV !== "development") throw new Error("Estes testes só rodam em desenvolvimento");
  sql = postgres(env.DATABASE_URL, { prepare: false, max: 1, ssl: databaseSsl(env.DATABASE_URL) });
});
afterAll(() => sql?.end());

it("a chave pública não lê nenhuma tabela do projeto real", async () => {
  const tables = await sql<{ relname: string; relrowsecurity: boolean }[]>`
    select relname, relrowsecurity from pg_class
    where relnamespace = 'public'::regnamespace and relkind = 'r'`;
  expect(tables.length).toBeGreaterThanOrEqual(9);

  const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  const results = await Promise.all(
    tables.map(async ({ relname, relrowsecurity }) => {
      const { data, error } = await supabase.from(relname).select("*").limit(1);
      return { relname, relrowsecurity, blocked: data === null && error !== null };
    }),
  );
  for (const r of results) expect(r).toEqual({ relname: r.relname, relrowsecurity: true, blocked: true });
});

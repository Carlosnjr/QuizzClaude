import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import * as schema from "@/server/db/schema";

/** Reproduz o que o Supabase já oferece, inclusive as permissões padrão concedidas à API. */
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key default gen_random_uuid(), email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  grant usage on schema public, auth to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
  alter default privileges in schema public grant execute on functions to anon, authenticated;
`;

export async function createTestDb() {
  const client = new PGlite();
  await client.exec(SUPABASE_STUB);
  const db = drizzle(client, { schema });
  await migrate(db, { migrationsFolder: "supabase/migrations" });

  return {
    db,
    client,
    async createUser() {
      const { rows } = await client.query<{ id: string }>(
        "insert into auth.users default values returning id",
      );
      return rows[0].id;
    },
    /** Executa SQL como um papel exposto pela API do Supabase. */
    async queryAs(role: "anon" | "authenticated", statement: string, userId = "") {
      return client.transaction(async (tx) => {
        await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [userId]);
        await tx.exec(`set local role ${role}`);
        return tx.query(statement);
      });
    },
  };
}

export type TestDb = Awaited<ReturnType<typeof createTestDb>>;

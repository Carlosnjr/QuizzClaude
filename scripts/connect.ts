import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/server/db/schema";
import { databaseSsl } from "../src/server/db/ssl";

/** Conexão curta para os scripts de linha de comando. */
export function connect() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Defina DATABASE_URL em .env.local");
  const client = postgres(url, { prepare: false, max: 1, ssl: databaseSsl(url) });
  return { db: drizzle(client, { schema }), close: () => client.end() };
}

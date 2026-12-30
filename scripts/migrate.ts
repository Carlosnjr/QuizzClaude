import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { databaseSsl } from "../src/server/db/ssl.ts";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("Defina DATABASE_URL em .env.local");

const client = postgres(url, { prepare: false, max: 1, ssl: databaseSsl(url) });
try {
  await migrate(drizzle(client), { migrationsFolder: "supabase/migrations" });
  console.log("Migrações aplicadas.");
} finally {
  await client.end();
}

import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { afterAll, beforeAll, expect, it } from "vitest";
import { parseServerEnv } from "@/env";
import * as schema from "@/server/db/schema";
import { databaseSsl } from "@/server/db/ssl";
import { getCurrentGame, startGame, submitAnswer } from "@/server/games";

// O PGlite tem conexão única: envios de fato simultâneos só se testam no Postgres real.
const owner = { guestHash: `cloud-${randomBytes(8).toString("hex")}` };
let sql: postgres.Sql;
let db: PostgresJsDatabase<typeof schema>;

beforeAll(async () => {
  const env = parseServerEnv(process.env);
  if (env.APP_ENV !== "development") throw new Error("Estes testes só rodam em desenvolvimento");
  sql = postgres(env.DATABASE_URL, { prepare: false, max: 5, ssl: databaseSsl(env.DATABASE_URL) });
  db = drizzle(sql, { schema });
  await Promise.all(Array.from({ length: 5 }, () => sql`select 1`));
});
afterAll(async () => {
  await db.delete(schema.games).where(eq(schema.games.guestTokenHash, owner.guestHash));
  await sql.end();
});

it("inícios e envios simultâneos não duplicam nem se contradizem", async () => {
  const starts = await Promise.all(Array.from({ length: 4 }, () => startGame(db, owner, { locale: "pt" })));
  expect(starts.toSorted()).toEqual(["has_current", "has_current", "has_current", "started"]);

  const { gameId } = (await getCurrentGame(db, owner, "pt"))!;
  const results = await Promise.all(
    [true, false, true, false].map((answer) =>
      submitAnswer(db, owner, { gameId, position: 1, answer, locale: "pt" }),
    ),
  );
  expect(results[0]).not.toBeNull();
  for (const result of results) expect(result).toEqual(results[0]);
  expect((await getCurrentGame(db, owner, "pt"))!.position).toBe(2);

  const times: number[] = [];
  for (let position = 2; position <= 8; position++) {
    const begin = performance.now();
    await submitAnswer(db, owner, { gameId, position, answer: true, locale: "pt" });
    times.push(performance.now() - begin);
  }
  const ping = performance.now();
  await sql`select 1`;
  console.log(`submitAnswer: ${times.map(Math.round).join(", ")} ms; ida e volta ao banco: ${Math.round(performance.now() - ping)} ms`);
});

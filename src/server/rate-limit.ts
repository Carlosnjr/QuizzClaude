import { createHmac } from "node:crypto";
import { lt, sql } from "drizzle-orm";
import { rateLimits } from "./db/schema";
import type { Db } from "./db/types";

const HOUR_MS = 3_600_000;
/** Alto de propósito, para não bloquear uma turma na mesma rede. */
export const GAMES_PER_HOUR = 200;

export const hashIp = (ip: string, secret: string) => createHmac("sha256", secret).update(ip).digest("hex");

/** Conta mais uma partida para o IP e informa se ela ainda cabe no limite da hora. */
export async function allowNewGame(db: Db, ipHash: string, now = new Date()): Promise<boolean> {
  const windowStart = new Date(Math.floor(now.getTime() / HOUR_MS) * HOUR_MS);
  const [row] = await db
    .insert(rateLimits)
    .values({ ipHash, windowStart })
    .onConflictDoUpdate({
      target: [rateLimits.ipHash, rateLimits.windowStart],
      set: { count: sql`${rateLimits.count} + 1` },
    })
    .returning({ count: rateLimits.count });
  return row.count <= GAMES_PER_HOUR;
}

export const deleteOldRateLimits = (db: Db, now = new Date()) =>
  db.delete(rateLimits).where(lt(rateLimits.windowStart, new Date(now.getTime() - 24 * HOUR_MS)));

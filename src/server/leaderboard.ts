import { sql } from "drizzle-orm";
import { weekStart } from "@/domain/dates";
import type { Db } from "./db/types";

export type Period = "weekly" | "all_time";
export type LeaderboardRow = { position: number; nickname: string; score: number; isMe: boolean };

const TOP = 50;

/** Os 50 primeiros e, se estiver fora deles, a própria pessoa (RN13). Só expõe o apelido (RN14). */
export async function getLeaderboard(
  db: Db,
  period: Period,
  userId: string | null,
  now = new Date(),
): Promise<LeaderboardRow[]> {
  const since = (period === "weekly" ? weekStart(now) : new Date(0)).toISOString();
  const isMe = sql<boolean>`coalesce(l.user_id = ${userId}::uuid, false)`;
  return db
    .select({
      position: sql<number>`l.position::int`,
      nickname: sql<string>`l.nickname`,
      score: sql<number>`l.score::int`,
      isMe,
    })
    .from(sql`public.get_leaderboard(${since}::timestamptz) as l`)
    .where(sql`l.position <= ${TOP} or ${isMe}`)
    .orderBy(sql`l.position`);
}

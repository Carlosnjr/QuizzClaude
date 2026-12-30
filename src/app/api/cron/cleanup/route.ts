import { timingSafeEqual } from "node:crypto";
import { serverEnv } from "@/env";
import { getDb } from "@/server/db/client";
import { deleteOldGuestGames } from "@/server/games";
import { deleteOldRateLimits } from "@/server/rate-limit";

/** Limpeza diária chamada pela Vercel (vercel.json). */
export async function GET(request: Request) {
  const secret = serverEnv().CRON_SECRET;
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  if (!secret || received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return new Response(null, { status: 401 });
  }
  const deletedGames = await deleteOldGuestGames(getDb());
  await deleteOldRateLimits(getDb());
  return Response.json({ deletedGames });
}

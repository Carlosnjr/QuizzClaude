"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { serverEnv } from "@/env";
import { redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getDb } from "../db/client";
import * as games from "../games";
import { allowNewGame, hashIp } from "../rate-limit";
import { getOrCreateOwner, getOwner } from "../session";

const localeSchema = z.enum(routing.locales);

async function clientIp() {
  const h = await headers();
  // A Vercel preenche x-real-ip; o navegador não consegue forjá-lo.
  return h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
}

/** Inicia a partida e abre /play. Havendo uma em andamento, só a troca se a pessoa confirmou. */
export async function startGame(rawLocale: string, abandonCurrent: boolean) {
  const locale = localeSchema.parse(rawLocale);
  const db = getDb();
  const owner = await getOrCreateOwner();
  // Retomar uma partida não consome o limite.
  if (abandonCurrent !== true && (await games.getCurrentGame(db, owner, locale))) {
    return redirect({ href: "/play", locale });
  }
  const allowed = await allowNewGame(db, hashIp(await clientIp(), serverEnv().IP_HASH_SECRET));
  const result = allowed
    ? await games.startGame(db, owner, { locale, abandonCurrent: abandonCurrent === true })
    : "rate_limited";
  const failed = result === "rate_limited" || result === "not_enough_questions";
  redirect({ href: failed ? { pathname: "/play", query: { error: result } } : "/play", locale });
}

const answerSchema = z.object({
  gameId: z.uuid(),
  position: z.number().int().min(1).max(20),
  answer: z.boolean(),
  locale: localeSchema,
});

export async function submitAnswer(input: z.input<typeof answerSchema>) {
  const parsed = answerSchema.safeParse(input);
  const owner = await getOwner();
  if (!parsed.success || !owner) return null;
  return games.submitAnswer(getDb(), owner, parsed.data);
}

const reportSchema = z.object({
  gameId: z.uuid(),
  questionId: z.uuid(),
  message: z.string().trim().min(1).max(500),
});

export async function reportQuestion(input: z.input<typeof reportSchema>): Promise<boolean> {
  const parsed = reportSchema.safeParse(input);
  const owner = await getOwner();
  if (!parsed.success || !owner) return false;
  return games.reportQuestion(getDb(), owner, parsed.data);
}

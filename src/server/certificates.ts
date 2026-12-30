import { randomBytes } from "node:crypto";
import { and, eq, lt, or } from "drizzle-orm";
import { earnsCertificate } from "@/domain/scoring";
import type { Locale } from "@/i18n/routing";
import { certificates, games } from "./db/schema";
import type { Db } from "./db/types";

export type Certificate = {
  code: string;
  displayName: string;
  score: number;
  locale: Locale;
  issuedAt: Date;
};

const publicFields = {
  code: certificates.code,
  displayName: certificates.displayName,
  score: certificates.score,
  locale: certificates.locale,
  issuedAt: certificates.issuedAt,
};

/**
 * Um certificado por pessoa: só uma pontuação maior o substitui, e o código não muda (RN21).
 * Reemitir com a mesma partida corrige o nome.
 */
export async function issueCertificate(
  db: Db,
  userId: string,
  input: { gameId: string; displayName: string; locale: Locale },
): Promise<string | null> {
  const [game] = await db
    .select({ score: games.score })
    .from(games)
    .where(and(eq(games.id, input.gameId), eq(games.userId, userId), eq(games.status, "completed")));
  if (!game?.score || !earnsCertificate(game.score)) return null;

  const values = { ...input, score: game.score, issuedAt: new Date() };
  await db
    .insert(certificates)
    .values({ ...values, userId, code: randomBytes(12).toString("base64url") })
    .onConflictDoUpdate({
      target: certificates.userId,
      set: values,
      setWhere: or(lt(certificates.score, game.score), eq(certificates.gameId, input.gameId)),
    });
  return (await getUserCertificate(db, userId))!.code;
}

export async function getUserCertificate(db: Db, userId: string): Promise<Certificate | null> {
  const [row] = await db.select(publicFields).from(certificates).where(eq(certificates.userId, userId));
  return row ?? null;
}

export async function getCertificate(db: Db, code: string): Promise<Certificate | null> {
  const [row] = await db.select(publicFields).from(certificates).where(eq(certificates.code, code));
  return row ?? null;
}

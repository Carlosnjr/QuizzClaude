import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getDb } from "./db/client";
import { profiles } from "./db/schema";
import { claimGuestGames, GUEST_DAYS, type Owner } from "./games";
import { getSupabase } from "./supabase";

const GUEST_COOKIE = "quiz_guest";

export type User = { id: string; nickname: string | null; role: "player" | "admin" };

/** Usuário logado, com a sessão verificada e o perfil lido do banco. */
export const getUser = cache(async (): Promise<User | null> => {
  const store = await cookies();
  // Evita uma chamada ao Supabase para quem claramente não tem sessão.
  if (!store.getAll().some(({ name }) => name.startsWith("sb-"))) return null;
  const { data } = await (await getSupabase()).auth.getClaims();
  const id = data?.claims.sub;
  if (!id) return null;
  const [user] = await getDb()
    .select({ id: profiles.id, nickname: profiles.nickname, role: profiles.role })
    .from(profiles)
    .where(eq(profiles.id, id));
  return user ?? null;
});

/** Toda página e operação de admin passa por aqui. Responde 404 para não confirmar que a área existe. */
export async function requireAdmin(): Promise<User> {
  const user = await getUser();
  if (user?.role !== "admin") notFound();
  return user;
}

// O banco guarda só o hash: quem lê o banco não consegue se passar pelo visitante.
const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

async function guestHash(): Promise<string | null> {
  const token = (await cookies()).get(GUEST_COOKIE)?.value;
  return token ? hashToken(token) : null;
}

export async function getOwner(): Promise<Owner | null> {
  const user = await getUser();
  if (user) return { userId: user.id };
  const hash = await guestHash();
  return hash ? { guestHash: hash } : null;
}

/** Só em actions: cria o visitante ou renova o prazo do cookie. */
export async function getOrCreateOwner(): Promise<Owner> {
  const user = await getUser();
  if (user) {
    await claimGuest(user.id);
    return { userId: user.id };
  }
  const store = await cookies();
  const token = store.get(GUEST_COOKIE)?.value ?? randomBytes(32).toString("base64url");
  store.set(GUEST_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: GUEST_DAYS * 86_400,
  });
  return { guestHash: hashToken(token) };
}

/** Só em actions e rotas. O cookie sai apenas se o vínculo der certo, para permitir nova tentativa. */
export async function claimGuest(userId: string): Promise<void> {
  const hash = await guestHash();
  if (!hash) return;
  await claimGuestGames(getDb(), userId, hash);
  (await cookies()).delete(GUEST_COOKIE);
}

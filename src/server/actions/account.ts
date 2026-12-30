"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { redirect as redirectExternal } from "next/navigation";
import { z } from "zod";
import { nicknameSchema } from "@/domain/nickname";
import { serverEnv } from "@/env";
import { redirect } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import * as certificates from "../certificates";
import { getDb } from "../db/client";
import { profiles } from "../db/schema";
import { getUser } from "../session";
import { getSupabase, getSupabaseAdmin } from "../supabase";

const localeSchema = z.enum(routing.locales);

export async function signInWithGoogle(rawLocale: string) {
  const locale = localeSchema.parse(rawLocale);
  const callback = new URL("/auth/callback", serverEnv().NEXT_PUBLIC_SITE_URL);
  callback.searchParams.set("locale", locale);
  const { data, error } = await (await getSupabase()).auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: callback.toString() },
  });
  if (error || !data.url) return redirect({ href: { pathname: "/profile", query: { error: "login" } }, locale });
  redirectExternal(data.url);
}

export async function signOut(rawLocale: string) {
  const locale = localeSchema.parse(rawLocale);
  await (await getSupabase()).auth.signOut({ scope: "local" });
  redirect({ href: "/", locale });
}

export type NicknameState = { error?: "invalid" | "taken" | "unauthorized"; saved?: boolean };

export async function updateNickname(_: NicknameState, form: FormData): Promise<NicknameState> {
  const user = await getUser();
  if (!user) return { error: "unauthorized" };
  const nickname = nicknameSchema.safeParse(form.get("nickname"));
  if (!nickname.success) return { error: "invalid" };
  try {
    await getDb().update(profiles).set({ nickname: nickname.data }).where(eq(profiles.id, user.id));
  } catch (error) {
    if (isUniqueViolation(error)) return { error: "taken" };
    throw error;
  }
  refresh();
  return { saved: true };
}

function isUniqueViolation(error: unknown): boolean {
  const code = (e: unknown) => (typeof e === "object" && e !== null && "code" in e ? e.code : undefined);
  // O Drizzle embrulha o erro do driver em `cause`.
  return code(error) === "23505" || (error instanceof Error && code(error.cause) === "23505");
}

/** Remove a conta no Supabase; perfil, partidas, conquistas e certificado saem em cascata. */
export async function deleteAccount(rawLocale: string, form: FormData) {
  const locale = localeSchema.parse(rawLocale);
  const user = await getUser();
  if (!user || form.get("confirm") !== "on") return redirect({ href: "/profile", locale });
  const { error } = await getSupabaseAdmin().auth.admin.deleteUser(user.id);
  if (error) throw new Error("Não foi possível excluir a conta");
  await (await getSupabase()).auth.signOut({ scope: "local" });
  redirect({ href: "/", locale });
}

const certificateSchema = z.object({
  gameId: z.uuid(),
  displayName: z.string().trim().min(2).max(60),
  locale: localeSchema,
});
export type CertificateState = { error?: "invalid" | "not_eligible" };

export async function issueCertificate(_: CertificateState, form: FormData): Promise<CertificateState> {
  const parsed = certificateSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: "invalid" };
  const user = await getUser();
  const code = user && (await certificates.issueCertificate(getDb(), user.id, parsed.data));
  if (!code) return { error: "not_eligible" };
  return redirect({ href: `/certificate/${code}`, locale: parsed.data.locale });
}

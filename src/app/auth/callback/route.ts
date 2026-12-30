import { hasLocale } from "next-intl";
import { NextResponse, type NextRequest } from "next/server";
import { serverEnv } from "@/env";
import { routing } from "@/i18n/routing";
import { claimGuest } from "@/server/session";
import { getSupabase } from "@/server/supabase";

/** Retorno do Google: troca o código pela sessão e vincula as partidas do visitante. */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const requested = params.get("locale");
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  // O destino é sempre o próprio site: nada da URL recebida decide para onde ir.
  const to = (path: string) => NextResponse.redirect(new URL(`/${locale}${path}`, serverEnv().NEXT_PUBLIC_SITE_URL));

  const code = params.get("code");
  if (!code) return to("/profile?error=login");
  const { data, error } = await (await getSupabase()).auth.exchangeCodeForSession(code);
  if (error) return to("/profile?error=login");

  try {
    await claimGuest(data.user.id);
  } catch (cause) {
    // O cookie do visitante continua lá: o vínculo é tentado de novo ao iniciar uma partida.
    console.error("Falha ao vincular partidas do visitante", cause);
  }
  return to("/profile");
}

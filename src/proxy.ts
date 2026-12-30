import { createServerClient, type CookieOptions } from "@supabase/ssr";
import createMiddleware from "next-intl/middleware";
import type { NextRequest } from "next/server";
import { routing } from "./i18n/routing";

const handleLocale = createMiddleware(routing);

export async function proxy(request: NextRequest) {
  const updated: { name: string; value: string; options: CookieOptions }[] = [];
  let noCache: Record<string, string> = {};
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  // Renova a sessão antes de tratar o idioma, para a página já receber os cookies novos.
  if (url && key && request.cookies.getAll().some(({ name }) => name.startsWith("sb-"))) {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(items, headers) {
          for (const item of items) request.cookies.set(item.name, item.value);
          updated.push(...items);
          noCache = { ...noCache, ...headers };
        },
      },
    });
    await supabase.auth.getClaims();
  }

  const response = handleLocale(request);
  for (const { name, value, options } of updated) response.cookies.set(name, value, options);
  for (const [name, value] of Object.entries(noCache)) response.headers.set(name, value);
  return response;
}

export const config = {
  // Ignora APIs, o retorno do login, arquivos internos e caminhos com ponto (arquivos estáticos).
  matcher: "/((?!api/|auth/|_next|_vercel|.*\\..*).*)",
};

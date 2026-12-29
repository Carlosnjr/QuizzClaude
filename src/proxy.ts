import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";

export const proxy = createMiddleware(routing);

export const config = {
  // Ignora APIs, arquivos internos e caminhos com ponto (arquivos estáticos).
  matcher: "/((?!api|_next|_vercel|.*\\..*).*)",
};

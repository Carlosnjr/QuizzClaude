"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { routing, type Locale } from "@/i18n/routing";
import "./globals.css";

// Substitui o layout raiz, então não há NextIntlClientProvider: os textos ficam aqui.
const TEXTS: Record<Locale, { lang: string; title: string; description: string; retry: string }> = {
  pt: {
    lang: "pt-BR",
    title: "Algo deu errado",
    description: "Não foi possível carregar a página. Tente novamente em instantes.",
    retry: "Tentar novamente",
  },
  en: {
    lang: "en",
    title: "Something went wrong",
    description: "The page could not be loaded. Please try again in a moment.",
    retry: "Try again",
  },
};

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const segment = usePathname()?.split("/")[1];
  const t = TEXTS[routing.locales.find((locale) => locale === segment) ?? routing.defaultLocale];

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang={t.lang}>
      <body>
        <title>{t.title}</title>
        <main className="mx-auto w-full max-w-3xl px-4 py-12 sm:py-16">
          <div role="alert">
            <h1 className="text-3xl font-semibold tracking-tight">{t.title}</h1>
            <p className="text-muted-foreground mt-3">{t.description}</p>
            <button
              type="button"
              onClick={() => retry()}
              className="bg-primary text-primary-foreground mt-6 cursor-pointer rounded-md px-4 py-2 font-medium"
            >
              {t.retry}
            </button>
          </div>
        </main>
      </body>
    </html>
  );
}

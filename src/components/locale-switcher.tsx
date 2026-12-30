"use client";

import { useLocale, useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/utils";

const NAMES = { pt: "Português", en: "English" } as const;

export function LocaleSwitcher() {
  const t = useTranslations("Header");

  return (
    <nav aria-label={t("language")} className="flex gap-1 text-sm">
      {/* O Suspense mantém as páginas estáticas: os parâmetros da URL só existem no navegador. */}
      <Suspense fallback={<LocaleLinks search="" />}>
        <LocaleLinksWithSearch />
      </Suspense>
    </nav>
  );
}

function LocaleLinksWithSearch() {
  return <LocaleLinks search={useSearchParams().toString()} />;
}

function LocaleLinks({ search }: { search: string }) {
  const current = useLocale();
  const pathname = usePathname();

  return routing.locales.map((locale) => (
    <Link
      key={locale}
      href={search ? `${pathname}?${search}` : pathname}
      locale={locale}
      lang={locale === "pt" ? "pt-BR" : "en"}
      aria-current={locale === current ? "true" : undefined}
      className={cn(
        "rounded-md px-2 py-2 sm:px-3",
        locale === current
          ? "bg-muted font-semibold"
          : "text-muted-foreground hover:text-foreground",
      )}
    >
      {NAMES[locale]}
    </Link>
  ));
}

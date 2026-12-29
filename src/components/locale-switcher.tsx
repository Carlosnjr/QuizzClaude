"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/utils";

const NAMES = { pt: "Português", en: "English" } as const;

export function LocaleSwitcher() {
  const t = useTranslations("Header");
  const current = useLocale();
  const pathname = usePathname();

  return (
    <nav aria-label={t("language")} className="flex gap-1 text-sm">
      {routing.locales.map((locale) => (
        <Link
          key={locale}
          href={pathname}
          locale={locale}
          lang={locale === "pt" ? "pt-BR" : "en"}
          aria-label={NAMES[locale]}
          aria-current={locale === current ? "true" : undefined}
          className={cn(
            "rounded-md px-3 py-2 uppercase",
            locale === current
              ? "bg-muted font-semibold"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {locale}
        </Link>
      ))}
    </nav>
  );
}

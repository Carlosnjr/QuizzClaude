import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "./locale-switcher";

export function SiteHeader() {
  const t = useTranslations();
  return (
    <header className="border-b">
      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-x-4 px-4 py-2">
        <Link href="/" aria-label={t("Header.home")} className="py-2 font-semibold">
          {t("Metadata.title")}
        </Link>
        <LocaleSwitcher />
        <nav aria-label={t("Header.menu")} className="-mx-2 flex w-full gap-1 text-sm">
          {(["play", "ranking", "profile"] as const).map((page) => (
            <Link
              key={page}
              href={`/${page}`}
              className="text-muted-foreground hover:text-foreground rounded-md px-2 py-2"
            >
              {t(`Header.${page}`)}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

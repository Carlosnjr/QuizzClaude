import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { LocaleSwitcher } from "./locale-switcher";

export function SiteHeader() {
  const t = useTranslations();
  return (
    <header className="border-b">
      <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4">
        <Link href="/" aria-label={t("Header.home")} className="py-2 font-semibold">
          {t("Metadata.title")}
        </Link>
        <LocaleSwitcher />
      </div>
    </header>
  );
}

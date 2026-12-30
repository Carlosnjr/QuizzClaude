import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export function SiteFooter() {
  const t = useTranslations("Footer");
  return (
    <footer className="border-t">
      <div className="text-muted-foreground mx-auto flex max-w-3xl flex-wrap justify-between gap-x-6 gap-y-2 px-4 py-6 text-sm">
        <p>{t("independent")}</p>
        <Link href="/privacy" className="underline underline-offset-4">
          {t("privacy")}
        </Link>
      </div>
    </footer>
  );
}

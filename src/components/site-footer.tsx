import { useTranslations } from "next-intl";

export function SiteFooter() {
  const t = useTranslations("Footer");
  return (
    <footer className="border-t">
      <p className="text-muted-foreground mx-auto max-w-3xl px-4 py-6 text-sm">
        {t("independent")}
      </p>
    </footer>
  );
}

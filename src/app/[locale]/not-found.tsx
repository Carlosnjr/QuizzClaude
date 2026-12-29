import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

export default function NotFound() {
  const t = useTranslations("NotFound");
  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">{t("title")}</h1>
      <p className="text-muted-foreground mt-3">{t("description")}</p>
      <Link
        href="/"
        className="text-primary mt-6 inline-block py-2 font-medium underline underline-offset-4"
      >
        {t("back")}
      </Link>
    </>
  );
}

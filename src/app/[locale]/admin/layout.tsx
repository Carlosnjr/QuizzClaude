import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireAdmin } from "@/server/session";

export const metadata: Metadata = { robots: { index: false } };

/** Só a navegação: cada página também chama requireAdmin, pois o layout não protege as páginas. */
export default async function AdminLayout({ children }: LayoutProps<"/[locale]/admin">) {
  await requireAdmin();
  const t = await getTranslations("Admin");
  return (
    <>
      <nav aria-label={t("title")} className="mb-8 flex flex-wrap gap-4 border-b pb-3">
        <Link href="/admin" className="py-2">{t("metrics")}</Link>
        <Link href="/admin/questions" className="py-2">{t("questions")}</Link>
        <Link href="/admin/reports" className="py-2">{t("reports")}</Link>
      </nav>
      {children}
    </>
  );
}

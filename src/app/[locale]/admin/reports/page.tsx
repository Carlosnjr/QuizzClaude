import { getFormatter, getTranslations } from "next-intl/server";
import { SubmitButton } from "@/components/submit-button";
import { Link } from "@/i18n/navigation";
import { setReportStatus } from "@/server/actions/admin";
import { listReports } from "@/server/admin";
import { getDb } from "@/server/db/client";
import { requireAdmin } from "@/server/session";

export default async function ReportsPage({ searchParams }: PageProps<"/[locale]/admin/reports">) {
  await requireAdmin();
  const status = (await searchParams).status === "resolved" ? "resolved" : "open";
  const [t, format, reports] = await Promise.all([
    getTranslations("Admin"),
    getFormatter(),
    listReports(getDb(), status),
  ]);

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">{t("reports")}</h1>
      <nav aria-label={t("status")} className="mt-4 flex gap-4">
        {(["open", "resolved"] as const).map((value) => (
          <Link
            key={value}
            href={{ pathname: "/admin/reports", query: { status: value } }}
            aria-current={value === status ? "page" : undefined}
            className={value === status ? "py-2 font-semibold" : "py-2 underline underline-offset-4"}
          >
            {t(value)}
          </Link>
        ))}
      </nav>
      {reports.length === 0 && <p className="mt-6">{t("empty")}</p>}
      <ul className="mt-4 divide-y">
        {reports.map((report) => (
          <li key={report.id} className="space-y-2 py-5">
            <p className="text-muted-foreground text-sm">
              {format.dateTime(report.createdAt, { dateStyle: "medium", timeStyle: "short" })}
            </p>
            <p className="font-medium">{report.statement}</p>
            <p className="break-words whitespace-pre-wrap">{report.message}</p>
            <div className="flex flex-wrap items-center gap-4">
              <form action={setReportStatus.bind(null, report.id, status === "open" ? "resolved" : "open")}>
                <SubmitButton variant="outline">{t(status === "open" ? "resolve" : "reopen")}</SubmitButton>
              </form>
              <Link href={`/admin/questions/${report.questionId}`} className="text-primary underline underline-offset-4">
                {t("viewQuestion")}
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

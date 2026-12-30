import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getMetrics, getQuestionAccuracy } from "@/server/admin";
import { getDb } from "@/server/db/client";
import { requireAdmin } from "@/server/session";

export default async function AdminPage() {
  await requireAdmin();
  const [t, format, m, accuracy] = await Promise.all([
    getTranslations("Admin"),
    getFormatter(),
    getMetrics(getDb()),
    getQuestionAccuracy(getDb()),
  ]);
  const percent = (part: number, total: number) =>
    total === 0 ? t("noData") : format.number(part / total, { style: "percent", maximumFractionDigits: 0 });
  const metrics = [
    { label: t("completion"), value: percent(m.completed, m.started), goal: "≥ 60%" },
    { label: t("returning"), value: percent(m.returning, m.players), goal: "≥ 30%" },
    {
      label: t("evolution"),
      value:
        m.evolution === null
          ? t("noData")
          : format.number(m.evolution, { signDisplay: "exceptZero", maximumFractionDigits: 1 }),
      goal: "≥ +2",
    },
    { label: t("conversion"), value: percent(m.converted, m.guests), goal: "≥ 25%" },
  ];

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">{t("metrics")}</h1>
      <dl className="mt-6 grid gap-4 sm:grid-cols-2">
        {metrics.map(({ label, value, goal }) => (
          <div key={label} className="rounded-lg border p-4">
            <dt className="text-muted-foreground text-sm">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold">{value}</dd>
            <dd className="text-muted-foreground text-sm">{t("goal", { goal })}</dd>
          </div>
        ))}
      </dl>

      <h2 className="mt-12 text-xl font-semibold">{t("accuracy")}</h2>
      <p className="text-muted-foreground mt-1 text-sm">{t("accuracyNote")}</p>
      {accuracy.length === 0 ? (
        <p className="mt-4">{t("empty")}</p>
      ) : (
        <table className="mt-4 w-full text-left text-sm">
          <thead className="border-b">
            <tr>
              <th scope="col" className="py-2">{t("statement")}</th>
              <th scope="col" className="px-2 py-2 text-right">{t("answers")}</th>
              <th scope="col" className="py-2 text-right">{t("rate")}</th>
            </tr>
          </thead>
          <tbody>
            {accuracy.map((q) => (
              <tr key={q.id} className="border-b align-top">
                <td className="py-2">
                  <Link href={`/admin/questions/${q.id}`} className="underline underline-offset-4">
                    {q.statement}
                  </Link>
                </td>
                <td className="px-2 py-2 text-right tabular-nums">{q.answers}</td>
                <td className="py-2 text-right tabular-nums">{percent(q.correct, q.answers)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}

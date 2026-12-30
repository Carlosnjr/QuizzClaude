import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { LEVELS } from "@/domain/quiz";
import { Link } from "@/i18n/navigation";
import { listQuestions, QUESTION_STATUSES } from "@/server/admin";
import { getDb } from "@/server/db/client";
import { requireAdmin } from "@/server/session";

export default async function QuestionsPage({ searchParams }: PageProps<"/[locale]/admin/questions">) {
  await requireAdmin();
  const params = await searchParams;
  const status = QUESTION_STATUSES.find((s) => s === params.status);
  const level = LEVELS.find((l) => l === params.level);
  const [t, levels, topics, play, rows] = await Promise.all([
    getTranslations("Admin"),
    getTranslations("Levels"),
    getTranslations("Topics"),
    getTranslations("Play"),
    listQuestions(getDb(), { status, level }),
  ]);

  return (
    <>
      <h1 className="text-3xl font-semibold tracking-tight">{t("questions")}</h1>
      <form className="mt-6 flex flex-wrap items-end gap-3">
        <label className="text-sm font-medium">
          {t("status")}
          <select name="status" defaultValue={status ?? ""} className="mt-1 block min-h-11 rounded-md border px-2">
            <option value="">{t("all")}</option>
            {QUESTION_STATUSES.map((s) => (
              <option key={s} value={s}>{t(s)}</option>
            ))}
          </select>
        </label>
        <label className="text-sm font-medium">
          {t("level")}
          <select name="level" defaultValue={level ?? ""} className="mt-1 block min-h-11 rounded-md border px-2">
            <option value="">{t("all")}</option>
            {LEVELS.map((l) => (
              <option key={l} value={l}>{levels(`${l}.name`)}</option>
            ))}
          </select>
        </label>
        <Button type="submit" variant="outline">{t("filter")}</Button>
      </form>

      <p className="text-muted-foreground mt-6 text-sm">{t("count", { count: rows.length })}</p>
      <ul className="mt-2 divide-y border-y">
        {rows.map((q) => (
          <li key={q.id} className="py-4">
            <Link href={`/admin/questions/${q.id}`} className="font-medium underline underline-offset-4">
              {q.statement ?? q.id}
            </Link>
            <p className="text-muted-foreground mt-1 text-sm">
              {[t(q.status), levels(`${q.level}.name`), topics(q.topic), play(q.answer ? "true" : "false")].join(" · ")}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}

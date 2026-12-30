import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { z } from "zod";
import { QuestionForm } from "@/components/admin/question-form";
import { Link } from "@/i18n/navigation";
import { getQuestion } from "@/server/admin";
import { getDb } from "@/server/db/client";
import { requireAdmin } from "@/server/session";

export default async function QuestionPage({ params }: PageProps<"/[locale]/admin/questions/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const found = z.uuid().safeParse(id).success ? await getQuestion(getDb(), id) : null;
  if (!found) notFound();
  const t = await getTranslations("Admin");
  const { level, topic, answer, sourceUrl, status } = found.question;

  return (
    <>
      <Link href="/admin/questions" className="text-primary inline-block py-2 underline underline-offset-4">
        {t("back")}
      </Link>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">{t("edit")}</h1>
      <QuestionForm question={{ id, level, topic, answer, sourceUrl, status, pt: found.pt, en: found.en }} />
    </>
  );
}

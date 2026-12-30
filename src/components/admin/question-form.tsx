"use client";

import { useTranslations } from "next-intl";
import { useActionState, type ReactNode } from "react";
import { LEVELS, TOPICS, type Level, type Topic } from "@/domain/quiz";
import { changeStatus, saveQuestion, type SaveState } from "@/server/actions/admin";
import { SubmitButton } from "../submit-button";

type Translation = { statement: string; explanation: string } | null;
export type EditableQuestion = {
  id: string;
  level: Level;
  topic: Topic;
  answer: boolean;
  sourceUrl: string;
  status: Status;
  pt: Translation;
  en: Translation;
};
const STATUSES = ["draft", "in_review", "published", "archived"] as const;
type Status = (typeof STATUSES)[number];

const field = "mt-1 block min-h-11 w-full rounded-md border px-3 py-2 font-normal";

function Message({ state }: { state: SaveState }) {
  const t = useTranslations("Admin");
  if (!state.status) return null;
  return state.status === "saved" ? (
    <p role="status" className="text-success">{t("saved")}</p>
  ) : (
    <p role="alert" className="text-danger">{t(state.status)}</p>
  );
}

function Select({ name, label, value, children }: { name: string; label: string; value: string; children: ReactNode }) {
  return (
    <label className="font-medium">
      {label}
      <select name={name} defaultValue={value} className={field}>
        {children}
      </select>
    </label>
  );
}

export function QuestionForm({ question }: { question: EditableQuestion }) {
  const t = useTranslations("Admin");
  const levels = useTranslations("Levels");
  const topics = useTranslations("Topics");
  const play = useTranslations("Play");
  const [saved, save] = useActionState(saveQuestion.bind(null, question.id), {});
  const [changed, change] = useActionState(changeStatus.bind(null, question.id), {});

  return (
    <>
      {/* A key recria os campos com os valores gravados depois de salvar. */}
      <form key={JSON.stringify(question)} action={save} className="mt-6 space-y-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <Select name="level" label={t("level")} value={question.level}>
            {LEVELS.map((l) => <option key={l} value={l}>{levels(`${l}.name`)}</option>)}
          </Select>
          <Select name="topic" label={t("topic")} value={question.topic}>
            {TOPICS.map((v) => <option key={v} value={v}>{topics(v)}</option>)}
          </Select>
          <Select name="answer" label={t("answer")} value={String(question.answer)}>
            <option value="true">{play("true")}</option>
            <option value="false">{play("false")}</option>
          </Select>
        </div>
        <label className="block font-medium">
          {t("sourceUrl")}
          <input type="url" name="sourceUrl" required defaultValue={question.sourceUrl} className={field} />
        </label>
        <div className="grid gap-6 sm:grid-cols-2">
          {(["pt", "en"] as const).map((locale) => (
            <fieldset key={locale} className="space-y-4">
              <legend className="mb-2 text-lg font-semibold">{t(locale === "pt" ? "portuguese" : "english")}</legend>
              <label className="block font-medium">
                {t("statement")}
                <textarea name={`${locale}.statement`} required maxLength={200} rows={4} defaultValue={question[locale]?.statement} className={field} />
              </label>
              <label className="block font-medium">
                {t("explanation")}
                <textarea name={`${locale}.explanation`} required maxLength={400} rows={6} defaultValue={question[locale]?.explanation} className={field} />
              </label>
            </fieldset>
          ))}
        </div>
        <SubmitButton>{t("save")}</SubmitButton>
      </form>
      <div className="mt-3"><Message state={saved} /></div>

      <form key={question.status} action={change} className="mt-10 space-y-3 border-t pt-6">
        <Select name="status" label={t("status")} value={question.status}>
          {STATUSES.map((s) => <option key={s} value={s}>{t(s)}</option>)}
        </Select>
        <p className="text-muted-foreground mt-2 text-sm">{t("publishNote")}</p>
        <SubmitButton variant="outline">{t("changeStatus")}</SubmitButton>
      </form>
      <div className="mt-3"><Message state={changed} /></div>
    </>
  );
}

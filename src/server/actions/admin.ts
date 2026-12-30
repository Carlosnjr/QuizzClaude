"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { questionContent } from "@/domain/question-content";
import * as admin from "../admin";
import { getDb } from "../db/client";
import { requireAdmin } from "../session";

export type SaveState = { status?: "saved" | "invalid" | "not_found" | "incomplete" };

export async function saveQuestion(id: string, _: SaveState, form: FormData): Promise<SaveState> {
  await requireAdmin();
  const text = (name: string) => form.get(name);
  const parsed = questionContent.safeParse({
    level: text("level"),
    topic: text("topic"),
    answer: text("answer") === "true",
    sourceUrl: text("sourceUrl"),
    translations: {
      pt: { statement: text("pt.statement"), explanation: text("pt.explanation") },
      en: { statement: text("en.statement"), explanation: text("en.explanation") },
    },
  });
  if (!parsed.success || !z.uuid().safeParse(id).success) return { status: "invalid" };
  const saved = await admin.updateQuestion(getDb(), id, parsed.data);
  refresh();
  return { status: saved ? "saved" : "not_found" };
}

export async function changeStatus(id: string, _: SaveState, form: FormData): Promise<SaveState> {
  const user = await requireAdmin();
  const status = z.enum(admin.QUESTION_STATUSES).safeParse(form.get("status"));
  if (!status.success || !z.uuid().safeParse(id).success) return { status: "invalid" };
  const result = await admin.setQuestionStatus(getDb(), user.id, id, status.data);
  refresh();
  return { status: result === "ok" ? "saved" : result };
}

export async function setReportStatus(id: string, status: "open" | "resolved") {
  await requireAdmin();
  const next = z.enum(["open", "resolved"]).parse(status);
  await admin.setReportStatus(getDb(), z.uuid().parse(id), next);
  refresh();
}

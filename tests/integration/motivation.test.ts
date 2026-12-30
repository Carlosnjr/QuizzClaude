import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  getMetrics,
  getQuestion,
  getQuestionAccuracy,
  importQuestions,
  listQuestions,
  setQuestionStatus,
  updateQuestion,
} from "@/server/admin";
import { getCertificate, issueCertificate } from "@/server/certificates";
import { games, profiles, questions, questionTranslations } from "@/server/db/schema";
import { getLeaderboard } from "@/server/leaderboard";
import { createTestDb, type TestDb } from "../helpers/db";
import { playGame, sampleQuestions } from "../helpers/quiz";

let t: TestDb;
beforeAll(async () => {
  t = await createTestDb();
});
afterAll(() => t.client.close());

const NOW = new Date("2026-12-30T15:00:00Z"); // quarta-feira

async function player(nickname: string | null) {
  const id = await t.createUser();
  await t.db.update(profiles).set({ nickname }).where(eq(profiles.id, id));
  return id;
}
const finished = (userId: string, score: number, advanced: number, intermediate: number, completedAt: string) =>
  t.db.insert(games).values({
    userId,
    locale: "pt",
    status: "completed",
    score,
    scoreAdvanced: advanced,
    scoreIntermediate: intermediate,
    completedAt: new Date(completedAt),
  });

describe("ranking", () => {
  it("melhor partida por pessoa, desempate na ordem certa e virada da semana (RN10 a RN12)", async () => {
    const [ana, bia, caio, duda, semApelido] = await Promise.all(
      ["Ana", "Bia", "Caio", "Duda", null].map(player),
    );
    await finished(ana, 10, 1, 1, "2026-12-29T12:00:00Z");
    await finished(ana, 15, 3, 3, "2026-12-29T13:00:00Z");
    await finished(bia, 15, 4, 0, "2026-12-29T14:00:00Z"); // mais no Avançado
    await finished(caio, 15, 3, 4, "2026-12-29T15:00:00Z"); // mais no Intermediário
    await finished(duda, 15, 3, 3, "2026-12-29T12:59:00Z"); // concluiu antes da Ana
    await finished(ana, 20, 5, 5, "2026-12-28T02:59:59Z"); // domingo: semana passada
    await finished(semApelido, 20, 5, 5, "2026-12-29T12:00:00Z");

    const weekly = await getLeaderboard(t.db, "weekly", ana, NOW);
    expect(weekly.map((r) => r.nickname)).toEqual(["Bia", "Caio", "Duda", "Ana"]);
    expect(weekly.map((r) => r.isMe)).toEqual([false, false, false, true]);
    // Só o apelido sai do servidor (RN14).
    expect(Object.keys(weekly[0]).sort()).toEqual(["isMe", "nickname", "position", "score"]);

    const allTime = await getLeaderboard(t.db, "all_time", null, NOW);
    expect(allTime[0]).toEqual({ position: 1, nickname: "Ana", score: 20, isMe: false });
  });

  it("mostra os 50 primeiros e a própria posição fora deles (RN13)", async () => {
    for (let i = 0; i < 55; i++) {
      await finished(await player(`p-${i}`), 14, 0, 0, "2026-12-29T12:00:00Z");
    }
    const last = await player("Ultima");
    await finished(last, 1, 0, 0, "2026-12-29T12:00:00Z");
    expect(await getLeaderboard(t.db, "weekly", null, NOW)).toHaveLength(50);
    const rows = await getLeaderboard(t.db, "weekly", last, NOW);
    expect(rows).toHaveLength(51);
    expect(rows.at(-1)).toMatchObject({ position: 60, nickname: "Ultima", isMe: true });
  });

  it("a função não é executável pela API", async () => {
    await expect(t.queryAs("anon", "select * from get_leaderboard(now())")).rejects.toThrow(/permission denied/);
  });
});

describe("administração", () => {
  it("importa como in_review, repete sem sobrescrever e só publica completo", async () => {
    const file = sampleQuestions(8);
    expect(await importQuestions(t.db, file)).toBe(32);
    const [first] = await listQuestions(t.db, { status: "in_review", level: "business" });
    const { question } = (await getQuestion(t.db, first.id))!;
    const { translations } = file.find((q) => q.slug === question.slug)!;
    const edited = { ...question, translations: { ...translations, pt: { ...translations.pt, statement: "Editada" } } };
    expect(await updateQuestion(t.db, first.id, edited)).toBe(true);
    expect(await importQuestions(t.db, file)).toBe(0);
    expect((await getQuestion(t.db, first.id))!.pt!.statement).toBe("Editada");

    const admin = await player("Admin");
    await t.db.delete(questionTranslations).where(eq(questionTranslations.locale, "en"));
    expect(await setQuestionStatus(t.db, admin, first.id, "published")).toBe("incomplete");
    await updateQuestion(t.db, first.id, edited);
    expect(await setQuestionStatus(t.db, admin, first.id, "published")).toBe("ok");
    expect((await getQuestion(t.db, first.id))!.question).toMatchObject({ status: "published", reviewedBy: admin });
  });
});

describe("certificado", () => {
  it("exige 16 acertos, é único, e só melhora (RN19 e RN21)", async () => {
    await t.db.delete(questions);
    await importQuestions(t.db, sampleQuestions(5), "published");
    const userId = await player("Certificada");
    const issue = (gameId: string, displayName = "Ana") =>
      issueCertificate(t.db, userId, { gameId, displayName, locale: "pt" });

    const with15 = await playGame(t.db, { userId }, [1, 2, 3, 4, 5]);
    expect(await issue(with15)).toBeNull();
    const with18 = await playGame(t.db, { userId }, [1, 2]);
    const code = (await issue(with18))!;
    const with16 = await playGame(t.db, { userId }, [1, 2, 3, 4]);
    expect(await issue(with16, "Outro")).toBe(code);
    expect(await getCertificate(t.db, code)).toMatchObject({ score: 18, displayName: "Ana" });
    await issue(with18, "Ana Maria");
    expect(await getCertificate(t.db, code)).toMatchObject({ score: 18, displayName: "Ana Maria" });
    const with20 = await playGame(t.db, { userId });
    expect(await issue(with20)).toBe(code);
    expect(await getCertificate(t.db, code)).toMatchObject({ score: 20 });

    const other = await player("Intrusa");
    expect(await issueCertificate(t.db, other, { gameId: with20, displayName: "X", locale: "pt" })).toBeNull();
    expect(await getCertificate(t.db, "inexistente")).toBeNull();
  });
});

it("indicadores refletem as partidas", async () => {
  const metrics = await getMetrics(t.db);
  expect(metrics.completed).toBeGreaterThan(60);
  expect(metrics.returning).toBe(2);
  expect(metrics.evolution).not.toBeNull();
  const accuracy = await getQuestionAccuracy(t.db);
  expect(accuracy).toHaveLength(20);
  expect(accuracy[0].correct).toBeLessThanOrEqual(accuracy.at(-1)!.correct);
});

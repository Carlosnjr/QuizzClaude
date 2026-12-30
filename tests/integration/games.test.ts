import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { importQuestions } from "@/server/admin";
import { gameQuestions, games, questionReports, questions, userAchievements } from "@/server/db/schema";
import {
  claimGuestGames,
  deleteOldGuestGames,
  getCurrentGame,
  getProfile,
  getResult,
  reportQuestion,
  startGame,
  submitAnswer,
  type Owner,
} from "@/server/games";
import { allowNewGame, GAMES_PER_HOUR, hashIp } from "@/server/rate-limit";
import { createTestDb, type TestDb } from "../helpers/db";
import { correctAnswers, playGame, sampleQuestions } from "../helpers/quiz";

let t: TestDb;
let guest: Owner & { guestHash: string };
let n = 0;

beforeAll(async () => {
  t = await createTestDb();
  await importQuestions(t.db, sampleQuestions(8), "published");
});
beforeEach(() => {
  guest = { guestHash: `guest-${n++}` };
});
afterAll(() => t.client.close());

const start = async (owner: Owner) => {
  expect(await startGame(t.db, owner, { locale: "pt" })).toBe("started");
  return (await getCurrentGame(t.db, owner, "pt"))!;
};
const statusOf = async (id: string) =>
  (await t.db.select({ status: games.status }).from(games).where(eq(games.id, id)))[0].status;

describe("partida", () => {
  it("a pergunta aberta não revela gabarito, explicação nem fonte", async () => {
    const q = await start(guest);
    expect(Object.keys(q).sort()).toEqual(["gameId", "level", "position", "statement"]);
    const result = await submitAnswer(t.db, guest, { gameId: q.gameId, position: 1, answer: true, locale: "pt" });
    expect(Object.keys(result!.next!).sort()).toEqual(["gameId", "level", "position", "statement"]);
  });

  it("reenviar devolve o mesmo resultado sem alterá-lo, mesmo com outra resposta", async () => {
    const { gameId } = await start(guest);
    const input = { gameId, position: 1, answer: true, locale: "pt" as const };
    const first = await submitAnswer(t.db, guest, input);
    expect(await submitAnswer(t.db, guest, { ...input, answer: false })).toEqual(first);
  });

  it("não permite pular nem responder a partida de outro jogador", async () => {
    const { gameId } = await start(guest);
    const input = { gameId, position: 1, answer: true, locale: "pt" as const };
    expect(await submitAnswer(t.db, guest, { ...input, position: 2 })).toBeNull();
    expect(await submitAnswer(t.db, { guestHash: "intruso" }, input)).toBeNull();
    expect(await submitAnswer(t.db, { userId: await t.createUser() }, input)).toBeNull();
    expect((await getCurrentGame(t.db, guest, "pt"))!.position).toBe(1);
  });

  it("trocar o idioma muda o texto, não a pergunta", async () => {
    const q = await start(guest);
    const en = (await getCurrentGame(t.db, guest, "en"))!;
    expect(en).toMatchObject({ gameId: q.gameId, position: 1 });
    expect(en.statement).toBe(q.statement.replace("Afirmação", "Statement"));
  });

  it("só uma em andamento; iniciar outra exige confirmação e abandona a anterior (RN07)", async () => {
    const { gameId } = await start(guest);
    expect(await startGame(t.db, guest, { locale: "pt" })).toBe("has_current");
    expect(await startGame(t.db, guest, { locale: "pt", abandonCurrent: true })).toBe("started");
    expect(await statusOf(gameId)).toBe("abandoned");
  });

  it("prioriza as perguntas não vistas, contando partidas abandonadas (RN06)", async () => {
    const seenIn = async (gameId: string) =>
      (await t.db.select().from(gameQuestions).where(eq(gameQuestions.gameId, gameId))).map((q) => q.questionId);
    const first = await start(guest);
    for (let position = 1; position <= 3; position++) {
      await submitAnswer(t.db, guest, { gameId: first.gameId, position, answer: true, locale: "pt" });
    }
    const seen = (await seenIn(first.gameId)).slice(0, 3);
    await startGame(t.db, guest, { locale: "pt", abandonCurrent: true });
    const second = await seenIn((await getCurrentGame(t.db, guest, "pt"))!.gameId);
    // São 8 por nível: sobram exatamente 5 não vistas.
    expect(second.filter((id) => seen.includes(id))).toEqual([]);
  });

  it("sem perguntas suficientes não inicia e preserva a partida atual (RN28)", async () => {
    const { gameId } = await start(guest);
    await t.db.update(questions).set({ status: "archived" }).where(eq(questions.level, "advanced"));
    expect(await startGame(t.db, guest, { locale: "pt", abandonCurrent: true })).toBe("not_enough_questions");
    expect(await statusOf(gameId)).toBe("in_progress");
    await t.db.update(questions).set({ status: "published" }).where(eq(questions.level, "advanced"));
  });

  it("conclui na 20ª, com pontuação por nível e revisão das erradas", async () => {
    const gameId = await playGame(t.db, guest, [2, 20]);
    const result = (await getResult(t.db, guest, gameId, "pt"))!;
    expect(result.score).toBe(18);
    expect(result.byLevel).toEqual({ business: 4, beginner: 5, intermediate: 5, advanced: 4 });
    expect(result.wrong.map((w) => w.position)).toEqual([2, 20]);
    expect(result.byTopic.reduce((sum, topic) => sum + topic.total, 0)).toBe(20);
    expect(await getCurrentGame(t.db, guest, "pt")).toBeNull();
    // Reenviar a última não altera nada.
    const last = await submitAnswer(t.db, guest, { gameId, position: 20, answer: true, locale: "pt" });
    expect(last).toMatchObject({ isCorrect: false, next: null });
    expect((await getResult(t.db, guest, gameId, "pt"))!.score).toBe(18);
  });

  it("o resultado é só do dono e só depois de concluir", async () => {
    const { gameId } = await start(guest);
    expect(await getResult(t.db, guest, gameId, "pt")).toBeNull();
    const done = await playGame(t.db, { guestHash: `${guest.guestHash}-b` });
    expect(await getResult(t.db, guest, done, "pt")).toBeNull();
  });

  it("mudar o gabarito não muda partidas antigas (RN30)", async () => {
    const gameId = await playGame(t.db, guest, [1]);
    const before = await getResult(t.db, guest, gameId, "pt");
    const { questionId } = before!.wrong[0];
    const [{ answer }] = await t.db.select().from(questions).where(eq(questions.id, questionId));
    await t.db.update(questions).set({ answer: !answer }).where(eq(questions.id, questionId));
    expect(await getResult(t.db, guest, gameId, "pt")).toEqual(before);
    await t.db.update(questions).set({ answer }).where(eq(questions.id, questionId));
  });
});

describe("relatos (RN29)", () => {
  it("só para pergunta já respondida, na própria partida e uma vez", async () => {
    const { gameId } = await start(guest);
    const [q1, q2] = await t.db
      .select()
      .from(gameQuestions)
      .where(eq(gameQuestions.gameId, gameId))
      .orderBy(gameQuestions.position);
    await submitAnswer(t.db, guest, { gameId, position: 1, answer: true, locale: "pt" });
    const report = (owner: Owner, questionId: string) =>
      reportQuestion(t.db, owner, { gameId, questionId, message: "erro" });
    expect(await report(guest, q2.questionId)).toBe(false);
    expect(await report({ guestHash: "outro" }, q1.questionId)).toBe(false);
    expect(await report(guest, q1.questionId)).toBe(true);
    expect(await report(guest, q1.questionId)).toBe(true);
    expect(await t.db.select().from(questionReports).where(eq(questionReports.gameId, gameId))).toHaveLength(1);
  });
});

describe("vínculo do visitante", () => {
  it("passa as partidas para a conta e avalia conquistas (RN17)", async () => {
    const userId = await t.createUser();
    const gameId = await playGame(t.db, guest);
    expect(await claimGuestGames(t.db, userId, guest.guestHash)).toBe(1);
    expect((await getResult(t.db, { userId }, gameId, "pt"))!.score).toBe(20);
    expect(await getResult(t.db, guest, gameId, "pt")).toBeNull();
    const profile = await getProfile(t.db, userId);
    expect(profile).toMatchObject({ bestScore: 20, completedAt: [expect.any(Date)] });
    expect(profile.achievements.map((a) => a.code).sort()).toEqual(
      ["certified", "first_game", "level_advanced", "level_business", "perfect"].sort(),
    );
    expect(await claimGuestGames(t.db, userId, guest.guestHash)).toBe(0);
  });

  it("mantém a partida em andamento da conta e abandona a do visitante (RN18)", async () => {
    const userId = await t.createUser();
    const mine = await start({ userId });
    const theirs = await start(guest);
    await claimGuestGames(t.db, userId, guest.guestHash);
    expect(await statusOf(mine.gameId)).toBe("in_progress");
    expect(await statusOf(theirs.gameId)).toBe("abandoned");
  });

  it("sem partida na conta, a do visitante continua de onde parou", async () => {
    const userId = await t.createUser();
    const { gameId } = await start(guest);
    await claimGuestGames(t.db, userId, guest.guestHash);
    expect((await getCurrentGame(t.db, { userId }, "pt"))!.gameId).toBe(gameId);
  });

  it("vale por 7 dias, e após 30 a partida é apagada", async () => {
    const userId = await t.createUser();
    const { gameId } = await start(guest);
    const age = (days: number) =>
      t.db.update(games).set({ startedAt: new Date(Date.now() - days * 86_400_000) }).where(eq(games.id, gameId));
    await age(8);
    expect(await claimGuestGames(t.db, userId, guest.guestHash)).toBe(0);
    expect(await deleteOldGuestGames(t.db)).toBe(0);
    await age(31);
    expect(await deleteOldGuestGames(t.db)).toBe(1);
  });
});

it("conquistas não se repetem (RN24)", async () => {
  const userId = await t.createUser();
  const first = await playGame(t.db, { userId });
  await playGame(t.db, { userId });
  const rows = await t.db.select().from(userAchievements).where(eq(userAchievements.userId, userId));
  expect(rows).toHaveLength(5);
  expect(rows.every((r) => r.gameId === first)).toBe(true);
});

it("limita partidas por IP em cada hora e guarda só o hash", async () => {
  const ip = hashIp("203.0.113.7", "segredo");
  expect(ip).not.toContain("203");
  const now = new Date("2026-12-29T10:30:00Z");
  for (let i = 0; i < GAMES_PER_HOUR; i++) expect(await allowNewGame(t.db, ip, now)).toBe(true);
  expect(await allowNewGame(t.db, ip, now)).toBe(false);
  expect(await allowNewGame(t.db, ip, new Date("2026-12-29T11:00:00Z"))).toBe(true);
});

it("o auxiliar de testes conhece o gabarito", async () => {
  const { gameId } = await start(guest);
  expect(await correctAnswers(t.db, gameId)).toHaveLength(20);
});

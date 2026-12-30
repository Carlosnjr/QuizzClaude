import { describe, expect, it } from "vitest";
import { earnedAchievements, type CompletedGame } from "@/domain/achievements";
import { currentStreak, dayNumber, weekStart } from "@/domain/dates";
import { drawQuestions, type Candidate } from "@/domain/draw";
import { nicknameSchema } from "@/domain/nickname";
import { LEVELS } from "@/domain/quiz";
import { earnsCertificate, scoreByLevel, totalScore } from "@/domain/scoring";

const pool = (perLevel: number, seen: (i: number) => Date | null = () => null): Candidate[] =>
  LEVELS.flatMap((level) =>
    Array.from({ length: perLevel }, (_, i) => ({ id: `${level}-${i}`, level, lastSeenAt: seen(i) })),
  );

describe("sorteio", () => {
  it("traz 20 perguntas sem repetição, 5 por nível e na ordem (RN01)", () => {
    const ids = drawQuestions(pool(15))!;
    expect(new Set(ids).size).toBe(20);
    expect(ids.map((id) => id.split("-")[0])).toEqual(LEVELS.flatMap((l) => Array(5).fill(l)));
  });

  it("prioriza não vistas e depois as vistas há mais tempo (RN06)", () => {
    // 0 a 2 não vistas; 3 em diante, vistas em ordem de antiguidade.
    const ids = drawQuestions(pool(10, (i) => (i < 3 ? null : new Date(2026, 0, i))))!;
    expect(ids.slice(0, 5).sort()).toEqual([0, 1, 2, 3, 4].map((i) => `business-${i}`));
  });

  it("recusa quando falta pergunta em um nível (RN28)", () => {
    expect(drawQuestions(pool(5))).toHaveLength(20);
    expect(drawQuestions(pool(5).slice(1))).toBeNull();
  });
});

describe("pontuação", () => {
  it("soma por nível", () => {
    const scores = scoreByLevel([
      { level: "business", isCorrect: true },
      { level: "business", isCorrect: false },
      { level: "advanced", isCorrect: true },
      { level: "advanced", isCorrect: null },
    ]);
    expect(scores).toEqual({ business: 1, beginner: 0, intermediate: 0, advanced: 1 });
    expect(totalScore(scores)).toBe(2);
  });
  it("certificado a partir de 16 (RN19)", () => {
    expect([15, 16].map(earnsCertificate)).toEqual([false, true]);
  });
});

describe("datas em São Paulo", () => {
  it("o dia vira às 03:00 UTC", () => {
    expect(dayNumber(new Date("2026-12-30T03:00:00Z")) - dayNumber(new Date("2026-12-30T02:59:59Z"))).toBe(1);
  });
  it("a semana começa na segunda à meia-noite (RN12)", () => {
    // 28/12/2026 é segunda-feira.
    expect(weekStart(new Date("2026-12-28T02:59:59Z")).toISOString()).toBe("2026-12-21T03:00:00.000Z");
    expect(weekStart(new Date("2026-12-28T03:00:00Z")).toISOString()).toBe("2026-12-28T03:00:00.000Z");
    expect(weekStart(new Date("2027-01-04T02:59:59Z")).toISOString()).toBe("2026-12-28T03:00:00.000Z");
  });
  it("respeita o horário de verão antigo", () => {
    // O horário de verão começou no domingo, 04/11/2018.
    expect(weekStart(new Date("2018-11-04T15:00:00Z")).toISOString()).toBe("2018-10-29T03:00:00.000Z");
  });
  it("a sequência continua se a última partida foi ontem (RN23)", () => {
    const now = new Date("2026-12-30T15:00:00Z");
    const at = (...days: number[]) => days.map((d) => new Date(Date.UTC(2026, 11, d, 15)));
    expect(currentStreak(at(28, 29, 30), now)).toBe(3);
    expect(currentStreak(at(28, 29), now)).toBe(2);
    expect(currentStreak(at(27, 28), now)).toBe(0);
    expect(currentStreak([], now)).toBe(0);
  });
});

describe("conquistas (RN24)", () => {
  const game = (day: number, scores: Partial<CompletedGame["scores"]> = {}): CompletedGame => ({
    id: `g${day}`,
    completedAt: new Date(Date.UTC(2026, 0, day, 15)),
    scores: { business: 0, beginner: 0, intermediate: 0, advanced: 0, ...scores },
  });
  const codes = (games: CompletedGame[]) => Object.fromEntries(earnedAchievements(games).map((a) => [a.code, a.gameId]));

  it("atribui cada conquista à primeira partida que a rendeu, em qualquer ordem de entrada", () => {
    expect(codes([game(3), game(2, { business: 5 }), game(1), game(4, { business: 5 })])).toEqual({
      first_game: "g1",
      level_business: "g2",
      streak_3: "g3",
    });
  });
  it("gabarito rende também certificado e níveis", () => {
    const all = { business: 5, beginner: 5, intermediate: 5, advanced: 5 };
    expect(Object.keys(codes([game(1, all)])).sort()).toEqual(
      ["certified", "first_game", "level_advanced", "level_business", "perfect"].sort(),
    );
  });
  it("sequência de 7 dias e 10 partidas", () => {
    const ten = Array.from({ length: 10 }, (_, i) => game(i + 1));
    expect(codes(ten)).toMatchObject({ streak_3: "g3", streak_7: "g7", ten_games: "g10" });
    expect(codes([1, 2, 4, 5, 7].map((d) => game(d)))).toEqual({ first_game: "g1" });
  });
});

it("apelido aceita acentos e recusa espaços, símbolos e tamanhos fora de 3 a 20", () => {
  const ok = (v: string) => nicknameSchema.safeParse(v).success;
  expect(["José", "dev_01", "a".repeat(20)].every(ok)).toBe(true);
  expect(["ab", "a b c", "<b>oi", "a".repeat(21), ""].some(ok)).toBe(false);
});

import { LEVELS, type Level } from "./quiz";

/** 80% de 20 perguntas (RN19). */
export const CERTIFICATE_MIN_SCORE = 16;

export type LevelScores = Record<Level, number>;

export function scoreByLevel(answers: readonly { level: Level; isCorrect: boolean | null }[]): LevelScores {
  const scores = Object.fromEntries(LEVELS.map((level) => [level, 0])) as LevelScores;
  for (const { level, isCorrect } of answers) if (isCorrect) scores[level]++;
  return scores;
}

export const totalScore = (scores: LevelScores) => LEVELS.reduce((sum, level) => sum + scores[level], 0);

export const earnsCertificate = (score: number) => score >= CERTIFICATE_MIN_SCORE;
